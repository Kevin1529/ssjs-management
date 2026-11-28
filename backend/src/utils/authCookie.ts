import type { Response } from "express";
import type { AuthCookieName } from "../constants/auth";
import { authClearCookieOptions, authCookieOptions } from "./cookies";

export const setAuthCookie = (res: Response, cookieName: AuthCookieName, token: string) => {
  res.cookie(cookieName, token, authCookieOptions);
};

export const clearAuthCookie = (res: Response, cookieName: AuthCookieName) => {
  res.clearCookie(cookieName, authClearCookieOptions);
};
