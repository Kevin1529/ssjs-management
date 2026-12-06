/** Single source of truth for donation rules shared by validation, PDFs and emails. */

export const DONATION_STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const;
export type DonationStatus = (typeof DONATION_STATUSES)[number];

export const DONATION_STATUS_LABEL: Record<DonationStatus, string> = {
  PENDING: "Pending Approval",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

/**
 * Default donation categories. They are copied into the database the first time
 * the app runs; after that admins manage them under Donation Management ->
 * Categories. Each donation stores a snapshot of the English name, so renaming
 * or removing a category never rewrites history.
 */
export const DEFAULT_DONATION_CATEGORIES = [
  { code: "JEEVDAYA", name: "Jeevdaya", nameGu: "જીવદયા" },
  { code: "SWAMI_VATSALYA", name: "Swami Vatsalya", nameGu: "સ્વામી વાત્સલ્ય" },
  { code: "SADHU_SADHVI_VAIYAVACH", name: "Sadhu-Sadhvi Vaiyavach", nameGu: "સાધુ-સાધ્વી વૈયાવચ્ચ" },
  { code: "CHATURMAS_NIBHAV", name: "Chaturmas Nibhav", nameGu: "ચાતુર્માસ નિભાવ" },
  { code: "AYAMBIL", name: "Ayambil", nameGu: "આયંબિલ" },
  {
    code: "GYANOTEJAK",
    name: "Gyanotejak (Dharmik) / Vidhotejak",
    nameGu: "જ્ઞાનોતેજક (ધાર્મિક) / વિદ્યોતેજક",
  },
  { code: "MANAVRAHAT", name: "Manavrahat", nameGu: "માનવરાહત" },
  { code: "CHAAS_PANI_VITRAN", name: "Chaas / Pani vitran", nameGu: "છાસ / પાણી વિતરણ" },
  { code: "MANDAL_BHET", name: "Mandal Bhet", nameGu: "મંડળ ભેટ" },
  {
    code: "UCHHAMANI_PRATIKRAMAN",
    name: "Uchhamani Pratikraman / Kausag",
    nameGu: "ઉછામણી પ્રતિક્રમણ / કાઉસગ્ગ",
  },
  { code: "PRABHAVNA", name: "Prabhavna", nameGu: "પ્રભાવના" },
  { code: "NEW_MEMBERS", name: "New Members", nameGu: "નવા સભ્ય" },
  { code: "GAUTAM_PRASADI", name: "Gautam Prasadi", nameGu: "ગૌતમ પ્રસાદી" },
] as const;

/** The built-in "Others" category: always present, cannot be removed, asks the donor to describe the cause. */
export const OTHER_CATEGORY = { code: "OTHER", name: "Others", nameGu: "" } as const;
/** Keeps "Others" last in every list. */
export const OTHER_SORT_ORDER = 1_000_000;

export const CATEGORY_LIMITS = {
  name: { min: 2, max: 80 },
  nameGu: { max: 80 },
  /** Ceiling on how many categories can exist. */
  maxCount: 60,
} as const;

export const DONATION_LIMITS = {
  /** Minimum per selected category, in whole rupees. */
  minAmount: 100,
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
  categoryCreated: "DONATION_CATEGORY_CREATED",
  categoryUpdated: "DONATION_CATEGORY_UPDATED",
  categoryDeleted: "DONATION_CATEGORY_DELETED",
} as const;
