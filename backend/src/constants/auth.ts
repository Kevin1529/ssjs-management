export const ONE_DAY_MS = 24 * 60 * 60 * 1000;
export const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;
export const ONE_HOUR_MS = 60 * 60 * 1000;

/** Must match the cookie lifetime in utils/cookies.ts. */
export const TOKEN_EXPIRY = "1d" as const;

export const COOKIE_NAMES = {
  user: "userToken",
  admin: "adminToken",
  csrf: "csrfToken",
} as const;

export type AuthCookieName = typeof COOKIE_NAMES.user | typeof COOKIE_NAMES.admin;

export const OTP = {
  length: 6,
  ttlMs: 5 * 60 * 1000,
  maxAttempts: 5,
  bcryptRounds: 10,
} as const;

export const ADMIN_ROLE = "ADMIN";
