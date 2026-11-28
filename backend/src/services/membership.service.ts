import { MEMBERSHIP_COUNTER_NAME, MEMBERSHIP_ID_PREFIX } from "../constants/user";
import Counter from "../models/Counter";

/**
 * Atomically allocates the next membership number, e.g. "SSJS-000042".
 * A number is skipped if the approval that requested it later fails.
 */
export async function generateMembershipId(): Promise<string> {
  const counter = await Counter.findOneAndUpdate(
    { name: MEMBERSHIP_COUNTER_NAME },
    { $inc: { sequence: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );

  if (!counter) throw new Error("Unable to allocate a membership number");

  return `${MEMBERSHIP_ID_PREFIX}-${String(counter.sequence).padStart(6, "0")}`;
}
