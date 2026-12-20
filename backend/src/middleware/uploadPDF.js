import multer from "multer";
import path from "path";
import fs from "fs";

const uploadsDir = path.join(process.cwd(), "uploads");

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const MAX_FILE_SIZE_MB =
  Number(process.env.MAX_PDF_SIZE_MB) || 25;

export { uploadsDir, MAX_FILE_SIZE_MB };

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },

  filename: (req, file, cb) => {
    // Never trust the client-supplied name as a path: keep only the
    // base name and replace anything unusual, so values such as
    // "../../etc/passwd.pdf" cannot escape the uploads directory.
    const safeName = path
      .basename(file.originalname)
      .replace(/[^\w.\- ]/g, "_");

    const uniqueName = `${Date.now()}-${safeName}`;
    cb(null, uniqueName);
  },
});

const ALLOWED_MIMETYPES = new Set([
  "application/pdf",
  "application/x-pdf",
  "application/octet-stream",
]);

const upload = multer({
  storage,

  limits: {
    fileSize: MAX_FILE_SIZE_MB * 1024 * 1024,
    files: 1,
  },

  fileFilter: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const mimetypeOk = ALLOWED_MIMETYPES.has(file.mimetype);

    if (extension !== ".pdf" || !mimetypeOk) {
      return cb(new Error("Only PDF files are allowed"));
    }

    cb(null, true);
  },
});

export default upload;
