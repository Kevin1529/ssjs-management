/**
 * Shared, pure validation rules. Each returns an error message, or undefined
 * when the value is fine. They mirror the backend so users get instant
 * feedback; the server remains the authority.
 */
import { todayISODate } from "@/lib/date-format";
import {
  DEFAULT_COUNTRY_CODE,
  isValidMobileNumber,
  isValidOtp,
  normalizeMobileNumber,
} from "@/lib/phone";

export type FieldErrors<K extends string = string> = Partial<Record<K, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UNSAFE_TEXT = /[\u0000-\u001f<>]/;

export const MAX_AGE_YEARS = 120;

export function required(value: string | null | undefined, label: string) {
  return value?.trim() ? undefined : `${label} is required.`;
}

export function maxLength(value: string, limit: number, label: string) {
  return value.trim().length > limit ? `${label} must be ${limit} characters or fewer.` : undefined;
}

export function validateEmail(value: string) {
  const email = value.trim();
  if (!email) return "Email address is required.";
  if (email.length > 254) return "Email address is too long.";
  if (!EMAIL_PATTERN.test(email)) return "Enter a valid email address, e.g. you@example.com.";
  return undefined;
}

export function validateMobile(value: string) {
  const mobile = normalizeMobileNumber(value);
  if (!mobile || mobile === DEFAULT_COUNTRY_CODE) return "Mobile number is required.";
  if (mobile.startsWith(DEFAULT_COUNTRY_CODE)) {
    const national = mobile.slice(DEFAULT_COUNTRY_CODE.length);
    if (!/^\d{10}$/.test(national)) return "Enter a valid 10-digit mobile number.";
  }
  if (!isValidMobileNumber(mobile)) {
    return "Enter a valid mobile number with country code, e.g. +919876543210.";
  }
  return undefined;
}

export function validateOtp(value: string) {
  if (!value.trim()) return "Verification code is required.";
  if (!isValidOtp(value)) return "Enter the 6-digit verification code.";
  return undefined;
}

export function validatePassword(value: string) {
  if (!value) return "Password is required.";
  if (value.length > 128) return "Password must be 128 characters or fewer.";
  return undefined;
}

export function validateFullName(value: string) {
  const name = value.trim();
  if (!name) return "Full name is required.";
  if (name.length < 2) return "Full name must be at least 2 characters.";
  if (name.length > 100) return "Full name must be 100 characters or fewer.";
  if (UNSAFE_TEXT.test(name)) return "Full name contains characters that are not allowed.";
  return undefined;
}

export function validateDateOfBirth(value: string) {
  if (!value) return "Date of birth is required.";
  if (Number.isNaN(Date.parse(value))) return "Enter a valid date of birth.";
  if (value >= todayISODate()) return "Date of birth must be in the past.";
  const oldest = new Date();
  oldest.setFullYear(oldest.getFullYear() - MAX_AGE_YEARS);
  if (new Date(value) < oldest) return "Enter a valid date of birth.";
  return undefined;
}

export function validatePincode(value: string) {
  const pin = value.trim();
  if (!pin) return "PIN code is required.";
  if (pin.length > 20 || !/^[A-Za-z0-9][A-Za-z0-9 -]{2,}$/.test(pin)) {
    return "Enter a valid PIN code.";
  }
  return undefined;
}

export function validateTextRequired(value: string, label: string, limit: number) {
  return required(value, label) ?? maxLength(value, limit, label);
}

const OLD_MEMBERSHIP_PATTERN = /^[A-Za-z0-9][A-Za-z0-9/\-\s]*$/;

export function validateOldMembershipNumber(value: string) {
  const number = value.trim();
  if (!number) return "Old membership number is required.";
  if (number.length > 30) return "Old membership number must be 30 characters or fewer.";
  if (!OLD_MEMBERSHIP_PATTERN.test(number)) {
    return "Use only letters, numbers, spaces, / or - in the old membership number.";
  }
  return undefined;
}

export function validateRejectionReason(value: string, limit = 1000) {
  return required(value, "Reason") ?? maxLength(value, limit, "Reason");
}

export function validateCategoryName(value: string) {
  const name = value.trim();
  if (!name) return "Category name is required.";
  if (name.length < 2) return "Category name must be at least 2 characters.";
  if (name.length > 80) return "Category name must be 80 characters or fewer.";
  if (UNSAFE_TEXT.test(name)) return "Category name contains characters that are not allowed.";
  return undefined;
}

/** Drops undefined entries so `Object.keys(errors).length` means "has errors". */
export function compact<K extends string>(errors: Record<K, string | undefined>): FieldErrors<K> {
  const result: FieldErrors<K> = {};
  for (const key of Object.keys(errors) as K[]) {
    if (errors[key]) result[key] = errors[key];
  }
  return result;
}
