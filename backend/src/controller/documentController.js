import Document from "../models/Document.js";
import Chunk from "../models/Chunk.js";
import extractPdfText from "../utils/pdfParser.js";
import { chunkPages } from "../utils/chunker.js";
import generateEmbedding from "../utils/embedding.js";
import Conversation from "../models/Conversation.js"
import { getAuth } from "@clerk/express";

const uploadDocument = async (req, res) => {
  let document = null;

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a PDF file",
      });
    }

    const { userId } = getAuth(req);
    const { path: filePath, originalname } = req.file;

    // 1. Create document record first
    document = await Document.create({
      clerkUserId: userId,
      filename: req.file.filename,
      originalName: originalname,
      totalPages: 0,
      status: "processing",
    });

    // 2. Extract text from PDF
    const pdfData = await extractPdfText(filePath);

    // 3. Update total pages
    document.totalPages = pdfData.totalPages;
    await document.save();

    // 4. Split extracted text into chunks
    const chunks = chunkPages(pdfData.pages, 500, 100);

    if (!chunks.length) {
      throw new Error(
        "No text could be extracted from the PDF"
      );
    }

    // 5. Generate embeddings
    const chunkDocuments = [];

    for (const chunk of chunks) {
      const embedding = await generateEmbedding(chunk.text);

      chunkDocuments.push({
        documentId: document._id,
        text: chunk.text,
        pageNumber: chunk.pageNumber,
        chunkIndex: chunk.chunkIndex,
        embedding,
      });
    }

    // 6. Save chunks
    await Chunk.insertMany(chunkDocuments);

    // 7. Mark document as processed
    document.status = "processed";
    await document.save();

    return res.status(201).json({
      success: true,
      message:
        "PDF uploaded, processed and chunked successfully",

      document: {
        id: document._id,
        filename: document.filename,
        originalName: document.originalName,
        totalPages: document.totalPages,
        status: document.status,
      },

      totalChunks: chunks.length,

      textPreview: pdfData.text.slice(0, 500),
    });
  } catch (error) {
    console.error("Document processing failed:", error);

    // Cleanup partial chunks
    if (document?._id) {
      await Chunk.deleteMany({
        documentId: document._id,
      });

      // Mark document as failed
      document.status = "failed";
      await document.save();
    }

    return res.status(500).json({
      success: false,
      message: "Failed to process PDF",
      error: error.message,
    });
  }
};
const getDocuments = async (req, res) => {
  try {
    const { userId } = getAuth(req);

    const documents = await Document.find({ clerkUserId: userId })
      .sort({ createdAt: -1 })
      .select("-__v");

    return res.status(200).json({
      success: true,
      documents,
    });
  } catch (error) {
    console.error("Fetching documents failed:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch documents",
      error: error.message,
    });
  }
};
const getDocumentById = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = getAuth(req);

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
    console.error("Fetching document failed:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch document",
      error: error.message,
    });
  }
};
const deleteDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = getAuth(req);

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

    return res.status(200).json({
      success: true,
      message:
        "Document, chunks, embeddings and related conversations deleted successfully",
    });
  } catch (error) {
    console.error(
      "Deleting document failed:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to delete document",
      error: error.message,
    });
  }
};
export {
  uploadDocument,
  getDocuments,
  getDocumentById,
  deleteDocument,
};