import { FIELD_LIMITS, USER_STATUSES } from "../constants/user";
import type { StatusFilter } from "../types/admin";
import { AppError } from "../utils/AppError";

export function parseRejectionReason(value: unknown): string {
  const reason = typeof value === "string" ? value.trim() : "";

  if (!reason || reason.length > FIELD_LIMITS.rejectionReason) {
    throw AppError.badRequest("Rejection reason is required");
  }
  return reason;
}

export function parseStatusFilter(value: unknown): StatusFilter {
  const status = typeof value === "string" ? value : "ALL";

  if (status !== "ALL" && !(USER_STATUSES as readonly string[]).includes(status)) {
    throw AppError.badRequest("Invalid user status");
  }
  return status as StatusFilter;
}

export function parseSearchTerm(value: unknown): string {
  return typeof value === "string" ? value.trim().slice(0, FIELD_LIMITS.search) : "";
}
