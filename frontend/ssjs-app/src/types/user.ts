export type UserStatus =
  | "PROFILE_PENDING"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "REJECTED";

export type Gender = "MALE" | "FEMALE" | "OTHER";

export type UploadType = "photo" | "document";

export interface UserAddress {
  addressLine: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
}

export interface User {
  _id: string;
  mobileNumber: string;
  fullName?: string;
  email?: string;
  dateOfBirth?: string;
  gender?: Gender;
  address?: UserAddress;
  profilePhoto?: string;
  documents?: string[];
  status: UserStatus;
  uniqueUserId?: string;
  rejectionReason?: string;
  approvedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  /** Membership number from the previous system; set once, never edited. */
  oldMembershipNumber?: string;
  /** When profile details last changed (unlike updatedAt, ignores status/login changes). */
  profileUpdatedAt?: string;
}

export interface ProfilePayload {
  fullName: string;
  email: string;
  dateOfBirth: string;
  /** Empty until the user picks one; the form will not submit without it. */
  gender: Gender | "";
  address: UserAddress;
  profilePhoto: string;
  documents: string[];
  /** Required when creating a profile; read-only afterwards. */
  oldMembershipNumber: string;
}
