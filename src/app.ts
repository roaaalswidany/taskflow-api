import helmet from "helmet";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import { env } from "./config/env.js";
import { requestContext } from "./common/http.js";
import { sendError, sendSuccess } from "./common/api-response.js";
import { errorHandler } from "./common/error-handler.js";
import express from "express";
import { prisma } from "./config/db.js";
import authRoutes from "./auth/auth.routes.js";
import taskRoutes from "./modules/tasks/task.routes.js";

const app = express();

app.disable("x-powered-by");
app.use(requestContext);
app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGINS }));
app.use(express.json({ limit: "16kb" }));
app.use("/api/auth", rateLimit({
  windowMs: 15 * 60_000,
  limit: 20,
  skip: (req) => process.env.NODE_ENV === "test" || req.method === "GET",
  handler: (_req, res) => void sendError(res, 429, "RATE_LIMITED", "Too many requests"),
}));

app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);

app.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    sendSuccess(res, {
      status: "OK",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    const dbError = error as {
      code?: string;
      message?: string;
      meta?: { code?: string };
    };

    console.error("[DATABASE HEALTH CHECK]", {
      code: dbError.code ?? dbError.meta?.code ?? "UNKNOWN",
      message: (dbError.message ?? "Unknown database error").slice(0, 500),
    });

    sendError(res, 503, "DATABASE_UNAVAILABLE", "Database connection failed");
  }
});

app.use((_req, res) => void sendError(res, 404, "ROUTE_NOT_FOUND", "Route not found"));
app.use(errorHandler);

export default app;

