import { randomUUID } from "crypto";
import fs from "fs";
import type { RequestHandler } from "express";
import multer from "multer";
import { DONATION_RECEIPT_DIR, ensureDonationStorage } from "../config/paths";
import { RECEIPT_EXTENSION_BY_MIME, RECEIPT_RULES } from "../constants/donation";
import { AppError } from "../utils/AppError";

ensureDonationStorage();

const uploader = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => {
      fs.mkdir(DONATION_RECEIPT_DIR, { recursive: true }, (error) => {
        if (error) return callback(error, DONATION_RECEIPT_DIR);
        callback(null, DONATION_RECEIPT_DIR);
      });
    },
    // Server-chosen name: the client's filename is never used on disk.
    filename: (_req, file, callback) =>
      callback(null, `${randomUUID()}${RECEIPT_EXTENSION_BY_MIME[file.mimetype] ?? ""}`),
  }),
  fileFilter: (_req, file, callback) => {
    if (RECEIPT_RULES.mimeTypes.includes(file.mimetype)) return callback(null, true);
    callback(AppError.badRequest(RECEIPT_RULES.typeError));
  },
  limits: { fileSize: RECEIPT_RULES.maxBytes, files: 1 },
}).single("file");

/** Accepts one receipt in the `file` field and enforces type and size before it is written. */
export const uploadReceiptFile: RequestHandler = (req, res, next) => {
  uploader(req, res, (error?: unknown) => {
    if (!error) return next();

    if (error instanceof multer.MulterError) {
      return next(
        AppError.badRequest(
          error.code === "LIMIT_FILE_SIZE" ? RECEIPT_RULES.sizeError : error.message,
        ),
      );
    }
    next(error);
  });
};
