import { RECEIPT_UPLOAD } from "@/constants/upload";
import type { DonationConfig } from "@/types/donation";

/** Mirrors the backend rules so users get instant feedback; the server remains the authority. */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PAN_NAME_PATTERN = /^[\p{L}][\p{L} .'-]*$/u;
const UTR_PATTERN = /^[A-Z0-9]{6,35}$/;
const INDIAN_MOBILE_PATTERN = /^[6-9]\d{9}$/;
const INTERNATIONAL_MOBILE_PATTERN = /^\+[1-9]\d{7,14}$/;

export interface DonationFormValues {
  fullName: string;
  email: string;
  mobileNumber: string;
  address: string;
  utrNumber: string;
  otherDescription: string;
  /** Codes of the ticked categories. */
  selected: string[];
  /** Raw amount text per category code. */
  amounts: Record<string, string>;
  receipt: File | null;
}

export const EMPTY_DONATION_FORM: DonationFormValues = {
  fullName: "",
  email: "",
  mobileNumber: "",
  address: "",
  utrNumber: "",
  otherDescription: "",
  selected: [],
  amounts: {},
  receipt: null,
};

export type DonationFormErrors = Partial<
  Record<
    "fullName" | "email" | "mobileNumber" | "address" | "utrNumber" | "receipt" | "categories" | string,
    string
  >
>;

/** Key used for a category's amount error, e.g. "amount:EDUCATION". */
export const amountErrorKey = (code: string) => `amount:${code}`;

/** "98765 43210" -> "9876543210"; "+91 98765-43210" -> "+919876543210". */
export function normalizeDonorMobile(value: string) {
  return value.replace(/[\s-]/g, "");
}

export function normalizeUtr(value: string) {
  return value.replace(/\s+/g, "").toUpperCase();
}

/** Whole rupees only; returns null for blank or invalid text. */
export function parseAmount(text: string | undefined): number | null {
  const trimmed = (text ?? "").trim();
  return /^\d{1,9}$/.test(trimmed) ? Number(trimmed) : null;
}

export function validateReceiptFile(file: File): string | null {
  if (!(RECEIPT_UPLOAD.types as readonly string[]).includes(file.type)) {
    return RECEIPT_UPLOAD.typeError;
  }
  if (file.size > RECEIPT_UPLOAD.maxBytes) return RECEIPT_UPLOAD.sizeError;
  return null;
}

/** Sum of every ticked category with a valid amount, for the live total. */
export function calculateTotal(values: DonationFormValues): number {
  return values.selected.reduce((sum, code) => sum + (parseAmount(values.amounts[code]) ?? 0), 0);
}

export function validateAmounts(
  values: DonationFormValues,
  config: DonationConfig,
): DonationFormErrors {
  const errors: DonationFormErrors = {};

  if (values.selected.length === 0) {
    errors.categories = "Select at least one donation category.";
  }

  for (const code of values.selected) {
    const text = values.amounts[code];
    const amount = parseAmount(text);
    const label = config.categories.find((category) => category.code === code)?.label ?? code;

    if (!text?.trim()) errors[amountErrorKey(code)] = `Enter an amount for ${label}.`;
    else if (amount === null) errors[amountErrorKey(code)] = "Enter a whole-rupee amount.";
    else if (amount < config.minAmount) {
      errors[amountErrorKey(code)] = `Minimum donation is ₹${config.minAmount}.`;
    } else if (amount > config.maxAmount) errors[amountErrorKey(code)] = "Amount is too large.";
  }

  return errors;
}

export function validateDonationForm(
  values: DonationFormValues,
  config: DonationConfig,
): DonationFormErrors {
  const errors: DonationFormErrors = {};

  const name = values.fullName.trim().replace(/\s+/g, " ");
  if (!name) errors.fullName = "Full name (as per PAN card) is required.";
  else if (name.length < 2 || name.length > 100 || !PAN_NAME_PATTERN.test(name)) {
    errors.fullName = "Use letters only, exactly as printed on your PAN card.";
  }

  const email = values.email.trim();
  if (!email) errors.email = "Email address is required.";
  else if (!EMAIL_PATTERN.test(email)) errors.email = "Enter a valid email address.";

  const mobile = normalizeDonorMobile(values.mobileNumber);
  if (!mobile) errors.mobileNumber = "Mobile number is required.";
  else if (!INDIAN_MOBILE_PATTERN.test(mobile) && !INTERNATIONAL_MOBILE_PATTERN.test(mobile)) {
    errors.mobileNumber = "Enter a 10-digit mobile number, or include the country code.";
  }

  const address = values.address.trim();
  if (!address) errors.address = "Address is required.";
  else if (address.length < 10) errors.address = "Please enter your complete address.";
  else if (address.length > 300) errors.address = "Address must be 300 characters or fewer.";

  Object.assign(errors, validateAmounts(values, config));

  const describedCategory = config.categories.find((category) => category.requiresDescription);
  if (describedCategory && values.selected.includes(describedCategory.code)) {
    const description = values.otherDescription.trim().replace(/\s+/g, " ");
    if (!description) errors.otherDescription = "Describe your other donation cause.";
    else if (description.length > config.otherDescriptionMaxLength) {
      errors.otherDescription = `Description must be ${config.otherDescriptionMaxLength} characters or fewer.`;
    }
  }

  const utr = normalizeUtr(values.utrNumber);
  if (!utr) errors.utrNumber = "UTR / transaction number is required.";
  else if (!UTR_PATTERN.test(utr)) {
    errors.utrNumber = "UTR must be 6-35 letters or digits, with no symbols.";
  }

  if (!values.receipt) errors.receipt = "Upload your payment receipt.";
  else {
    const fileError = validateReceiptFile(values.receipt);
    if (fileError) errors.receipt = fileError;
  }

  return errors;
}

/** UPI deep link; scanning it pre-fills the payee and the exact amount. */
export function buildUpiLink(upiId: string, payeeName: string, amount: number, note: string) {
  const params = new URLSearchParams({
    pa: upiId,
    pn: payeeName,
    am: String(amount),
    cu: "INR",
    tn: note,
  });
  return `upi://pay?${params.toString().replace(/\+/g, "%20")}`;
}
