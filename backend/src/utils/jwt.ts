import jwt from "jsonwebtoken";
import { ADMIN_ROLE, TOKEN_EXPIRY } from "../constants/auth";
import { env } from "../config/env";

export const signUserToken = (userId: string): string =>
  jwt.sign({ userId }, env.jwtSecret, { expiresIn: TOKEN_EXPIRY });

export const signAdminToken = (adminId: string): string =>
  jwt.sign({ adminId, role: ADMIN_ROLE }, env.jwtSecret, {
    expiresIn: TOKEN_EXPIRY,
  });

/** Verifies signature and expiry; throws on any failure. */
export function verifyToken(token: string): jwt.JwtPayload {
  const decoded = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });

  if (typeof decoded === "string") throw new Error("Invalid token payload");
  return decoded;
}
