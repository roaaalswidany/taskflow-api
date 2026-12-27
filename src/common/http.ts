import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";
import { z } from "zod";
import { AppError } from "./app-error.js";

export const requestContext: RequestHandler = (req, res, next) => {
  const id = randomUUID();
  const start = Date.now();
  res.setHeader("X-Request-Id", id);
  res.on("finish", () => {
    if (process.env.NODE_ENV !== "test")
      console.log(JSON.stringify({ id, method: req.method, path: req.baseUrl + req.path, status: res.statusCode, ms: Date.now() - start }));
  });
  next();
};

export function parse<T extends z.ZodType>(schema: T, value: unknown): z.output<T> {
  const result = schema.safeParse(value);
  if (!result.success)
    throw new AppError(400, "VALIDATION_ERROR", "Invalid input", z.flattenError(result.error));
  return result.data;
}
