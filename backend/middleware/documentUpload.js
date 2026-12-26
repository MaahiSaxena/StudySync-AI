const multer = require("multer");
const path = require("path");
const crypto = require("crypto");

const uploadDirectory = path.join(__dirname, "../uploads");

const allowedTypes = {
  ".pdf": ["application/pdf"],
  ".pptx": [
    "application/vnd.openxmlformats-officedocument.presentationml.presentation"
  ],
  ".docx": [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ]
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    cb(null, `${crypto.randomUUID()}${extension}`);
  }
});

const fileFilter = (req, file, cb) => {
  const extension = path.extname(file.originalname).toLowerCase();
  const allowedMimeTypes = allowedTypes[extension];

  if (!allowedMimeTypes || !allowedMimeTypes.includes(file.mimetype)) {
    return cb(new Error("Only PDF, PPTX and DOCX files are allowed."));
  }

  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 15 * 1024 * 1024,
    files: 1
  }
});

module.exports = upload;
