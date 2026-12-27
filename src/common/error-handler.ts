import type { ErrorRequestHandler } from "express";
import { AppError } from "./app-error.js";
import { sendError } from "./api-response.js";

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof AppError)
    return void sendError(res, error.statusCode, error.code, error.message, error.details);
  if (error?.type === "entity.parse.failed")
    return void sendError(res, 400, "MALFORMED_JSON", "Malformed JSON body");
  if (error?.type === "entity.too.large")
    return void sendError(res, 413, "PAYLOAD_TOO_LARGE", "Request body too large");
  if (error?.code === "P2002")
    return void sendError(res, 409, "CONFLICT", "Resource already exists");
  if (error?.code === "P2025")
    return void sendError(res, 404, "NOT_FOUND", "Resource not found");
  console.error("Unhandled application error:", error);
  sendError(res, 500, "INTERNAL_SERVER_ERROR", "An unexpected error occurred");
};
