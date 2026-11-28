import { AppError } from "../utils/AppError";

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MOBILE_PATTERN = /^\+[1-9]\d{7,14}$/;
export const OTP_PATTERN = /^\d{6}$/;
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const isValidEmail = (value: unknown): value is string =>
  typeof value === "string" && EMAIL_PATTERN.test(value.trim());

export const isValidMobileNumber = (value: unknown): value is string =>
  typeof value === "string" && MOBILE_PATTERN.test(value);

export const isValidOtp = (value: unknown): value is string =>
  typeof value === "string" && OTP_PATTERN.test(value);

/** True for http(s) URLs only, which rules out `javascript:` and `data:` links. */
export function isHttpUrl(value: unknown, maxLength: number): value is string {
  if (typeof value !== "string" || value.length > maxLength) return false;

  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

/** Returns a past date, or null when the value is not a valid past date. */
export function parseDateOfBirth(value: unknown): Date | null {
  if (typeof value !== "string") return null;

  const date = new Date(value);
  return Number.isNaN(date.getTime()) || date >= new Date() ? null : date;
}

/** Returns the id when it is a 24-character hex ObjectId, otherwise throws a 400. */
export function requireObjectId(value: unknown, message = "Invalid user ID"): string {
  if (typeof value !== "string" || !OBJECT_ID_PATTERN.test(value)) {
    throw AppError.badRequest(message);
  }
  return value;
}
