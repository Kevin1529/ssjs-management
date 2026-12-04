import type { Response } from "express";
import { env } from "../config/env";
import type { AdminRequest, AuthRequest } from "../types/requests";
import { asyncHandler } from "../utils/asyncHandler";
import { setAuthCookie } from "../utils/authCookie";
import { AppError } from "../utils/AppError";
import {
  extendSession,
  sessionGrant,
  SESSION_COOKIE,
  type SessionRole,
} from "../services/session.service";

type SessionRequest = AuthRequest & AdminRequest;

/**
 * "Stay signed in": issues a fresh token and cookie. Runs after authMiddleware / adminAuth,
 * which set the account id and the original login time. The remaining time is returned here
 * and in the login response, so there is no separate "how long is left" request.
 */
export function createRefreshHandler(role: SessionRole) {
  return asyncHandler<SessionRequest>(async (req, res: Response) => {
    const accountId = role === "admin" ? req.adminId : req.userId;
    if (!accountId || !req.sessionAuthAt) throw AppError.unauthorized("Session required");

    const issued = await extendSession(role, accountId, req.sessionAuthAt);
    setAuthCookie(res, SESSION_COOKIE[role], issued);

    res.status(200).json({
      success: true,
      message: "Session extended",
      session: sessionGrant(issued.expiresAt, issued.authAt, env.session.maxAgeSeconds),
    });
  }, "Unable to extend session");
}

export const refreshUserSession = createRefreshHandler("user");
export const refreshAdminSession = createRefreshHandler("admin");
