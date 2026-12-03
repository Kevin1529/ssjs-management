import fs from "fs";
import path from "path";
import {
  DONATION_GENERATED_RECEIPT_DIR,
  DONATION_RECEIPT_DIR,
  PRIVATE_STORAGE_DIR,
} from "../config/paths";
import { RECEIPT_ID_PATTERN, RECEIPT_RULES } from "../constants/donation";
import { AppError } from "../utils/AppError";
import { detectMimeType, readFileHeader, removeFileQuietly } from "../utils/fileSignature";

const RECEIPT_FOLDER = path.basename(DONATION_RECEIPT_DIR);
const GENERATED_RECEIPT_FOLDER = path.basename(DONATION_GENERATED_RECEIPT_DIR);

/** Relative path stored in the database for a receipt. */
export const receiptRelativePath = (receiptId: string) => `${RECEIPT_FOLDER}/${receiptId}`;
export const generatedReceiptRelativePath = (donationNo: string) =>
  `${GENERATED_RECEIPT_FOLDER}/${donationNo}.pdf`;

/**
 * Resolves a stored relative path to an absolute one and refuses anything that
 * escapes the private storage root (path traversal defence in depth).
 */
export function resolvePrivatePath(relativePath: string): string {
  const absolute = path.resolve(PRIVATE_STORAGE_DIR, relativePath);
  if (!absolute.startsWith(PRIVATE_STORAGE_DIR + path.sep)) {
    throw AppError.badRequest("Invalid file path");
  }
  return absolute;
}

/**
 * Verifies an uploaded receipt by its real content (magic bytes), not the
 * browser-supplied MIME type. Deletes the file and throws when it is invalid.
 */
export async function assertValidReceiptUpload(file: Express.Multer.File): Promise<string> {
  try {
    const actual = detectMimeType(await readFileHeader(file.path));
    if (!actual || actual !== file.mimetype || !RECEIPT_RULES.mimeTypes.includes(actual)) {
      throw AppError.badRequest("The uploaded file content does not match an allowed file type.");
    }
    return actual;
  } catch (error) {
    await removeFileQuietly(file.path);
    throw error;
  }
}

/** Confirms the receipt exists on disk and returns its verified MIME type. */
export async function inspectStoredReceipt(receiptId: string): Promise<string> {
  if (!RECEIPT_ID_PATTERN.test(receiptId)) throw AppError.badRequest("Invalid payment receipt");

  const absolute = resolvePrivatePath(receiptRelativePath(receiptId));
  let mimeType: string | null;

  try {
    mimeType = detectMimeType(await readFileHeader(absolute));
  } catch {
    throw AppError.badRequest("Payment receipt was not found. Please upload it again.");
  }

  if (!mimeType || !RECEIPT_RULES.mimeTypes.includes(mimeType)) {
    throw AppError.badRequest("Invalid payment receipt");
  }
  return mimeType;
}

export const fileExists = (absolutePath: string) =>
  fs.promises
    .access(absolutePath)
    .then(() => true)
    .catch(() => false);
