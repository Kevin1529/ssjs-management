import jwt from "jsonwebtoken";
import { ADMIN_ROLE } from "../constants/auth";
import { env } from "../config/env";

export interface IssuedToken {
  token: string;
  /** Unix seconds when the token stops working. */
  expiresAt: number;
  /** Unix seconds of the original login; carried over when a session is extended. */
  authAt: number;
}

const nowSeconds = () => Math.floor(Date.now() / 1000);

/**
 * Seconds a token issued now should live: the normal session length, cut short so
 * it never outlasts the absolute limit measured from the original login.
 */
export function remainingLifetimeSeconds(authAt: number, now = nowSeconds()): number {
  return Math.min(env.session.ttlSeconds, authAt + env.session.maxAgeSeconds - now);
}

function sign(claims: Record<string, unknown>, authAt: number): IssuedToken {
  const now = nowSeconds();
  const lifetime = remainingLifetimeSeconds(authAt, now);
  if (lifetime <= 0) throw new Error("Session lifetime exhausted");

  const token = jwt.sign({ ...claims, authAt }, env.jwtSecret, { expiresIn: lifetime });
  return { token, expiresAt: now + lifetime, authAt };
}

export const signUserToken = (userId: string, authAt = nowSeconds()): IssuedToken =>
  sign({ userId }, authAt);

export const signAdminToken = (adminId: string, authAt = nowSeconds()): IssuedToken =>
  sign({ adminId, role: ADMIN_ROLE }, authAt);

/** Verifies signature and expiry; throws on any failure. */
export function verifyToken(token: string): jwt.JwtPayload {
  const decoded = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });

  if (typeof decoded === "string") throw new Error("Invalid token payload");
  return decoded;
}

/** Original login time of a verified token. Older tokens without the claim fall back to `iat`. */
export function getAuthAt(payload: jwt.JwtPayload): number {
  if (typeof payload.authAt === "number") return payload.authAt;
  return typeof payload.iat === "number" ? payload.iat : nowSeconds();
}
