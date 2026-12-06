import { FIELD_LIMITS, GENDERS, type Gender } from "../constants/user";
import { AppError } from "../utils/AppError";
import { isHttpUrl, isRecord, isValidEmail, parseDateOfBirth } from "./common";

export interface ProfileInput {
  fullName: string;
  email: string;
  dateOfBirth: Date;
  gender: Gender;
  address: {
    addressLine: string;
    city: string;
    state: string;
    country: string;
    pincode: string;
  };
  profilePhoto: string;
  documents: string[];
  /**
   * Number from the previous membership system. Required when a profile is
   * created and never accepted afterwards (undefined in "update" mode).
   */
  oldMembershipNumber?: string;
}

/**
 * "create" submits a new profile (documents optional).
 * "update" edits an approved profile (documents required, so a missing
 * field can never silently wipe the member's files).
 */
export type ProfileMode = "create" | "update";

const INVALID_FIELDS_MESSAGE: Record<ProfileMode, string> = {
  create: "Please complete all required profile fields",
  update: "Please provide all required profile fields in a valid format",
};

/** A trimmed, non-empty string within `maxLength`, otherwise null. */
function readText(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;

  const text = value.trim();
  return text && text.length <= maxLength ? text : null;
}

function readDocuments(value: unknown, mode: ProfileMode): string[] | null {
  if (value === undefined && mode === "create") return [];

  return Array.isArray(value) &&
    value.length <= FIELD_LIMITS.maxDocuments &&
    value.every((item) => isHttpUrl(item, FIELD_LIMITS.url))
    ? (value as string[])
    : null;
}

function readProfilePhoto(value: unknown): string | null {
  if (value === undefined || value === null || value === "") return "";
  return isHttpUrl(value, FIELD_LIMITS.url) ? value : null;
}

const OLD_MEMBERSHIP_PATTERN = /^[A-Za-z0-9][A-Za-z0-9/\-\s]*$/;

function readOldMembershipNumber(value: unknown): string | null {
  const text = readText(value, FIELD_LIMITS.oldMembershipNumber);
  return text && OLD_MEMBERSHIP_PATTERN.test(text) ? text : null;
}

/** Validates and normalises a profile request body, or throws a 400 AppError. */
export function parseProfileInput(body: unknown, mode: ProfileMode): ProfileInput {
  const data = isRecord(body) ? body : {};
  const addressData = isRecord(data.address) ? data.address : {};
  const invalid = () => AppError.badRequest(INVALID_FIELDS_MESSAGE[mode]);

  const fullName = readText(data.fullName, FIELD_LIMITS.fullName);
  const email = readText(data.email, FIELD_LIMITS.email);
  const address = {
    addressLine: readText(addressData.addressLine, FIELD_LIMITS.addressLine),
    city: readText(addressData.city, FIELD_LIMITS.city),
    state: readText(addressData.state, FIELD_LIMITS.state),
    country: readText(addressData.country, FIELD_LIMITS.country),
    pincode: readText(addressData.pincode, FIELD_LIMITS.pincode),
  };
  const documents = readDocuments(data.documents, mode);
  const profilePhoto = readProfilePhoto(data.profilePhoto);
  const oldMembershipNumber =
    mode === "create" ? readOldMembershipNumber(data.oldMembershipNumber) : undefined;

  if (
    !fullName ||
    !email ||
    !data.dateOfBirth ||
    (mode === "create" && !data.gender) ||
    Object.values(address).some((part) => part === null) ||
    documents === null ||
    profilePhoto === null
  ) {
    throw invalid();
  }

  if (mode === "create" && oldMembershipNumber === null) {
    throw AppError.badRequest("Please enter a valid old membership number");
  }

  if (!isValidEmail(email)) throw AppError.badRequest("Invalid email address");

  const dateOfBirth = parseDateOfBirth(data.dateOfBirth);
  if (!dateOfBirth) throw AppError.badRequest("Please provide a valid date of birth");

  if (!(GENDERS as readonly unknown[]).includes(data.gender)) {
    throw AppError.badRequest("Invalid gender");
  }

  return {
    fullName,
    email: email.toLowerCase(),
    dateOfBirth,
    gender: data.gender as Gender,
    address: address as ProfileInput["address"],
    profilePhoto,
    documents,
    ...(oldMembershipNumber ? { oldMembershipNumber } : {}),
  };
}
