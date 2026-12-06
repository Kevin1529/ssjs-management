import mongoose, { Schema, Document } from "mongoose";
import { GENDERS, USER_STATUSES, type Gender, type UserStatus } from "../constants/user";

export interface IUser extends Document {
  mobileNumber: string;
  email: string;
  fullName: string;
  dateOfBirth?: Date;
  gender?: Gender;
  address?: {
    addressLine: string;
    city: string;
    state: string;
    country: string;
    pincode: string;
  };
  profilePhoto?: string;
  documents?: string[];
  status: UserStatus;
  uniqueUserId?: string;
  rejectionReason?: string;
  approvedAt?: Date;
  /** Membership number from the previous system. Set once, never edited. */
  oldMembershipNumber?: string;
  /** When the member's profile details last changed (not status/login changes). */
  profileUpdatedAt?: Date;
}

const UserSchema = new Schema<IUser>(
  {
    mobileNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },

    email: {
      type: String,
      lowercase: true,
      trim: true
    },

    fullName: {
      type: String,
      trim: true
    },

    dateOfBirth: Date,

    gender: {
      type: String,
      enum: GENDERS
    },

    address: {
      addressLine: String,
      city: String,
      state: String,
      country: String,
      pincode: String
    },

    profilePhoto: String,

    documents: {
      type: [String],
      default: []
    },

    status: {
      type: String,
      enum: USER_STATUSES,
      default: "PROFILE_PENDING"
    },

    uniqueUserId: {
      type: String,
      unique: true,
      sparse: true
    },

    rejectionReason: String,

    approvedAt: Date,

    oldMembershipNumber: {
      type: String,
      trim: true
    },

    profileUpdatedAt: Date
  },
  {
    timestamps: true
  }
);

// Admin lists: filter by status and sort newest first.
UserSchema.index({ status: 1, createdAt: -1 });
UserSchema.index({ createdAt: -1 });
// Used by the "is this email already taken?" check when editing a profile.
UserSchema.index({ email: 1 }, { sparse: true });

export default mongoose.model<IUser>("User", UserSchema);
