import fs from "fs";
import path from "path";
import { env } from "./env";

export const UPLOAD_DIR = path.resolve(process.cwd(), "uploads");

export function ensureUploadDir(): void {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

/**
 * Private storage root. Unlike UPLOAD_DIR it is NOT mounted with express.static,
 * so files here are reachable only through authenticated controllers.
 */
export const PRIVATE_STORAGE_DIR = path.resolve(process.cwd(), env.storageDir || "storage");
export const DONATION_RECEIPT_DIR = path.join(PRIVATE_STORAGE_DIR, "donation-receipts");
export const DONATION_GENERATED_RECEIPT_DIR = path.join(PRIVATE_STORAGE_DIR, "generated-receipts");

export function ensureDonationStorage(): void {
  fs.mkdirSync(DONATION_RECEIPT_DIR, { recursive: true });
  fs.mkdirSync(DONATION_GENERATED_RECEIPT_DIR, { recursive: true });
}

/** Directory holding bundled static assets such as the receipt logo. */
export const ASSETS_DIR = path.resolve(__dirname, "..", "..", "assets");
