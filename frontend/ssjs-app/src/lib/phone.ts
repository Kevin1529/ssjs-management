const MOBILE_PATTERN = /^\+[1-9]\d{7,14}$/;
const OTP_PATTERN = /^\d{6}$/;

export const DEFAULT_COUNTRY_CODE = "+91";
export const OTP_LENGTH = 6;

export const INDIAN_MOBILE_LENGTH = 10;
const COUNTRY_DIGITS = "91";

/**
 * Reduces whatever was typed or pasted ("+91 98765-43210", "098765 43210") to
 * the 10 national digits, so the +91 prefix is never duplicated.
 */
export function toNationalDigits(value: string) {
  const trimmed = value.trim();
  // Stored or pasted "+91…": drop the prefix itself, never its digits as data.
  let digits = (trimmed.startsWith(`+${COUNTRY_DIGITS}`) ? trimmed.slice(3) : trimmed).replace(
    /\D/g,
    "",
  );
  if (digits.startsWith(COUNTRY_DIGITS) && digits.length > INDIAN_MOBILE_LENGTH) {
    digits = digits.slice(COUNTRY_DIGITS.length);
  }
  digits = digits.replace(/^0+/, "");
  return digits.slice(0, INDIAN_MOBILE_LENGTH);
}

/** Removes spaces and dashes so "+91 98765-43210" becomes "+919876543210". */
export function normalizeMobileNumber(value: string) {
  return value.replace(/[\s-]/g, "");
}

export function isValidMobileNumber(value: string) {
  return MOBILE_PATTERN.test(value);
}

export function isValidOtp(value: string) {
  return OTP_PATTERN.test(value);
}

export function sanitizeOtp(value: string) {
  return value.replace(/\D/g, "").slice(0, OTP_LENGTH);
}
