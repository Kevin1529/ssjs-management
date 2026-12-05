import { COOKIE_NAMES } from "../constants/auth";
import Admin from "../models/Admin";
import User from "../models/User";
import { AppError } from "../utils/AppError";
import { signAdminToken, signUserToken, remainingLifetimeSeconds, type IssuedToken } from "../utils/jwt";

export type SessionRole = "user" | "admin";

export const SESSION_COOKIE: Record<SessionRole, typeof COOKIE_NAMES.user | typeof COOKIE_NAMES.admin> = {
  user: COOKIE_NAMES.user,
  admin: COOKIE_NAMES.admin,
};

/**
 * What the browser needs to run its countdown. A duration (not a clock time) is sent so a
 * wrong clock on the visitor's device cannot make the session look longer or shorter.
 */
export interface SessionGrant {
  /** Seconds until the session stops working, counted from this response. */
  expiresInSeconds: number;
  /** Whether "stay signed in" can still add time (false once the 8-hour limit is near). */
  canExtend: boolean;
}

export function sessionGrant(expiresAt: number, authAt: number, maxAgeSeconds: number): SessionGrant {
  const now = Math.floor(Date.now() / 1000);
  return {
    expiresInSeconds: Math.max(0, expiresAt - now),
    canExtend: expiresAt < authAt + maxAgeSeconds,
  };
}

/**
 * Issues a fresh token for an already-signed-in account. The original login time is kept,
 * so repeated extensions cannot keep a session alive past the absolute limit.
 */
export async function extendSession(role: SessionRole, accountId: string, authAt: number): Promise<IssuedToken> {
  if (remainingLifetimeSeconds(authAt) <= 0) {
    throw AppError.unauthorized("Session limit reached. Please login again.");
  }

  // The account must still exist (e.g. an admin removed meanwhile cannot keep extending).
  const exists =
    role === "admin" ? await Admin.exists({ _id: accountId }) : await User.exists({ _id: accountId });
  if (!exists) throw AppError.unauthorized("Account not found. Please login again.");

  return role === "admin" ? signAdminToken(accountId, authAt) : signUserToken(accountId, authAt);
}
