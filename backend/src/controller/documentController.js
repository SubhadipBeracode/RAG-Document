import fs from "fs/promises";
import path from "path";
import mongoose from "mongoose";

import Document from "../models/Document.js";
import Chunk from "../models/Chunk.js";
import extractPdfText from "../utils/pdfParser.js";
import { chunkPages } from "../utils/chunker.js";
import { generateEmbeddings } from "../utils/embedding.js";
import Conversation from "../models/Conversation.js";
import { uploadsDir } from "../middleware/uploadPDF.js";
import logger from "../utils/logger.js";
import { getAuth } from "@clerk/express";

const EMBEDDING_BATCH_SIZE = 16;

const removeFileQuietly = async (filePath) => {
  if (!filePath) return;
  try {
    await fs.unlink(filePath);
  } catch {
    // Already gone or never written — nothing to clean up.
  }
};

const storedFilePath = (filename) =>
  filename ? path.join(uploadsDir, path.basename(filename)) : null;

// Extension/mimetype checks are spoofable; verify the "%PDF-" magic
// bytes so a renamed non-PDF never reaches the parser.
const hasPdfMagicBytes = async (filePath) => {
  const handle = await fs.open(filePath, "r");
  try {
    const buffer = Buffer.alloc(5);
    const { bytesRead } = await handle.read(buffer, 0, 5, 0);
    return (
      bytesRead === 5 && buffer.toString("utf8", 0, 5) === "%PDF-"
    );
  } finally {
    await handle.close();
  }
};

// Runs after the upload response has been sent. Errors are handled
// here (marking the document failed) instead of failing the request.
const processUploadedPdf = async (document, filePath) => {
  try {
    // 1. Extract text from PDF (with OCR fallback)
    const pdfData = await extractPdfText(filePath);

    // 2. Update total pages
    document.totalPages = pdfData.totalPages;
    await document.save();

    // 3. Split extracted text into chunks
    const chunks = chunkPages(pdfData.pages, 500, 100);

    if (!chunks.length) {
      throw new Error("No text could be extracted from the PDF");
    }

    // 4. Generate embeddings in batches, tagged with the owner
    const chunkDocuments = [];

    for (
      let i = 0;
      i < chunks.length;
      i += EMBEDDING_BATCH_SIZE
    ) {
      const batch = chunks.slice(i, i + EMBEDDING_BATCH_SIZE);
      const embeddings = await generateEmbeddings(
        batch.map((chunk) => chunk.text)
      );

      batch.forEach((chunk, index) => {
        chunkDocuments.push({
          documentId: document._id,
          clerkUserId: document.clerkUserId,
          text: chunk.text,
          pageNumber: chunk.pageNumber,
          chunkIndex: chunk.chunkIndex,
          embedding: embeddings[index],
        });
      });
    }

    // 5. Save chunks
    await Chunk.insertMany(chunkDocuments);

    // 6. Mark document as processed
    document.status = "processed";
    await document.save();

    logger.info(
      `Document ${document._id} processed: ${pdfData.totalPages} pages, ${chunks.length} chunks`
    );
  } catch (error) {
    logger.error("Document processing failed:", error);

    // Cleanup partial chunks and mark document as failed
    try {
      await Chunk.deleteMany({ documentId: document._id });
      document.status = "failed";
      await document.save();
    } catch (cleanupError) {
      logger.error("Failed to mark document as failed:", cleanupError);
    }
  } finally {
    // The extracted text/embeddings are stored in MongoDB; the
    // uploaded file itself is never served, so always remove it.
    await removeFileQuietly(filePath);
  }
};

const uploadDocument = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a PDF file",
      });
    }

    const { userId } = getAuth(req);
    const { path: filePath, originalname } = req.file;

    if (!(await hasPdfMagicBytes(filePath))) {
      await removeFileQuietly(filePath);
      return res.status(400).json({
        success: false,
        message: "File is not a valid PDF",
      });
    }

    // Create document record first, then process in the background
    // so a large PDF cannot hold the HTTP request open until it
    // times out. Clients should poll GET /api/documents/:id.
    const document = await Document.create({
      clerkUserId: userId,
      filename: req.file.filename,
      originalName: originalname,
      totalPages: 0,
      status: "processing",
    });

    processUploadedPdf(document, filePath).catch((error) => {
      logger.error("Background PDF processing crashed:", error);
    });

    return res.status(202).json({
      success: true,
      message: "PDF received and processing started",
      document: {
        id: document._id,
        filename: document.filename,
        originalName: document.originalName,
        totalPages: document.totalPages,
        status: document.status,
      },
    });
  } catch (error) {
    logger.error("Document upload failed:", error);

    if (req.file?.path) {
      await removeFileQuietly(req.file.path);
    }

    return res.status(500).json({
      success: false,
      message: "Failed to upload PDF",
    });
  }
};

const parsePagination = (req) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(
    200,
    Math.max(1, Number(req.query.limit) || 100)
  );
  return { page, limit, skip: (page - 1) * limit };
};

const getDocuments = async (req, res) => {
  try {
    const { userId } = getAuth(req);
    const { page, limit, skip } = parsePagination(req);

    const filter = { clerkUserId: userId };

    const [documents, total] = await Promise.all([
      Document.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select("-__v"),
      Document.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      documents,
      meta: { page, limit, total },
    });
  } catch (error) {
    logger.error("Fetching documents failed:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch documents",
    });
  }
};

const invalidId = (res) =>
  res.status(400).json({
    success: false,
    message: "Invalid document ID",
  });

const getDocumentById = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = getAuth(req);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return invalidId(res);
    }

    const document = await Document.findOne({
      _id: id,
      clerkUserId: userId,
    }).select("-__v");

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    const totalChunks = await Chunk.countDocuments({
      documentId: document._id,
    });

    return res.status(200).json({
      success: true,
      document,
      totalChunks,
    });
  } catch (error) {
    logger.error("Fetching document failed:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch document",
    });
  }
};

const deleteDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = getAuth(req);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return invalidId(res);
    }

    const document = await Document.findOne({
      _id: id,
      clerkUserId: userId,
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    // Delete all chunks and their embeddings
    await Chunk.deleteMany({
      documentId: document._id,
    });

    // Delete all conversations related to this document
    await Conversation.deleteMany({
      documentId: document._id,
    });

    // Delete the document record
    await Document.findByIdAndDelete(document._id);

    // Delete the stored upload too (older uploads were kept on disk
    // until processing finished; this cleans up any leftovers).
    await removeFileQuietly(storedFilePath(document.filename));

    return res.status(200).json({
      success: true,
      message:
        "Document, chunks, embeddings and related conversations deleted successfully",
    });
  } catch (error) {
    logger.error("Deleting document failed:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete document",
    });
  }
};

export {
  uploadDocument,
  getDocuments,
  getDocumentById,
  deleteDocument,
};
