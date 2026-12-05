import type { Request, Response } from "express";
import { COOKIE_NAMES } from "../constants/auth";
import { env } from "../config/env";
import { sessionGrant } from "../services/session.service";
import { OTP_TTL_SECONDS, requestOtp, verifyOtp } from "../services/otp.service";
import { findOrCreateUserByMobile } from "../services/user.service";
import { asyncHandler } from "../utils/asyncHandler";
import { clearAuthCookie, setAuthCookie } from "../utils/authCookie";
import { signUserToken } from "../utils/jwt";
import { parseSendOtpBody, parseVerifyOtpBody } from "../validators/auth.validator";

export const sendOTP = asyncHandler(async (req: Request, res: Response) => {
  const { mobileNumber } = parseSendOtpBody(req.body);

  await requestOtp(mobileNumber);

  res.status(200).json({
    success: true,
    message: "OTP sent successfully",
    expiresIn: OTP_TTL_SECONDS,
  });
}, "Unable to send OTP");

export const verifyOTP = asyncHandler(async (req: Request, res: Response) => {
  const { mobileNumber, otp } = parseVerifyOtpBody(req.body);

  await verifyOtp(mobileNumber, otp);

  const user = await findOrCreateUserByMobile(mobileNumber);
  if (!user) throw new Error("User could not be created");

  const issued = signUserToken(user._id.toString());
  setAuthCookie(res, COOKIE_NAMES.user, issued);

  res.status(200).json({
    success: true,
    message: "OTP verified successfully",
    session: sessionGrant(issued.expiresAt, issued.authAt, env.session.maxAgeSeconds),
    user: {
      id: user._id,
      mobileNumber: user.mobileNumber,
      fullName: user.fullName,
      status: user.status,
      uniqueUserId: user.uniqueUserId,
    },
  });
}, "OTP verification failed");

export const userLogout = (_req: Request, res: Response) => {
  clearAuthCookie(res, COOKIE_NAMES.user);

  res.status(200).json({
    success: true,
    message: "User logged out successfully",
  });
};
