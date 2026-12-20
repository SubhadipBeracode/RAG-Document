import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import Document from "../models/Document.js";
import generateRAGAnswer from "../services/ragService.js";
import logger from "../utils/logger.js";
import { getAuth } from "@clerk/express";

const MAX_QUESTION_LENGTH = 2000;
const LLM_TIMEOUT_MS = 120_000;


// CHAT WITH DOCUMENTS
const chatWithDocuments = async (req, res) => {
  // Declared outside the try so the catch block can clean up a
  // conversation that was created but never got a single message.
  let conversation = null;
  let isNewConversation = false;

  try {
    const { userId } = getAuth(req);

    const {
      question,
      conversationId,
      documentId,
    } = req.body;

    if (typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        success: false,
        message: "Question is required",
      });
    }

    if (question.trim().length > MAX_QUESTION_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Question must be at most ${MAX_QUESTION_LENGTH} characters`,
      });
    }

    if (
      conversationId &&
      !mongoose.Types.ObjectId.isValid(conversationId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID",
      });
    }

    if (
      documentId &&
      !mongoose.Types.ObjectId.isValid(
        documentId
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID",
      });
    }

    if (documentId) {
      const document =
        await Document.findOne({
          _id: documentId,
          clerkUserId: userId,
        });

      if (!document) {
        return res.status(404).json({
          success: false,
          message: "Document not found",
        });
      }
    }

    if (conversationId) {
      conversation =
        await Conversation.findOne({
          _id: conversationId,
          clerkUserId: userId,
        });

      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: "Conversation not found",
        });
      }

      if (
        documentId &&
        conversation.documentId &&
        conversation.documentId.toString() !==
          documentId
      ) {
        return res.status(400).json({
          success: false,
          message:
            "This conversation belongs to a different document",
        });
      }
    } else {
      conversation =
        await Conversation.create({
          clerkUserId: userId,
          title: question.slice(0, 50),
          documentId: documentId || null,
          messages: [],
        });
      isNewConversation = true;
    }

    const conversationHistory =
      conversation.messages.map(
        (message) => ({
          role: message.role,
          content: message.content,
        })
      );

    /*
     * Tell frontend that streaming has started
     */
    res.status(200);

    res.setHeader(
      "Content-Type",
      "application/x-ndjson; charset=utf-8"
    );

    res.setHeader(
      "Cache-Control",
      "no-cache, no-transform"
    );

    res.setHeader(
      "Connection",
      "keep-alive"
    );

    res.setHeader(
      "X-Accel-Buffering",
      "no"
    );

    res.flushHeaders?.();

    const sendEvent = (data) => {
      if (!res.writableEnded) {
        res.write(
          JSON.stringify(data) + "\n"
        );
      }
    };

    sendEvent({
      type: "start",
      conversationId:
        conversation._id,
      documentId:
        conversation.documentId || null,
    });

    /*
     * Generate RAG answer
     * and stream every token.
     * Abort the LLM call if the client disconnects or it runs
     * unreasonably long, instead of generating (and paying for)
     * an answer nobody will read.
     */
    const abortController = new AbortController();
    const timeout = setTimeout(
      () => abortController.abort(),
      LLM_TIMEOUT_MS
    );
    timeout.unref?.();

    const onClientClose = () => abortController.abort();
    req.on("close", onClientClose);

    let result;
    try {
      result =
        await generateRAGAnswer(
          question,
          conversationHistory,
          documentId ||
            conversation.documentId ||
            null,
          userId,
          (token) => {
            sendEvent({
              type: "token",
              content: token,
            });
          },
          abortController.signal
        );
    } finally {
      clearTimeout(timeout);
      req.off("close", onClientClose);
    }

    /*
     * Save user message
     */
    conversation.messages.push({
      role: "user",
      content: question,
    });

    /*
     * Save complete assistant answer
     */
    conversation.messages.push({
      role: "assistant",
      content: result.answer,
    });

    await conversation.save();

    /*
     * Send final data
     */
    sendEvent({
      type: "done",
      conversationId:
        conversation._id,
      documentId:
        conversation.documentId || null,
      answer: result.answer,
      sources: result.sources,
    });

    res.end();
  } catch (error) {
    logger.error(
      "Chat failed:",
      error
    );

    // Remove a just-created conversation that never received a
    // message, so failed first questions don't leave empty chats
    // in the user's history.
    if (isNewConversation && conversation?._id) {
      try {
        await Conversation.findByIdAndDelete(conversation._id);
      } catch (cleanupError) {
        logger.error(
          "Failed to clean up empty conversation:",
          cleanupError
        );
      }
    }

    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message:
          "Failed to generate answer",
      });
    }

    if (!res.writableEnded) {
      res.write(
        JSON.stringify({
          type: "error",
          message:
            "Failed to generate answer",
        }) + "\n"
      );

      res.end();
    }
  }
};


// GET ALL CONVERSATIONS
const getConversations = async (req, res) => {
  try {
    const { userId } = getAuth(req);

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(
      200,
      Math.max(1, Number(req.query.limit) || 100)
    );

    const filter = { clerkUserId: userId };

    const [conversations, total] = await Promise.all([
      Conversation.find(filter)
        .sort({ updatedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate(
          "documentId",
          "originalName"
        )
        .select("-messages -__v"),
      Conversation.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      conversations,
      meta: { page, limit, total },
    });
  } catch (error) {
    logger.error(
      "Fetching conversations failed:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch conversations",
    });
  }
};


// GET SINGLE CONVERSATION
const getConversationById = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = getAuth(req);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID",
      });
    }

    const conversation =
      await Conversation.findOne({
        _id: id,
        clerkUserId: userId,
      }).select("-__v");

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    return res.status(200).json({
      success: true,
      conversation,
    });
  } catch (error) {
    logger.error(
      "Fetching conversation failed:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch conversation",
    });
  }
};


// DELETE CONVERSATION
const deleteConversation = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = getAuth(req);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID",
      });
    }

    const conversation =
      await Conversation.findOneAndDelete({
        _id: id,
        clerkUserId: userId,
      });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Conversation deleted successfully",
    });
  } catch (error) {
    logger.error(
      "Deleting conversation failed:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to delete conversation",
    });
  }
};


export {
  chatWithDocuments,
  getConversations,
  getConversationById,
  deleteConversation,
};