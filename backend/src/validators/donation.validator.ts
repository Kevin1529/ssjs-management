import {
  DONATION_LIMITS,
  DONATION_STATUSES,
  IST_OFFSET,
  RECEIPT_ID_PATTERN,
  type DonationStatus,
} from "../constants/donation";
import { AppError } from "../utils/AppError";
import { isRecord, isValidEmail, MOBILE_PATTERN } from "./common";

/** Letters, spaces and the punctuation found in real names: A. K. O'Neil-Rao */
const PAN_NAME_PATTERN = /^[\p{L}][\p{L} .'-]*$/u;
const UTR_PATTERN = /^[A-Z0-9]+$/;
const INDIAN_MOBILE_PATTERN = /^[6-9]\d{9}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export interface DonationLineInput {
  code: string;
  label: string;
  labelGu: string;
  amount: number;
}

export interface CreateDonationInput {
  fullName: string;
  email: string;
  mobileNumber: string;
  address: string;
  categories: DonationLineInput[];
  totalAmount: number;
  utrNumber: string;
  receiptId: string;
  receiptOriginalName?: string;
}

const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

/** Accepts "9876543210", "+91 98765-43210" and other country codes; returns E.164 or null. */
export function normalizeDonorMobile(value: unknown): string | null {
  const compact = text(value).replace(/[\s-]/g, "");
  if (INDIAN_MOBILE_PATTERN.test(compact)) return `+91${compact}`;
  return MOBILE_PATTERN.test(compact) ? compact : null;
}

/** Whole rupees only. Rejects "500.5", "5e2", "", negatives and non-numbers. */
function parseWholeRupees(value: unknown): number | null {
  if (typeof value === "number") return Number.isInteger(value) ? value : null;
  if (typeof value === "string" && /^\d{1,9}$/.test(value.trim())) return Number(value.trim());
  return null;
}

/** The slice of a stored category the validator needs. */
export interface CategoryRule {
  code: string;
  name: string;
  nameGu?: string;
  requiresDescription: boolean;
}

export function parseDonationCategories(
  value: unknown,
  allowed: readonly CategoryRule[],
): DonationLineInput[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw AppError.badRequest("Select at least one donation category");
  }
  if (value.length > allowed.length) {
    throw AppError.badRequest("Too many donation categories");
  }

  const seen = new Set<string>();

  return value.map((row) => {
    const data = isRecord(row) ? row : {};
    const code = text(data.code);
    const category = allowed.find((item) => item.code === code);
    if (!category) throw AppError.badRequest("Invalid donation category");

    if (seen.has(code)) throw AppError.badRequest(`${category.name} was selected more than once`);
    seen.add(code);

    const amount = parseWholeRupees(data.amount);
    if (amount === null) {
      throw AppError.badRequest(`Enter a valid whole-rupee amount for ${category.name}`);
    }
    if (amount < DONATION_LIMITS.minAmount) {
      throw AppError.badRequest(
        `Minimum donation for ${category.name} is ₹${DONATION_LIMITS.minAmount}`,
      );
    }
    if (amount > DONATION_LIMITS.maxAmount) {
      throw AppError.badRequest(`Amount for ${category.name} is too large`);
    }

    const otherDescription = text(data.otherDescription).replace(/\s+/g, " ");
    if (category.requiresDescription) {
      if (!otherDescription) {
        throw AppError.badRequest(`Describe your donation for ${category.name}`);
      }
      if (otherDescription.length > DONATION_LIMITS.otherDescriptionMaxLength) {
        throw AppError.badRequest(
          `Description for ${category.name} must be ${DONATION_LIMITS.otherDescriptionMaxLength} characters or fewer`,
        );
      }
    }

    return {
      code,
      label: category.requiresDescription
        ? `${category.name}: ${otherDescription}`
        : category.name,
      labelGu: category.nameGu || "",
      amount,
    };
  });
}

export function normalizeUtr(value: unknown): string {
  return text(value).replace(/\s+/g, "").toUpperCase();
}

