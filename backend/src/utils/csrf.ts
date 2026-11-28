import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import type { Response } from "express";
import { env } from "../config/env";
import { COOKIE_NAMES } from "../constants/auth";
import { csrfCookieOptions } from "./cookies";

const HEX_64 = /^[a-f0-9]{64}$/i;

const sign = (nonce: string) =>
  createHmac("sha256", env.csrfSecret).update(nonce);

export function createCsrfToken(): string {
  const nonce = randomBytes(32).toString("hex");
  return `${nonce}.${sign(nonce).digest("hex")}`;
}

export function verifyCsrfToken(token: string): boolean {
  const [nonce, signature, extra] = token.split(".");

  if (!nonce || !signature || extra || !HEX_64.test(nonce) || !HEX_64.test(signature)) {
    return false;
  }

  const expected = sign(nonce).digest();
  const supplied = Buffer.from(signature, "hex");

  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export function setCsrfCookie(res: Response, token: string): void {
  res.cookie(COOKIE_NAMES.csrf, token, csrfCookieOptions);
}
