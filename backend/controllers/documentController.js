const Document = require("../models/documentModel");
const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");
const path = require("path");

const uploadDocument = async (req, res) => {
  let extractedTextPath;

  try {
    if (!req.file) {
      return res.status(400).json({ message: "Please upload a document." });
    }

    const file = req.file;
    const form = new FormData();

    form.append("file", fs.createReadStream(file.path), {
      filename: file.originalname,
      contentType: file.mimetype
    });

    const response = await axios.post(
      "http://127.0.0.1:5001/api/documents/extract",
      form,
      {
        headers: form.getHeaders(),
        maxBodyLength: Infinity,
        timeout: 120000
      }
    );

    const extractedText = response.data.extracted_text || "";

    if (!extractedText.trim()) {
      await fs.promises.unlink(file.path).catch(() => {});
      return res.status(422).json({
        message: "No readable text was found in this document."
      });
    }

    const textFilename = `${path.parse(file.filename).name}.txt`;
    extractedTextPath = path.join(__dirname, "../uploads/extracted", textFilename);

    await fs.promises.writeFile(extractedTextPath, extractedText, "utf8");

    const document = await Document.create({
      user: req.user._id,
      originalName: file.originalname,
      storedName: file.filename,
      fileType: path.extname(file.originalname).toLowerCase(),
      mimeType: file.mimetype,
      fileSize: file.size,
      filePath: file.path,
      extractedTextPath,
      status: "processed"
    });

    return res.status(201).json({
      message: "Document uploaded and processed successfully.",
      document: {
        id: document._id,
        originalName: document.originalName,
        fileType: document.fileType,
        fileSize: document.fileSize,
        status: document.status,
        createdAt: document.createdAt
      },
      characterCount: extractedText.length
    });

  } catch (error) {
    console.error("Document upload failed:", error.message);

    if (req.file) {
      await fs.promises.unlink(req.file.path).catch(() => {});
    }

    if (extractedTextPath) {
      await fs.promises.unlink(extractedTextPath).catch(() => {});
    }

    return res.status(502).json({
      message: "Document processing failed. Please try again."
    });
  }
};

const getDocuments = async (req, res) => {
  try {
    const documents = await Document.find({ user: req.user._id })
      .select("-filePath -extractedTextPath")
      .sort({ createdAt: -1 });

    return res.status(200).json({ documents });
  } catch (error) {
    return res.status(500).json({ message: "Could not retrieve documents." });
  }
};

const getDocumentById = async (req, res) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      user: req.user._id
    }).select("-filePath -extractedTextPath");

    if (!document) {
      return res.status(404).json({ message: "Document not found." });
    }

    return res.status(200).json({ document });
  } catch (error) {
    return res.status(400).json({ message: "Invalid document ID." });
  }
};

const deleteDocument = async (req, res) => {
  try {
    const document = await Document.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id
    });

    if (!document) {
      return res.status(404).json({ message: "Document not found." });
    }

    await Promise.all([
      fs.promises.unlink(document.filePath).catch(() => {}),
      document.extractedTextPath
        ? fs.promises.unlink(document.extractedTextPath).catch(() => {})
        : Promise.resolve()
    ]);

    return res.status(200).json({ message: "Document deleted successfully." });
  } catch (error) {
    return res.status(500).json({ message: "Could not delete document." });
  }
};

module.exports = {
  uploadDocument,
  getDocuments,
  getDocumentById,
  deleteDocument
};
