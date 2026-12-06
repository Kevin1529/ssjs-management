import { DEFAULT_COUNTRY } from "@/constants/profile";
import {
  compact,
  validateDateOfBirth,
  validateEmail,
  validateFullName,
  validateOldMembershipNumber,
  validatePincode,
  validateTextRequired,
  type FieldErrors,
} from "@/lib/validators";
import type { ProfilePayload, User } from "@/types/user";

export const EMPTY_PROFILE_FORM: ProfilePayload = {
  fullName: "",
  email: "",
  dateOfBirth: "",
  gender: "",
  address: {
    addressLine: "",
    city: "",
    state: "",
    country: DEFAULT_COUNTRY,
    pincode: "",
  },
  profilePhoto: "",
  documents: [],
  oldMembershipNumber: "",
};

/** Maps an API user onto the editable form shape. */
export function profileToForm(user?: User | null): ProfilePayload {
  if (!user) return EMPTY_PROFILE_FORM;

  return {
    fullName: user.fullName || "",
    email: user.email || "",
    dateOfBirth: user.dateOfBirth ? user.dateOfBirth.slice(0, 10) : "",
    // Older records may hold a value that is no longer offered; ask again.
    gender: user.gender === "MALE" || user.gender === "FEMALE" ? user.gender : "",
    address: {
      addressLine: user.address?.addressLine || "",
      city: user.address?.city || "",
      state: user.address?.state || "",
      country: user.address?.country || DEFAULT_COUNTRY,
      pincode: user.address?.pincode || "",
    },
    profilePhoto: user.profilePhoto || "",
    documents: user.documents || [],
    oldMembershipNumber: user.oldMembershipNumber || "",
  };
}

/** Trims text fields before sending to the API. */
export function normalizeProfile(form: ProfilePayload): ProfilePayload {
  return {
    ...form,
    fullName: form.fullName.trim(),
    email: form.email.trim(),
    oldMembershipNumber: form.oldMembershipNumber.trim(),
  };
}

export type ProfileFieldKey =
  | "fullName"
  | "email"
  | "dateOfBirth"
  | "gender"
  | "oldMembershipNumber"
  | "addressLine"
  | "city"
  | "state"
  | "country"
  | "pincode";

function validateCommonFields(form: ProfilePayload) {
  const { addressLine, city, state, country, pincode } = form.address;

  return {
    fullName: validateFullName(form.fullName),
    email: validateEmail(form.email),
    dateOfBirth: validateDateOfBirth(form.dateOfBirth),
    gender: form.gender ? undefined : "Please select a gender.",
    addressLine: validateTextRequired(addressLine, "Address", 300),
    city: validateTextRequired(city, "City", 100),
    state: validateTextRequired(state, "State", 100),
    country: validateTextRequired(country, "Country", 100),
    pincode: validatePincode(pincode),
  };
}

/** Creating a profile (member or admin): the old membership number is mandatory. */
export function validateProfileFields(form: ProfilePayload): FieldErrors<ProfileFieldKey> {
  return compact<ProfileFieldKey>({
    ...validateCommonFields(form),
    oldMembershipNumber: validateOldMembershipNumber(form.oldMembershipNumber),
  });
}

/**
 * Editing an approved profile: the old membership number is read-only, so it
 * is never validated (older accounts may not have one on record).
 */
export function validateProfileFieldsOnEdit(form: ProfilePayload): FieldErrors<ProfileFieldKey> {
  return compact<ProfileFieldKey>({ ...validateCommonFields(form), oldMembershipNumber: undefined });
}
