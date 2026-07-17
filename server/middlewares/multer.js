import multer from "multer";
import fs from "fs";
import path from "path";

// Store uploads in a private folder that is NOT served statically.
const UPLOAD_DIR = "uploads";

// Ensure the upload directory exists before multer tries to write to it.
if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
    destination: function(req, file , cb){
        cb(null , UPLOAD_DIR)
    },
    filename: function(req , file , cb){
        // Randomise the name so the path is not guessable and force a .pdf extension.
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
        cb(null , uniqueSuffix + path.extname(file.originalname))
    }
})

// Reject anything that is not a PDF. The frontend `accept="application/pdf"`
// attribute is only a UI hint and can be bypassed with curl/Postman, so the
// server must validate the MIME type itself.
const fileFilter = (req, file, cb) => {
    if (file.mimetype === "application/pdf") {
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
