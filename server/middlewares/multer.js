import crypto from "crypto";
import fs from "fs";
import path from "path";
import multer from "multer";

const privateUploadDirectory = path.resolve(process.cwd(), "private_uploads");
fs.mkdirSync(privateUploadDirectory, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, privateUploadDirectory),
  filename: (_req, _file, callback) => callback(null, `${crypto.randomUUID()}.pdf`),
});

const fileFilter = (_req, file, callback) => {
  const isPdf = file.mimetype === "application/pdf" && path.extname(file.originalname).toLowerCase() === ".pdf";
  callback(isPdf ? null : new multer.MulterError("LIMIT_UNEXPECTED_FILE", "resume"), isPdf);
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});
