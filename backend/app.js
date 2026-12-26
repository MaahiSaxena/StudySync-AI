const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");
const documentRoutes = require("./routes/documentRoutes");

const app = express();

app.use(cors());
app.use(express.json({ limit: "10kb" }));

app.use("/api/auth", authRoutes);
app.use("/api/documents", documentRoutes);

app.get("/", (req, res) => {
  res.json({ message: "StudySync AI backend is running" });
});

app.get("/api", (req, res) => {
  res.json({ message: "StudySync AI API is working" });
});

app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    service: "StudySync AI Backend",
    timestamp: new Date().toISOString()
  });
});

// Upload and other request errors
app.use((err, req, res, next) => {
  if (err.name === "MulterError") {
    const status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    return res.status(status).json({ message: err.message });
  }

  if (err.message === "Only PDF, PPTX and DOCX files are allowed.") {
    return res.status(400).json({ message: err.message });
  }

  console.error(err);
  return res.status(500).json({ message: "Internal server error." });
});

module.exports = app;
