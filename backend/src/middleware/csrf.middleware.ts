import type { NextFunction, Request, Response } from "express";
import { COOKIE_NAMES } from "../constants/auth";
import { AppError } from "../utils/AppError";
import { verifyCsrfToken } from "../utils/csrf";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/** Double-submit CSRF check for every state-changing request. */
const csrfMiddleware = (req: Request, _res: Response, next: NextFunction) => {
  if (SAFE_METHODS.has(req.method.toUpperCase())) return next();

  const cookieToken: unknown = req.cookies?.[COOKIE_NAMES.csrf];
  const headerToken = req.get("x-csrf-token");

  if (
    typeof cookieToken !== "string" ||
    typeof headerToken !== "string" ||
    cookieToken !== headerToken ||
    !verifyCsrfToken(cookieToken)
  ) {
    return next(
      AppError.forbidden("CSRF validation failed. Refresh the page and try again.", {
        code: "CSRF_VALIDATION_FAILED",
      }),
    );
  }

  next();
};

export default csrfMiddleware;
