import type { ErrorRequestHandler } from "express";
import { AppError } from "./app-error.js";
import { sendError } from "./api-response.js";

export const errorHandler: ErrorRequestHandler = (
  error,
  _req,
  res,
  _next,
) => {
  if (error instanceof AppError) {
    sendError(
      res,
      error.statusCode,
      error.code,
      error.message,
      error.details,
    );
    return;
  }

  console.error("Unhandled application error:", error);

  sendError(
    res,
    500,
    "INTERNAL_SERVER_ERROR",
    "An unexpected error occurred",
  );
};
