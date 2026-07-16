import multer from "multer";
import path from "path";
import fs from "fs";

const UPLOAD_DIR = "uploads";

// Ensure private uploads directory exists (not served by Express static)
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, UPLOAD_DIR);
  },
  filename: function (req, file, cb) {
    const filename = Date.now() + "-" + file.originalname;
    cb(null, filename);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedMime = "application/pdf";
  const allowedExt = ".pdf";
  const ext = path.extname(file.originalname).toLowerCase();

  if (file.mimetype === allowedMime && ext === allowedExt) {
    cb(null, true);
  } else {
    cb(new Error("Only PDF files are allowed"), false);
  }
};

export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter,
});