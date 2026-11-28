import type { CookieOptions } from "express";
import { env } from "../config/env";
import { ONE_DAY_MS } from "../constants/auth";

/** Options shared by the auth and CSRF cookies. */
const baseCookieOptions = {
  secure: env.isProduction,
  sameSite: "lax",
  path: "/",
} as const satisfies CookieOptions;

export const authCookieOptions: CookieOptions = {
  ...baseCookieOptions,
  httpOnly: true,
  maxAge: ONE_DAY_MS,
};

// The frontend must read this cookie to echo it in the X-CSRF-Token header.
export const csrfCookieOptions: CookieOptions = {
  ...baseCookieOptions,
  httpOnly: false,
  maxAge: ONE_DAY_MS,
};

/** Options for clearing a cookie. `maxAge` must be omitted or Express won't expire it. */
export const authClearCookieOptions: CookieOptions = {
  ...baseCookieOptions,
  httpOnly: true,
};
