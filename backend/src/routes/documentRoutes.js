import express from "express";
import {
  uploadDocument,
  getDocuments,
  getDocumentById,
  deleteDocument,
} from "../controller/documentController.js";
import uploadPDF from "../middleware/uploadPDF.js";
import { requireUser } from "../middleware/clerkAuth.js";

const router = express.Router();

router.use(requireUser);

router.post("/upload", uploadPDF.single("file"), uploadDocument);
router.get("/", getDocuments);
router.get("/:id", getDocumentById);
router.delete("/:id", deleteDocument);

export default router;