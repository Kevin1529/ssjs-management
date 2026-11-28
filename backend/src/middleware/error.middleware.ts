import multer from "multer";
import type { ErrorRequestHandler, RequestHandler } from "express";
import { env } from "../config/env";
import { AppError } from "../utils/AppError";

/** Shape of client errors raised by Express/body-parser (the `http-errors` package). */
interface HttpError {
  status?: number;
  statusCode?: number;
  expose?: boolean;
  type?: string;
  message: string;
}

const isClientHttpError = (error: unknown): error is HttpError => {
  if (typeof error !== "object" || error === null) return false;

  const status = (error as HttpError).status ?? (error as HttpError).statusCode;
  return (
    typeof status === "number" && status >= 400 && status < 500 && (error as HttpError).expose === true
  );
};

export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(AppError.notFound("Route not found"));
};

/** Single place that turns any error into a JSON response. */
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof AppError) {
    if (error.statusCode >= 500) {
      console.error(error.message, error.originalError ?? error);
    }

    res.status(error.statusCode).json({ success: false, message: error.message, ...error.extra });
    return;
  }

  if (error instanceof multer.MulterError) {
    res.status(400).json({ success: false, message: error.message });
    return;
  }

  // Malformed JSON, oversized body, etc.
  if (isClientHttpError(error)) {
    res.status(error.status ?? error.statusCode ?? 400).json({
      success: false,
      // Don't echo the JSON parser's internal wording back to clients.
      message: error.type === "entity.parse.failed" ? "Invalid JSON in request body" : error.message,
    });
    return;
  }

  console.error("Unhandled error:", error);

  res.status(500).json({
    success: false,
    message: env.isProduction || !(error instanceof Error) ? "Unexpected server error" : error.message,
  });
};
