import type { Request, Response } from "express";
import type { UploadType } from "../constants/upload";
import User from "../models/User";
import { hasProfileChanges, isEmailTakenByAnotherUser } from "../services/user.service";
import { assertValidUpload, buildFileUrl } from "../services/upload.service";
import type { AuthRequest } from "../types/requests";
import { AppError } from "../utils/AppError";
import { asyncHandler } from "../utils/asyncHandler";
import { parseProfileInput } from "../validators/profile.validator";

const requireUserId = (req: AuthRequest): string => {
  if (!req.userId) throw AppError.unauthorized("Authentication token is required");
  return req.userId;
};

export const createProfile = asyncHandler<AuthRequest>(async (req, res) => {
  const user = await User.findById(requireUserId(req));
  if (!user) throw AppError.notFound("User not found");

  if (user.status === "APPROVED") {
    throw AppError.badRequest("Your profile is already approved");
  }
  if (user.status === "PENDING_APPROVAL") {
    throw AppError.badRequest("Your profile is already submitted for approval");
  }

  const input = parseProfileInput(req.body, "create");

  user.fullName = input.fullName;
  user.email = input.email;
  user.dateOfBirth = input.dateOfBirth;
  user.gender = input.gender;
  user.address = input.address;
  user.profilePhoto = input.profilePhoto;
  user.documents = input.documents;
  // The old membership number is set once and then locked (a rejected member
  // who re-submits keeps the number they first gave).
  if (!user.oldMembershipNumber && input.oldMembershipNumber) {
    user.oldMembershipNumber = input.oldMembershipNumber;
  }
  user.profileUpdatedAt = new Date();

  // Submit profile for admin approval
  user.status = "PENDING_APPROVAL";
  user.rejectionReason = undefined;

  await user.save();

  res.status(200).json({
    success: true,
    message: "Profile submitted successfully for admin approval",
    profile: {
      id: user._id,
      fullName: user.fullName,
      email: user.email,
      mobileNumber: user.mobileNumber,
      status: user.status,
    },
  });
}, "Unable to create profile");

/**
 * Lets an approved member edit only their own profile fields.
 * Status, membership ID, approval date and mobile number are never read from the body.
 */
export const updateApprovedProfile = asyncHandler<AuthRequest>(async (req, res) => {
  const user = await User.findById(requireUserId(req));
  if (!user) throw AppError.notFound("User not found");

  if (user.status !== "APPROVED") {
    throw AppError.forbidden("Only approved members can edit their profile");
  }

  const input = parseProfileInput(req.body, "update");

  if (await isEmailTakenByAnotherUser(input.email, user._id.toString())) {
    throw AppError.conflict("This email address is already used by another member");
  }

  // Saving with no real change must not move "Last updated".
  const changed = hasProfileChanges(user, input);

  if (changed) {
    user.fullName = input.fullName;
    user.email = input.email;
    user.dateOfBirth = input.dateOfBirth;
    user.gender = input.gender;
    user.address = input.address;
    user.profilePhoto = input.profilePhoto;
    user.documents = input.documents;
    user.profileUpdatedAt = new Date();

    await user.save();
  }

  res.status(200).json({
    success: true,
    message: changed ? "Your profile has been updated successfully" : "No changes to save",
    profile: user,
  });
}, "Unable to update your profile");

export const getMyProfile = asyncHandler<AuthRequest>(async (req, res) => {
  const user = await User.findById(requireUserId(req)).select("-__v").lean();
  if (!user) throw AppError.notFound("User not found");

  res.status(200).json({ success: true, profile: user });
}, "Unable to fetch profile");

export const uploadProfileFile = asyncHandler(async (req: Request, res: Response) => {
  const file = req.file;
  if (!file) throw AppError.badRequest("Please select a valid file to upload");

  // `uploadSingleFile` has already rejected any type other than photo/document.
  const type = req.query.type as UploadType;
  await assertValidUpload(file, type);

  res.status(200).json({
    success: true,
    message: "File uploaded successfully",
    fileUrl: buildFileUrl(req, file.filename),
    fileName: file.originalname,
    fileSize: file.size,
    fileType: type,
  });
}, "Unable to upload file");
