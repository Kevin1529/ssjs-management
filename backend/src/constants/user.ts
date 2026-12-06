export const USER_STATUSES = [
  "PROFILE_PENDING",
  "PENDING_APPROVAL",
  "APPROVED",
  "REJECTED",
] as const;

export type UserStatus = (typeof USER_STATUSES)[number];

export const GENDERS = ["MALE", "FEMALE", "OTHER"] as const;
export type Gender = (typeof GENDERS)[number];

/** Prefix of generated membership numbers, e.g. SSJS-000042. */
export const MEMBERSHIP_ID_PREFIX = "SSJS";
export const MEMBERSHIP_COUNTER_NAME = "membership";

export const FIELD_LIMITS = {
  fullName: 100,
  email: 254,
  addressLine: 300,
  city: 100,
  state: 100,
  country: 100,
  pincode: 20,
  oldMembershipNumber: 30,
  url: 2048,
  maxDocuments: 20,
  rejectionReason: 1000,
  search: 100,
} as const;
