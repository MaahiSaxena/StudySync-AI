
const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: "10kb" }));

// Routes
app.use("/api/auth", authRoutes);

// Test route
app.get("/", (req, res) => {
  res.json({
    message: "StudySync AI backend is running"
  });
});

// API test route
app.get("/api", (req, res) => {
  res.json({
    message: "StudySync AI API is working"
  });
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    service: "StudySync AI Backend",
    timestamp: new Date().toISOString()
  });
});

module.exports = app;