export function parseCreateDonationInput(
  body: unknown,
  allowedCategories: readonly CategoryRule[],
): CreateDonationInput {
  const data = isRecord(body) ? body : {};
  const { fullName: nameLimit, address: addressLimit, utr: utrLimit } = DONATION_LIMITS;

  const fullName = text(data.fullName).replace(/\s+/g, " ");
  if (!fullName) throw AppError.badRequest("Full name (as per PAN card) is required");
  if (
    fullName.length < nameLimit.min ||
    fullName.length > nameLimit.max ||
    !PAN_NAME_PATTERN.test(fullName)
  ) {
    throw AppError.badRequest("Enter your full name as per PAN card, using letters only");
  }

  const email = text(data.email).toLowerCase();
  if (!email) throw AppError.badRequest("Email address is required");
  if (email.length > DONATION_LIMITS.email || !isValidEmail(email)) {
    throw AppError.badRequest("Enter a valid email address");
  }

  if (!text(data.mobileNumber)) throw AppError.badRequest("Mobile number is required");
  const mobileNumber = normalizeDonorMobile(data.mobileNumber);
  if (!mobileNumber) {
    throw AppError.badRequest("Enter a valid 10-digit mobile number, or include the country code");
  }

  const address = text(data.address).replace(/[ \t]+/g, " ");
  if (!address) throw AppError.badRequest("Address is required");
  if (address.length < addressLimit.min || address.length > addressLimit.max) {
    throw AppError.badRequest(
      `Address must be between ${addressLimit.min} and ${addressLimit.max} characters`,
    );
  }

  const categories = parseDonationCategories(data.categories, allowedCategories);
  // Computed here and never read from the request, so a tampered total is impossible.
  const totalAmount = categories.reduce((sum, line) => sum + line.amount, 0);

  const utrNumber = normalizeUtr(data.utrNumber);
  if (!utrNumber) throw AppError.badRequest("UTR / transaction number is required");
  if (
    utrNumber.length < utrLimit.min ||
    utrNumber.length > utrLimit.max ||
    !UTR_PATTERN.test(utrNumber)
  ) {
    throw AppError.badRequest(
      `UTR / transaction number must be ${utrLimit.min}-${utrLimit.max} letters or digits`,
    );
  }

  const receiptId = text(data.receiptId);
  if (!receiptId) throw AppError.badRequest("Payment receipt is required");
  if (!RECEIPT_ID_PATTERN.test(receiptId)) throw AppError.badRequest("Invalid payment receipt");

  return {
    fullName,
    email,
    mobileNumber,
    address,
    categories,
    totalAmount,
    utrNumber,
    receiptId,
  };
}

export interface DonationListFilters {
  donationNo: string;
  donorName: string;
  email: string;
  mobile: string;
  status: DonationStatus | "ALL";
  from?: Date;
  to?: Date;
  minAmount?: number;
  maxAmount?: number;
}

const queryText = (value: unknown, max = 100): string =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

function parseOptionalAmount(value: unknown, label: string): number | undefined {
  if (value === undefined || value === "") return undefined;
  const parsed = typeof value === "string" ? Number(value) : NaN;
  if (!Number.isFinite(parsed) || parsed < 0) throw AppError.badRequest(`Invalid ${label}`);
  return parsed;
}

/** `YYYY-MM-DD` interpreted in IST, the organisation's local day. */
function parseDayBoundary(value: unknown, label: string, endOfDay: boolean): Date | undefined {
  if (value === undefined || value === "") return undefined;
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) {
    throw AppError.badRequest(`Invalid ${label} date`);
  }

  const date = new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}${IST_OFFSET}`);
  if (Number.isNaN(date.getTime())) throw AppError.badRequest(`Invalid ${label} date`);
  return date;
}

export function parseDonationListFilters(query: Record<string, unknown>): DonationListFilters {
  const rawStatus = queryText(query.status) || "ALL";
  if (rawStatus !== "ALL" && !(DONATION_STATUSES as readonly string[]).includes(rawStatus)) {
    throw AppError.badRequest("Invalid donation status");
  }

  const from = parseDayBoundary(query.from, "start", false);
  const to = parseDayBoundary(query.to, "end", true);
  if (from && to && from > to) throw AppError.badRequest("Start date must be before end date");

  const minAmount = parseOptionalAmount(query.minAmount, "minimum amount");
  const maxAmount = parseOptionalAmount(query.maxAmount, "maximum amount");
  if (minAmount !== undefined && maxAmount !== undefined && minAmount > maxAmount) {
    throw AppError.badRequest("Minimum amount must not exceed maximum amount");
  }

  return {
    donationNo: queryText(query.donationNo),
    donorName: queryText(query.donorName),
    email: queryText(query.email),
    mobile: queryText(query.mobile).replace(/[\s-]/g, ""),
    status: rawStatus as DonationStatus | "ALL",
    from,
    to,
    minAmount,
    maxAmount,
  };
}
