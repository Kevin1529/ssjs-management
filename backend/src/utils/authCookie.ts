import type { Response } from "express";
import type { AuthCookieName } from "../constants/auth";
import { authClearCookieOptions, authCookieOptionsFor } from "./cookies";
import type { IssuedToken } from "./jwt";

export const setAuthCookie = (res: Response, cookieName: AuthCookieName, issued: IssuedToken) => {
  const lifetimeSeconds = Math.max(issued.expiresAt - Math.floor(Date.now() / 1000), 1);
  res.cookie(cookieName, issued.token, authCookieOptionsFor(lifetimeSeconds));
};

export const clearAuthCookie = (res: Response, cookieName: AuthCookieName) => {
  res.clearCookie(cookieName, authClearCookieOptions);
};
