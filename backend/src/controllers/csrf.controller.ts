import type { Request, Response } from "express";
import { COOKIE_NAMES } from "../constants/auth";
import { asyncHandler } from "../utils/asyncHandler";
import { createCsrfToken, setCsrfCookie, verifyCsrfToken } from "../utils/csrf";

export const getCsrfToken = asyncHandler(async (req: Request, res: Response) => {
  const cookieToken: unknown = req.cookies?.[COOKIE_NAMES.csrf];
  const csrfToken =
    typeof cookieToken === "string" && verifyCsrfToken(cookieToken)
      ? cookieToken
      : createCsrfToken();

  res.setHeader("Cache-Control", "no-store");
  setCsrfCookie(res, csrfToken);

  res.status(200).json({ success: true, csrfToken });
}, "Unable to initialize request security.");
