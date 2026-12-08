import { FIELD_LIMITS, USER_STATUSES } from "../constants/user";
import type { StatusFilter } from "../types/admin";
import { AppError } from "../utils/AppError";
import { isRecord, isValidMobileNumber } from "./common";
import { parseProfileInput, type ProfileInput } from "./profile.validator";

export interface CreateMemberInput extends ProfileInput {
  mobileNumber: string;
}

/**
 * Validates the body an admin submits to add a member: the same profile
 * fields a member would submit, plus the mobile number they sign in with.
 */
export function parseCreateMemberInput(body: unknown): CreateMemberInput {
  const data = isRecord(body) ? body : {};

  return { ...parseProfileInput(data, "create"), mobileNumber: parseMobileNumber(data.mobileNumber) };
}

/** Validates the new sign-in number an admin submits for an existing member. */
export function parseMobileNumberUpdate(body: unknown): string {
  return parseMobileNumber(isRecord(body) ? body.mobileNumber : undefined);
}

function parseMobileNumber(value: unknown): string {
  // Tolerate "+91 98765-43210"; the stored format has no spaces or dashes.
  const mobileNumber = typeof value === "string" ? value.replace(/[\s-]/g, "") : "";

  if (!isValidMobileNumber(mobileNumber)) {
    throw AppError.badRequest("Enter a valid mobile number with country code");
  }
  return mobileNumber;
}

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
