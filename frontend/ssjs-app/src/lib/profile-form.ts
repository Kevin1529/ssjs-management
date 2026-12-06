import { DEFAULT_COUNTRY } from "@/constants/profile";
import {
  compact,
  validateDateOfBirth,
  validateEmail,
  validateFullName,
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
  };
}

/** Trims text fields before sending to the API. */
export function normalizeProfile(form: ProfilePayload): ProfilePayload {
  return { ...form, fullName: form.fullName.trim(), email: form.email.trim() };
}

export type ProfileFieldKey =
  | "fullName"
  | "email"
  | "dateOfBirth"
  | "gender"
  | "addressLine"
  | "city"
  | "state"
  | "country"
  | "pincode";

/** One message per invalid field; an empty object means the form is valid. */
export function validateProfileFields(form: ProfilePayload): FieldErrors<ProfileFieldKey> {
  const { addressLine, city, state, country, pincode } = form.address;

  return compact<ProfileFieldKey>({
    fullName: validateFullName(form.fullName),
    email: validateEmail(form.email),
    dateOfBirth: validateDateOfBirth(form.dateOfBirth),
    gender: form.gender ? undefined : "Please select a gender.",
    addressLine: validateTextRequired(addressLine, "Address", 300),
    city: validateTextRequired(city, "City", 100),
    state: validateTextRequired(state, "State", 100),
    country: validateTextRequired(country, "Country", 100),
    pincode: validatePincode(pincode),
  });
}
