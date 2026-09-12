import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import Document from "../models/Document.js";
import generateRAGAnswer from "../services/ragService.js";
import { getAuth } from "@clerk/express";


// CHAT WITH DOCUMENTS
const chatWithDocuments = async (req, res) => {
  try {
    const { userId } = getAuth(req);

    const {
      question,
      conversationId,
      documentId,
    } = req.body;

    if (!question || !question.trim()) {
      return res.status(400).json({
        success: false,
        message: "Question is required",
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

    let conversation;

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
     * and stream every token
     */
    const result =
      await generateRAGAnswer(
        question,
        conversationHistory,
        documentId ||
          conversation.documentId ||
          null,
        (token) => {
          sendEvent({
            type: "token",
            content: token,
          });
        }
      );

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
    console.error(
      "Chat failed:",
      error
    );

    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message:
          "Failed to generate answer",
        error: error.message,
      });
    }

    if (!res.writableEnded) {
      res.write(
        JSON.stringify({
          type: "error",
          message:
            error.message ||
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

    const conversations = await Conversation.find({ clerkUserId: userId })
      .sort({ updatedAt: -1 })
      .populate(
        "documentId",
        "originalName"
      )
      .select("-messages -__v");

    return res.status(200).json({
      success: true,
      conversations,
    });
  } catch (error) {
    console.error(
      "Fetching conversations failed:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch conversations",
      error: error.message,
    });
  }
};


// GET SINGLE CONVERSATION
const getConversationById = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = getAuth(req);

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
    console.error(
      "Fetching conversation failed:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch conversation",
      error: error.message,
    });
  }
};


// DELETE CONVERSATION
const deleteConversation = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = getAuth(req);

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
    console.error(
      "Deleting conversation failed:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to delete conversation",
      error: error.message,
    });
  }
};


export {
  chatWithDocuments,
  getConversations,
  getConversationById,
  deleteConversation,
};