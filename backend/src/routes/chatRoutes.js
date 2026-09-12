import express from "express";

import {
  chatWithDocuments,
  getConversations,
  getConversationById,
  deleteConversation,
} from "../controller/chatController.js";
import { requireUser } from "../middleware/clerkAuth.js";

const router = express.Router();

router.use(requireUser);

// Chat with documents
router.post("/", chatWithDocuments);

// Get all conversations
router.get("/conversations", getConversations);

// Get single conversation
router.get("/conversations/:id", getConversationById);

// Delete conversation
router.delete("/conversations/:id", deleteConversation);

export default router;