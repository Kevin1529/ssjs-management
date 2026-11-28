import User from "../models/User";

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
