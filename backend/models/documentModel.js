const mongoose = require("mongoose");

const documentSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true
  },
  originalName: { type: String, required: true, trim: true },
  storedName: { type: String, required: true, unique: true },
  fileType: {
    type: String,
    enum: [".pdf", ".pptx", ".docx"],
    required: true
  },
  mimeType: { type: String, required: true },
  fileSize: { type: Number, required: true },
  filePath: { type: String, required: true },
  extractedTextPath: { type: String, default: null },
  summary: { type: String, default: "" },
  status: {
    type: String,
    enum: ["processing", "processed", "failed"],
    default: "processing"
  }
}, { timestamps: true });

module.exports = mongoose.model("Document", documentSchema);
