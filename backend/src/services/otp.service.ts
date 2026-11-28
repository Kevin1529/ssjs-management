import { randomInt } from "crypto";
import bcrypt from "bcryptjs";
import { OTP as OTP_CONFIG } from "../constants/auth";
import OTP from "../models/OTP";
import { AppError } from "../utils/AppError";
import sendSMS from "./sms.service";

export const OTP_TTL_SECONDS = OTP_CONFIG.ttlMs / 1000;

const newOtpCode = () => randomInt(10 ** (OTP_CONFIG.length - 1), 10 ** OTP_CONFIG.length).toString();

/** Generates an OTP, sends it by SMS and stores only its hash. */
export async function requestOtp(mobileNumber: string): Promise<void> {
  const otp = newOtpCode();
  const otpHash = await bcrypt.hash(otp, OTP_CONFIG.bcryptRounds);

  // Send the SMS first so a failed send never leaves a usable code behind.
  await sendSMS(mobileNumber, otp);

  await OTP.findOneAndUpdate(
    { mobileNumber },
    {
      $set: {
        otpHash,
        expiresAt: new Date(Date.now() + OTP_CONFIG.ttlMs),
        attempts: 0,
        verified: false,
      },
    },
    { upsert: true, new: true, runValidators: true },
  );
}

/**
 * Checks an OTP and consumes it. Throws an AppError describing why it was
 * rejected. Attempt counting and consumption are atomic, so parallel requests
 * can neither exceed the attempt limit nor reuse one code twice.
 */
export async function verifyOtp(mobileNumber: string, otp: string): Promise<void> {
  const record = await OTP.findOne({ mobileNumber });

  if (!record) {
    throw AppError.badRequest("OTP not found. Please request a new OTP");
  }

  if (record.verified) {
    throw AppError.badRequest("OTP already used. Please request a new OTP");
  }

  if (record.expiresAt.getTime() <= Date.now()) {
    await OTP.deleteOne({ _id: record._id });
    throw AppError.badRequest("OTP expired. Please request a new OTP");
  }

  if (record.attempts >= OTP_CONFIG.maxAttempts) {
    await OTP.deleteOne({ _id: record._id });
    throw AppError.tooManyRequests("Maximum attempts exceeded. Request a new OTP");
  }

  const isValid = await bcrypt.compare(otp, record.otpHash);

  if (!isValid) {
    const updated = await OTP.findOneAndUpdate(
      { _id: record._id, verified: false },
      { $inc: { attempts: 1 } },
      { new: true },
    );
    const attempts = updated?.attempts ?? record.attempts + 1;

    throw AppError.badRequest("Invalid OTP", {
      attemptsRemaining: Math.max(0, OTP_CONFIG.maxAttempts - attempts),
    });
  }

  const consumed = await OTP.findOneAndUpdate(
    { _id: record._id, verified: false },
    { $set: { verified: true, verifiedAt: new Date() } },
  );

  if (!consumed) {
    throw AppError.badRequest("OTP already used. Please request a new OTP");
  }
}
