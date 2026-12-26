const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const upload = require("../middleware/documentUpload");

const {
  uploadDocument,
  getDocuments,
  getDocumentById,
  deleteDocument
} = require("../controllers/documentController");

router.use(protect);

router.post("/upload", upload.single("file"), uploadDocument);
router.get("/", getDocuments);
router.get("/:id", getDocumentById);
router.delete("/:id", deleteDocument);

module.exports = router;
