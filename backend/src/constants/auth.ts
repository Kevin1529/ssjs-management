export const ONE_DAY_MS = 24 * 60 * 60 * 1000;
export const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;
export const ONE_HOUR_MS = 60 * 60 * 1000;

/**
 * Login sessions last one hour. The frontend warns before the end and can extend the
 * session; see services/session.service.ts. Both values can be overridden with env vars.
 */
export const DEFAULT_SESSION_TTL_SECONDS = 60 * 60;
/** A session can be extended, but never past this long after the original login. */
export const DEFAULT_SESSION_MAX_HOURS = 8;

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
