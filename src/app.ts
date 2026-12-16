import express from "express";
import { prisma } from "./config/db.js";
import authRoutes from "./auth/auth.routes.js";
import taskRoutes from "./modules/tasks/task.routes.js";

const app = express();

app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);

app.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      status: "OK",
      message: "TaskFlow API is running",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({
      status: "ERROR",
      message: "Database connection failed",
    });
  }
});

export default app;