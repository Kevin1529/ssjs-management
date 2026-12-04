import { randomUUID } from "crypto";
import fs from "fs";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import multer from "multer";
import { ensureUploadDir, UPLOAD_DIR } from "../config/paths";
import {
  EXTENSION_BY_MIME_TYPE,
  isUploadType,
  UPLOAD_RULES,
  UPLOAD_TYPES,
  type UploadType,
} from "../constants/upload";
import { AppError } from "../utils/AppError";

ensureUploadDir();

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    fs.mkdir(UPLOAD_DIR, { recursive: true }, (error) => {
      if (error) return callback(error, UPLOAD_DIR);
      callback(null, UPLOAD_DIR);
    });
  },
  filename: (_req, file, callback) =>
    callback(null, `${randomUUID()}${EXTENSION_BY_MIME_TYPE[file.mimetype] || ""}`),
});

/** One uploader per type so each enforces its own size limit before writing to disk. */
const createUploader = (type: UploadType) =>
  multer({
    storage,
    fileFilter: (_req, file, callback) => {
      if (UPLOAD_RULES[type].mimeTypes.includes(file.mimetype)) {
        return callback(null, true);
      }
      callback(AppError.badRequest(UPLOAD_RULES[type].typeError));
    },
    limits: { fileSize: UPLOAD_RULES[type].maxBytes, files: 1 },
  }).single("file");

const uploaders = Object.fromEntries(
  UPLOAD_TYPES.map((type) => [type, createUploader(type)]),
) as Record<UploadType, RequestHandler>;

/**
 * Accepts one file in the `file` field. Requires `?type=photo|document`
 * and rejects an invalid type before reading the upload body.
 */
export const uploadSingleFile: RequestHandler = (req: Request, res: Response, next: NextFunction) => {
  const type = req.query.type;

  if (!isUploadType(type)) {
    return next(AppError.badRequest("Upload type must be photo or document."));
  }

  uploaders[type](req, res, (error?: unknown) => {
    if (!error) return next();

    if (error instanceof multer.MulterError) {
      return next(
        AppError.badRequest(
          error.code === "LIMIT_FILE_SIZE" ? UPLOAD_RULES[type].sizeError : error.message,
        ),
      );
    }
    next(error);
  });
};
