import type { NextFunction, Request, RequestHandler, Response } from "express";
import { FIFTEEN_MINUTES_MS, ONE_HOUR_MS } from "../constants/auth";
import { AppError } from "../utils/AppError";

interface RateLimitOptions {
  windowMs: number;
  max: number;
  message: string;
  keyGenerator?: (req: Request) => string;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const CLEANUP_THRESHOLD = 5000;

// In-memory limiter. For multiple production instances, use a shared store such as Redis.
export function createRateLimiter(options: RateLimitOptions): RequestHandler {
  const entries = new Map<string, RateLimitEntry>();

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const key = options.keyGenerator?.(req) || req.ip || "unknown";
    let entry = entries.get(key);

    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + options.windowMs };
      entries.set(key, entry);
    }

    entry.count += 1;

    // Opportunistic cleanup avoids a background timer.
    if (entries.size > CLEANUP_THRESHOLD) {
      for (const [entryKey, value] of entries) {
        if (value.resetAt <= now) entries.delete(entryKey);
      }
    }

    res.setHeader("RateLimit-Limit", options.max);
    res.setHeader("RateLimit-Remaining", Math.max(0, options.max - entry.count));
    res.setHeader("RateLimit-Reset", Math.ceil(entry.resetAt / 1000));

    if (entry.count > options.max) {
      res.setHeader("Retry-After", Math.max(1, Math.ceil((entry.resetAt - now) / 1000)));
      return next(AppError.tooManyRequests(options.message));
    }

    next();
  };
}

/** Rate-limit key for per-phone-number limiters; bad input shares one bucket. */
const mobileNumberKey = (req: Request): string =>
  typeof req.body?.mobileNumber === "string" ? req.body.mobileNumber : "invalid";

export const otpIpRateLimit = createRateLimiter({
  windowMs: FIFTEEN_MINUTES_MS,
  max: 10,
  message: "Too many OTP requests from this network. Please try again later.",
});

export const otpMobileRateLimit = createRateLimiter({
  windowMs: FIFTEEN_MINUTES_MS,
  max: 3,
  message: "Too many OTP requests for this mobile number. Please try again later.",
  keyGenerator: mobileNumberKey,
});

export const otpVerifyIpRateLimit = createRateLimiter({
  windowMs: FIFTEEN_MINUTES_MS,
  max: 20,
  message: "Too many verification attempts from this network. Please try again later.",
});

export const otpVerifyMobileRateLimit = createRateLimiter({
  windowMs: FIFTEEN_MINUTES_MS,
  max: 5,
  message: "Too many verification attempts for this mobile number. Request a new OTP later.",
  keyGenerator: mobileNumberKey,
});

export const adminLoginRateLimit = createRateLimiter({
  windowMs: FIFTEEN_MINUTES_MS,
  max: 5,
  message: "Too many admin login attempts. Please try again later.",
});

export const uploadRateLimit = createRateLimiter({
  windowMs: ONE_HOUR_MS,
  max: 30,
  message: "Too many uploads. Please try again later.",
});

export const donationUploadRateLimit = createRateLimiter({
  windowMs: ONE_HOUR_MS,
  max: 20,
  message: "Too many receipt uploads. Please try again later.",
});

export const donationSubmitRateLimit = createRateLimiter({
  windowMs: ONE_HOUR_MS,
  max: 10,
  message: "Too many donation submissions. Please try again later.",
});

/** Extending a session happens at most a few times an hour per person; this stops scripted abuse. */
export const sessionRefreshRateLimit = createRateLimiter({
  windowMs: FIFTEEN_MINUTES_MS,
  max: 60,
  message: "Too many session requests. Please try again later.",
});
