import type { NextFunction, Request, Response } from "express";
import { COOKIE_NAMES } from "../constants/auth";
import type { AuthRequest } from "../types/requests";
import { AppError } from "../utils/AppError";
import { verifyToken } from "../utils/jwt";

/** Requires a valid user session cookie and sets `req.userId`. */
const authMiddleware = (req: Request, _res: Response, next: NextFunction) => {
  const token: unknown = req.cookies?.[COOKIE_NAMES.user];

  if (typeof token !== "string" || !token) {
    return next(AppError.unauthorized("Authentication token is required"));
  }

  let userId: unknown;
  try {
    userId = verifyToken(token).userId;
  } catch {
    return next(AppError.unauthorized("Invalid or expired session. Please login again."));
  }

  if (typeof userId !== "string") {
    return next(AppError.unauthorized("Invalid authentication token"));
  }

  (req as AuthRequest).userId = userId;
  next();
};

export default authMiddleware;
