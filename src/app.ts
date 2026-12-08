
import express from "express";
import { prisma } from "./config/db.js";

const app = express();

app.use(express.json());

app.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      status: "OK",
      message: "TaskFlow API is running",
      database: "connected",
      timestamp: new Date().toISOString()
    });
  } catch {
    res.status(503).json({
      status: "ERROR",
      message: "Database connection failed"
    });
  }
});

export default app;
