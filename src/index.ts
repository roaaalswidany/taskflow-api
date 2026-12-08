
import express from "express";

const app = express();

const PORT = 3000;

// Middleware: parse incoming JSON
app.use(express.json());

// Health check endpoint
app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "OK",
    message: "TaskFlow API is running 🚀",
    timestamp: new Date().toISOString()
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`TaskFlow API running on http://localhost:${PORT}`);
});
