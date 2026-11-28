import type { Request } from "express";
import { env } from "../config/env";
import { UPLOAD_RULES, type UploadType } from "../constants/upload";
import { AppError } from "../utils/AppError";
import { detectMimeType, readFileHeader, removeFileQuietly } from "../utils/fileSignature";

/**
 * Checks the file's real content (magic bytes) instead of trusting the
 * browser-provided MIME type. Deletes the file and throws when it is not valid.
 */
export async function assertValidUpload(file: Express.Multer.File, type: UploadType): Promise<void> {
  try {
    const actualType = detectMimeType(await readFileHeader(file.path));
    const isValid =
      actualType !== null &&
      actualType === file.mimetype &&
      UPLOAD_RULES[type].mimeTypes.includes(actualType);

    if (!isValid) {
      throw AppError.badRequest("The uploaded file content does not match an allowed file type.");
    }
  } catch (error) {
    await removeFileQuietly(file.path);
    throw error;
  }
}

export function buildFileUrl(req: Request, filename: string): string {
  const baseUrl = env.publicBaseUrl ?? `${req.protocol}://${req.get("host")}`;
  return `${baseUrl}/uploads/${filename}`;
}
