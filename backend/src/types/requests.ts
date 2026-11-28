import type { Request } from "express";

export interface AuthRequest extends Request {
  userId?: string;
}

export interface AdminRequest extends Request {
  adminId?: string;
}
