import User from "../models/User";
import { AppError } from "../utils/AppError";
import type { IUser } from "../models/User";
import type { ProfileInput } from "../validators/profile.validator";
import type { CreateMemberInput } from "../validators/admin.validator";
import { generateMembershipId } from "./membership.service";

const MOBILE_TAKEN_MESSAGE = "A member with this mobile number already exists";
const EMAIL_TAKEN_MESSAGE = "This email address is already used by another member";

const isDuplicateKeyError = (error: unknown): boolean =>
  typeof error === "object" && error !== null && (error as { code?: unknown }).code === 11000;

/**
 * Creates a member that an admin has verified themselves, so it skips the
 * approval queue: the member is APPROVED and gets a membership ID straight away.
 */
export async function createApprovedMember(input: CreateMemberInput) {
  const [mobileTaken, emailTaken] = await Promise.all([
    User.exists({ mobileNumber: input.mobileNumber }),
    User.exists({ email: input.email }),
  ]);
  if (mobileTaken) throw AppError.conflict(MOBILE_TAKEN_MESSAGE);
  if (emailTaken) throw AppError.conflict(EMAIL_TAKEN_MESSAGE);

  // Allocated after the checks above so a rejected request does not burn a number.
  const uniqueUserId = await generateMembershipId();

  try {
    return await User.create({
      ...input,
      status: "APPROVED",
      uniqueUserId,
      approvedAt: new Date(),
      profileUpdatedAt: new Date(),
    });
  } catch (error) {
    // Two admins adding the same mobile number at once: the unique index decides.
    if (isDuplicateKeyError(error)) throw AppError.conflict(MOBILE_TAKEN_MESSAGE);
    throw error;
  }
}

/**
 * Changes the number a member signs in with. Login looks users up by mobile
 * number, so the member can use the new number straight away and the old one
 * stops matching them.
 */
export async function changeMemberMobileNumber(userId: string, mobileNumber: string) {
  const user = await User.findById(userId);
  if (!user) throw AppError.notFound("User not found");

  if (user.mobileNumber === mobileNumber) return { user, changed: false };

  const taken = await User.exists({ mobileNumber, _id: { $ne: userId } });
  if (taken) throw AppError.conflict(MOBILE_TAKEN_MESSAGE);

  user.mobileNumber = mobileNumber;
  try {
    await user.save();
  } catch (error) {
    // Another request claimed the number between the check and the save.
    if (isDuplicateKeyError(error)) throw AppError.conflict(MOBILE_TAKEN_MESSAGE);
    throw error;
  }
  return { user, changed: true };
}

/** Finds the user for a mobile number, creating a blank profile on first login. */
export function findOrCreateUserByMobile(mobileNumber: string) {
  // A single atomic upsert: two simultaneous first logins cannot create duplicates.
  return User.findOneAndUpdate(
    { mobileNumber },
    { $setOnInsert: { status: "PROFILE_PENDING" } },
    { upsert: true, new: true },
  );
}

export async function isEmailTakenByAnotherUser(email: string, userId: string): Promise<boolean> {
  const existing = await User.findOne({ email, _id: { $ne: userId } }).select("_id").lean();
  return existing !== null;
}

const sameList = (a: readonly string[] = [], b: readonly string[] = []) =>
  a.length === b.length && a.every((item, index) => item === b[index]);

/**
 * True when `input` would change any editable profile detail. Used so
 * "Last updated" only moves when the member actually changed something,
 * not when they press Save without edits.
 */
export function hasProfileChanges(user: IUser, input: ProfileInput): boolean {
  const address = user.address;

  return (
    (user.fullName ?? "") !== input.fullName ||
    (user.email ?? "") !== input.email ||
    user.dateOfBirth?.getTime() !== input.dateOfBirth.getTime() ||
    user.gender !== input.gender ||
    (user.profilePhoto ?? "") !== input.profilePhoto ||
    !sameList(user.documents, input.documents) ||
    (address?.addressLine ?? "") !== input.address.addressLine ||
    (address?.city ?? "") !== input.address.city ||
    (address?.state ?? "") !== input.address.state ||
    (address?.country ?? "") !== input.address.country ||
    (address?.pincode ?? "") !== input.address.pincode
  );
}
