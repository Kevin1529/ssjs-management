import { DEFAULT_SESSION_MAX_HOURS, DEFAULT_SESSION_TTL_SECONDS } from "../constants/auth";
import dotenv from "dotenv";

dotenv.config();

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

function parseOrigins(): string[] {
  return (
    process.env.FRONTEND_ORIGINS ||
    process.env.FRONTEND_ORIGIN ||
    "http://localhost:3000"
  )
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

const nodeEnv = process.env.NODE_ENV || "development";
const jwtSecret = required("JWT_SECRET");

/** Positive number from an env var, or the fallback. */
function positiveNumber(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

/**
 * Validated once at startup so a missing secret stops the server immediately
 * instead of failing on the first login request.
 */
export const env = {
  nodeEnv,
  isProduction: nodeEnv === "production",
  isDevelopment: nodeEnv === "development",
  port: Number(process.env.PORT) || 5000,
  mongoUri: required("MONGO_URI"),
  jwtSecret,
  session: {
    /** How long one login (or one extension) lasts. Default 1 hour. */
    ttlSeconds: Math.round(positiveNumber("SESSION_TTL_SECONDS", DEFAULT_SESSION_TTL_SECONDS)),
    /** Hard ceiling from the original login, however often the session is extended. */
    maxAgeSeconds: Math.round(
      positiveNumber("SESSION_MAX_HOURS", DEFAULT_SESSION_MAX_HOURS) * 3600,
    ),
  },
  /** Optional dedicated CSRF secret; falls back to JWT_SECRET for compatibility. */
  csrfSecret: process.env.CSRF_SECRET || jwtSecret,
  frontendOrigins: parseOrigins(),
  /** Optional absolute base URL used to build upload links (e.g. https://api.example.com). */
  publicBaseUrl: process.env.PUBLIC_BASE_URL?.replace(/\/+$/, ""),

  /** Private (never statically served) storage for donation receipts and receipts. */
  storageDir: process.env.STORAGE_DIR || "",

  /** SMTP settings. Optional: without them emails are logged in development and fail softly in production. */
  mail: {
    host: process.env.SMTP_HOST || "",
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === "true",
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
    from: process.env.MAIL_FROM || "",
    adminNotifyEmail: process.env.ADMIN_NOTIFY_EMAIL || "",
  },

  /** Organisation and payment details shown on the donation form, emails and receipt. */
  donation: {
    orgName: process.env.ORG_NAME || "Shri Saurashtra Sthanakwasi Jain Mitra Mandal",
    supportEmail: process.env.SUPPORT_EMAIL || "ssjmm.pune@gmail.com",
    supportPhone: process.env.SUPPORT_PHONE || "",
    adminPanelUrl: (process.env.ADMIN_PANEL_URL || "").replace(/\/+$/, ""),
    signatoryName: process.env.SIGNATORY_NAME || "",
    signatoryTitle: process.env.SIGNATORY_TITLE || "Authorised Signatory",
    signatureImagePath: process.env.SIGNATURE_IMAGE_PATH || "",
    /** Optional replacement for the embedded logo (PNG/JPG path on the server). */
    logoPath: process.env.ORG_LOGO_PATH || "",
    /** Printed under the organisation name on the receipt. */
    address: process.env.ORG_ADDRESS || "",
    registrationNo: process.env.ORG_REGISTRATION_NO || "",
    bank: {
      accountName: process.env.BANK_ACCOUNT_NAME || "",
      bankName: process.env.BANK_NAME || "",
      accountNumber: process.env.BANK_ACCOUNT_NUMBER || "",
      ifsc: process.env.BANK_IFSC || "",
      upiId: process.env.UPI_ID || "",
      /** Optional absolute URL of a static QR image; otherwise a UPI QR is drawn from `upiId`. */
      qrImageUrl: process.env.PAYMENT_QR_IMAGE_URL || "",
      /** Optional path to your payment QR image on the server; served at GET /api/donations/payment-qr. */
      qrImagePath: process.env.PAYMENT_QR_IMAGE_PATH || "",
    },
  },
} as const;
