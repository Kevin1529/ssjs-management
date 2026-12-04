import type { NextFunction, Request, Response } from "express";
import { ADMIN_ROLE, COOKIE_NAMES } from "../constants/auth";
import type { AdminRequest } from "../types/requests";
import { AppError } from "../utils/AppError";
import { getAuthAt, verifyToken } from "../utils/jwt";

export type { AdminRequest };

/** Requires a valid admin session cookie and sets `req.adminId`. */
export const adminAuth = (req: Request, _res: Response, next: NextFunction) => {
  const token: unknown = req.cookies?.[COOKIE_NAMES.admin];

  if (typeof token !== "string" || !token) {
    return next(AppError.unauthorized("Admin token required"));
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    return next(AppError.unauthorized("Invalid or expired admin session"));
  }

  if (payload.role !== ADMIN_ROLE || typeof payload.adminId !== "string") {
    return next(AppError.forbidden("Admin access denied"));
  }

  (req as AdminRequest).adminId = payload.adminId;
  (req as AdminRequest).sessionExpiresAt = payload.exp;
  (req as AdminRequest).sessionAuthAt = getAuthAt(payload);
  next();
};
