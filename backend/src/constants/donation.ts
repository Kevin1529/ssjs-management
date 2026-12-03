/** Single source of truth for donation rules shared by validation, PDFs and emails. */

export const DONATION_STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const;
export type DonationStatus = (typeof DONATION_STATUSES)[number];

export const DONATION_STATUS_LABEL: Record<DonationStatus, string> = {
  PENDING: "Pending Approval",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

/**
 * Donation categories. Add or rename here; the frontend reads them from
 * GET /api/donations/config. Each donation stores a snapshot of the label,
 * so renaming never rewrites history.
 */
export const DONATION_CATEGORIES = [
  { code: "EDUCATION", label: "Education Fund", requiresDescription: false },
  { code: "MEDICAL", label: "Medical Support", requiresDescription: false },
  { code: "COMMUNITY", label: "Community Development", requiresDescription: false },
  { code: "OTHER", label: "Other", requiresDescription: true },
] as const;

export type DonationCategoryCode = (typeof DONATION_CATEGORIES)[number]["code"];

export const DONATION_LIMITS = {
  /** Minimum per selected category, in whole rupees. */
  minAmount: 500,
  /** Sanity ceiling per category; guards against typos and overflow. */
  maxAmount: 10_000_000,
  fullName: { min: 2, max: 100 },
  email: 254,
  address: { min: 10, max: 300 },
  otherDescriptionMaxLength: 100,
  utr: { min: 6, max: 35 },
} as const;

export const DONATION_NUMBER_PREFIX = "DON";
export const DONATION_TIMEZONE = "Asia/Kolkata";
/** IST offset used when turning a YYYY-MM-DD filter into an exact range. */
export const IST_OFFSET = "+05:30";

export const RECEIPT_RULES = {
  mimeTypes: ["application/pdf", "image/jpeg", "image/png"] as readonly string[],
  maxBytes: 5 * 1024 * 1024,
  typeError: "Payment receipt must be a PDF, JPG or PNG file.",
  sizeError: "Payment receipt must be 5 MB or smaller.",
} as const;

export const RECEIPT_EXTENSION_BY_MIME: Record<string, string> = {
  "application/pdf": ".pdf",
  "image/jpeg": ".jpg",
  "image/png": ".png",
};

/** A server-generated receipt id: UUID + allowed extension. Anything else is rejected. */
export const RECEIPT_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|jpg|png)$/;

export const AUDIT_ACTIONS = {
  donationSubmitted: "DONATION_SUBMITTED",
  donationApproved: "DONATION_APPROVED",
  donationRejected: "DONATION_REJECTED",
  receiptResent: "DONATION_RECEIPT_RESENT",
} as const;
