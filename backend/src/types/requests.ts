import type { Request } from "express";

/** Token timing set by the auth middlewares (Unix seconds). */
export interface SessionTiming {
  sessionExpiresAt?: number;
  sessionAuthAt?: number;
}

export interface AuthRequest extends Request, SessionTiming {
  userId?: string;
}

export interface AdminRequest extends Request, SessionTiming {
  adminId?: string;
}
