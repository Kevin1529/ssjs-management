import { AppError } from "../utils/AppError";
import { isRecord, isValidEmail, isValidMobileNumber, isValidOtp } from "./common";

export function parseSendOtpBody(body: unknown): { mobileNumber: string } {
  const mobileNumber = isRecord(body) ? body.mobileNumber : undefined;

  if (!isValidMobileNumber(mobileNumber)) {
    throw AppError.badRequest("Enter a valid mobile number with country code");
  }
  return { mobileNumber };
}

export function parseVerifyOtpBody(body: unknown): { mobileNumber: string; otp: string } {
  const data = isRecord(body) ? body : {};

  if (!isValidMobileNumber(data.mobileNumber) || !isValidOtp(data.otp)) {
    throw AppError.badRequest("Valid mobile number and 6-digit OTP are required");
  }
  return { mobileNumber: data.mobileNumber, otp: data.otp };
}

export function parseAdminLoginBody(body: unknown): { email: string; password: string } {
  const data = isRecord(body) ? body : {};
  const { email, password } = data;

  if (
    !isValidEmail(email) ||
    typeof password !== "string" ||
    password.length < 1 ||
    password.length > 128
  ) {
    throw AppError.badRequest("Email and password are required");
  }
  return { email: email.trim().toLowerCase(), password };
}
