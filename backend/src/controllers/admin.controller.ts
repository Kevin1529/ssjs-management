import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { COOKIE_NAMES } from "../constants/auth";
import { env } from "../config/env";
import { sessionGrant } from "../services/session.service";
import Admin from "../models/Admin";
import User from "../models/User";
import { generateMembershipId } from "../services/membership.service";
import { changeMemberMobileNumber, createApprovedMember } from "../services/user.service";
import { AppError } from "../utils/AppError";
import { asyncHandler } from "../utils/asyncHandler";
import { clearAuthCookie, setAuthCookie } from "../utils/authCookie";
import { signAdminToken } from "../utils/jwt";
import { parsePagination } from "../utils/pagination";
import { escapeRegex } from "../utils/string";
import { parseAdminLoginBody } from "../validators/auth.validator";
import {
  parseCreateMemberInput,
  parseMobileNumberUpdate,
  parseRejectionReason,
  parseSearchTerm,
  parseStatusFilter,
} from "../validators/admin.validator";
import { requireObjectId } from "../validators/common";
import type { UserStatus } from "../constants/user";

// Compared against when the email is unknown, so a missing account takes as long as a wrong password.
const DUMMY_PASSWORD_HASH = "$2b$10$OOle16iE2Y/jgqW/W3/ndO7s6aWvKGuGH85OA3LUdhb8sVKX0/.kG";

export const adminLogin = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = parseAdminLoginBody(req.body);

  const admin = await Admin.findOne({ email }).select("+password");

  // Always run bcrypt so response time does not reveal whether the email exists.
  const isPasswordValid = await bcrypt.compare(password, admin?.password ?? DUMMY_PASSWORD_HASH);

  if (!admin || !isPasswordValid) {
    throw AppError.unauthorized("Invalid credentials");
  }

  const issued = signAdminToken(admin._id.toString());
  setAuthCookie(res, COOKIE_NAMES.admin, issued);

  res.status(200).json({
    success: true,
    message: "Admin login successful",
    session: sessionGrant(issued.expiresAt, issued.authAt, env.session.maxAgeSeconds),
  });
}, "Admin login failed");

export const getPendingUsers = asyncHandler(async (_req: Request, res: Response) => {
  const users = await User.find({ status: "PENDING_APPROVAL" })
    .select("-__v")
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({ success: true, count: users.length, users });
}, "Failed to fetch pending users");

export const getUserDetails = asyncHandler(async (req: Request, res: Response) => {
  const id = requireObjectId(req.params.id);

  const user = await User.findById(id).select("-__v").lean();
  if (!user) throw AppError.notFound("User not found");

  res.status(200).json({ success: true, user });
}, "Failed to fetch user details");

export const approveUser = asyncHandler(async (req: Request, res: Response) => {
  const id = requireObjectId(req.params.id);

  const user = await User.findById(id).select("status uniqueUserId").lean();
  if (!user) throw AppError.notFound("User not found");

  if (user.status === "APPROVED") {
    throw AppError.badRequest("User is already approved", {
      uniqueUserId: user.uniqueUserId,
    });
  }
  if (user.status !== "PENDING_APPROVAL") {
    throw AppError.badRequest("Only pending users can be approved");
  }

  const uniqueUserId = await generateMembershipId();

  // Conditional update prevents two requests approving the same user.
  const approvedUser = await User.findOneAndUpdate(
    { _id: id, status: "PENDING_APPROVAL" },
    {
      $set: { status: "APPROVED", uniqueUserId, approvedAt: new Date() },
      $unset: { rejectionReason: 1 },
    },
    { new: true, runValidators: true },
  );

  if (!approvedUser) {
    throw AppError.conflict("User status changed. Refresh and try again.");
  }

  res.status(200).json({
    success: true,
    message: "User approved successfully",
    uniqueUserId: approvedUser.uniqueUserId,
    user: approvedUser,
  });
}, "Failed to approve user");

export const rejectUser = asyncHandler(async (req: Request, res: Response) => {
  const id = requireObjectId(req.params.id);
  const reason = parseRejectionReason(req.body?.reason);

  const user = await User.findOneAndUpdate(
    { _id: id, status: "PENDING_APPROVAL" },
    { $set: { status: "REJECTED", rejectionReason: reason } },
    { new: true, runValidators: true },
  );

  if (!user) throw AppError.notFound("Pending user not found");

  res.status(200).json({
    success: true,
    message: "User rejected successfully",
    user,
  });
}, "Failed to reject user");

export const createMember = asyncHandler(async (req: Request, res: Response) => {
  const input = parseCreateMemberInput(req.body);
  const member = await createApprovedMember(input);

  res.status(201).json({
    success: true,
    message: "Member added successfully",
    uniqueUserId: member.uniqueUserId,
    user: member,
  });
}, "Failed to add member");

export const updateMemberMobileNumber = asyncHandler(async (req: Request, res: Response) => {
  const id = requireObjectId(req.params.id);
  const mobileNumber = parseMobileNumberUpdate(req.body);
  const { user, changed } = await changeMemberMobileNumber(id, mobileNumber);

  res.status(200).json({
    success: true,
    message: changed ? "Mobile number updated" : "Mobile number is unchanged",
    mobileNumber: user.mobileNumber,
  });
}, "Failed to update mobile number");

export const getAllUsers = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, skip } = parsePagination(req.query);
  const search = parseSearchTerm(req.query.search);
  const status = parseStatusFilter(req.query.status);

  // Typed locally so this compiles on every Mongoose major version.
  const filter: { status?: UserStatus; $or?: Array<Record<string, RegExp>> } = {};

  if (status !== "ALL") filter.status = status;

  if (search) {
    const searchRegex = new RegExp(escapeRegex(search), "i");

    filter.$or = [
      { fullName: searchRegex },
      { email: searchRegex },
      { mobileNumber: searchRegex },
      { uniqueUserId: searchRegex },
    ];
  }

  const [users, totalCount] = await Promise.all([
    User.find(filter).select("-__v").sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    message: "Users fetched successfully",
    totalCount,
    page,
    limit,
    totalPages: Math.ceil(totalCount / limit),
    users,
  });
}, "Failed to fetch users");

export const getDashboardStats = asyncHandler(async (_req: Request, res: Response) => {
  // One grouped query instead of five separate counts.
  const rows = await User.aggregate<{ _id: UserStatus | null; count: number }>([
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);

  const countFor = (status: UserStatus) => rows.find((row) => row._id === status)?.count ?? 0;

  res.status(200).json({
    success: true,
    stats: {
      totalUsers: rows.reduce((total, row) => total + row.count, 0),
      approvedUsers: countFor("APPROVED"),
      pendingUsers: countFor("PENDING_APPROVAL"),
      rejectedUsers: countFor("REJECTED"),
      profilePendingUsers: countFor("PROFILE_PENDING"),
    },
  });
}, "Failed to fetch dashboard statistics");

export const adminLogout = (_req: Request, res: Response) => {
  clearAuthCookie(res, COOKIE_NAMES.admin);

  res.status(200).json({
    success: true,
    message: "Admin logged out successfully",
  });
};
