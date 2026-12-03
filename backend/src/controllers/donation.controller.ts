import type { Request, Response } from "express";
import { env } from "../config/env";
import {
  approveDonation,
  createDonation,
  getDonationReceiptFile,
  getDonationById,
  getDonationConfig,
  getReceiptFile,
  listDonations,
  rejectDonation,
  resendDonationReceipt,
  resolveQrImageFile,
} from "../services/donation.service";
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from "../services/donationCategory.service";
import { assertValidReceiptUpload } from "../services/donationStorage.service";
import type { AdminRequest } from "../types/requests";
import { AppError } from "../utils/AppError";
import { asyncHandler } from "../utils/asyncHandler";
import { parsePagination } from "../utils/pagination";
import { parseRejectionReason } from "../validators/admin.validator";
import { requireObjectId } from "../validators/common";
import {
  parseCategoryInput,
  type CategoryInput,
} from "../validators/donationCategory.validator";
import {
  parseCreateDonationInput,
  parseDonationListFilters,
} from "../validators/donation.validator";

const DONATION_ID_ERROR = "Invalid donation ID";

// ---------------------------------------------------------------------------
// Public (no login): the Donate button is available to every visitor.
// ---------------------------------------------------------------------------

export const getConfig = asyncHandler(async (req: Request, res: Response) => {
  // PUBLIC_BASE_URL wins (correct behind proxies); otherwise derive it from the request.
  const apiBaseUrl = env.publicBaseUrl ?? `${req.protocol}://${req.get("host")}`;

  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({ success: true, config: await getDonationConfig(apiBaseUrl) });
}, "Failed to load donation details");

/**
 * Serves the configured payment QR image. helmet defaults to
 * Cross-Origin-Resource-Policy: same-origin, which would make the browser refuse to
 * show this image on the frontend's origin, so it is relaxed for this one public file.
 */
export const getPaymentQr = (_req: Request, res: Response) => {
  const file = resolveQrImageFile();
  if (!file) return void res.status(404).json({ success: false, message: "QR image not configured" });

  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  res.setHeader("Cache-Control", "public, max-age=300");
  res.sendFile(file);
};

export const uploadReceipt = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) throw AppError.badRequest("Payment receipt file is required");

  const mimeType = await assertValidReceiptUpload(req.file);

  res.status(201).json({
    success: true,
    message: "Receipt uploaded successfully",
    // Opaque server-generated id the donor passes back when creating the donation.
    receiptId: req.file.filename,
    mimeType,
    size: req.file.size,
  });
}, "Failed to upload receipt");

export const submitDonation = asyncHandler(async (req: Request, res: Response) => {
  const input = parseCreateDonationInput(req.body, await listCategories());
  const donation = await createDonation(input, { ip: req.ip });

  res.status(201).json({
    success: true,
    message: `Thank you for your donation. Your Donation Reference Number is ${donation.donationNo}. Your donation request has been submitted successfully. After verification and approval, the donation receipt (PDF) will be generated and sent to your registered email within 48 hours.`,
    donationNo: donation.donationNo,
    totalAmount: donation.totalAmount,
    status: donation.status,
  });
}, "Failed to submit donation");

// ---------------------------------------------------------------------------
// Admin (guarded by adminAuth in the router)
// ---------------------------------------------------------------------------

export const adminListDonations = asyncHandler(async (req: Request, res: Response) => {
  const pagination = parsePagination(req.query);
  const filters = parseDonationListFilters(req.query);
  const { donations, totalCount } = await listDonations(filters, pagination);

  res.status(200).json({
    success: true,
    message: "Donations fetched successfully",
    totalCount,
    page: pagination.page,
    limit: pagination.limit,
    totalPages: Math.ceil(totalCount / pagination.limit),
    donations,
  });
}, "Failed to fetch donations");

export const adminGetDonation = asyncHandler(async (req: Request, res: Response) => {
  const donation = await getDonationById(requireObjectId(req.params.id, DONATION_ID_ERROR));
  res.status(200).json({ success: true, donation });
}, "Failed to fetch donation details");

export const adminApproveDonation = asyncHandler<AdminRequest>(async (req, res) => {
  const id = requireObjectId(req.params.id, DONATION_ID_ERROR);
  const { donation, emailSent } = await approveDonation(id, req.adminId as string, { ip: req.ip });

  res.status(200).json({
    success: true,
    message: emailSent
      ? "Donation approved and receipt emailed to the donor"
      : "Donation approved, but the receipt email could not be sent. Use Resend receipt to retry.",
    emailSent,
    donation: await getDonationById(donation.id),
  });
}, "Failed to approve donation");

export const adminRejectDonation = asyncHandler<AdminRequest>(async (req, res) => {
  const id = requireObjectId(req.params.id, DONATION_ID_ERROR);
  const reason = parseRejectionReason(req.body?.reason);
  const { donation, emailSent } = await rejectDonation(id, reason, req.adminId as string, {
    ip: req.ip,
  });

  res.status(200).json({
    success: true,
    message: emailSent
      ? "Donation rejected and the donor has been notified"
      : "Donation rejected, but the rejection email could not be sent.",
    emailSent,
    donation: await getDonationById(donation.id),
  });
}, "Failed to reject donation");

export const adminResendDonationReceipt = asyncHandler<AdminRequest>(async (req, res) => {
  const id = requireObjectId(req.params.id, DONATION_ID_ERROR);
  const emailSent = await resendDonationReceipt(id, req.adminId as string, { ip: req.ip });

  res.status(emailSent ? 200 : 502).json({
    success: emailSent,
    emailSent,
    message: emailSent
      ? "Receipt emailed to the donor"
      : "The receipt email could not be sent. Check the mail configuration and try again.",
  });
}, "Failed to resend receipt");

/** Files are private: served only here, inline, with sniffing disabled. */
function sendPrivateFile(
  res: Response,
  file: { absolutePath: string; mimeType: string; downloadName: string },
) {
  res.setHeader("Content-Type", file.mimeType);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Content-Disposition", `inline; filename="${file.downloadName}"`);
  res.sendFile(file.absolutePath);
}

export const adminDownloadReceipt = asyncHandler(async (req: Request, res: Response) => {
  const file = await getReceiptFile(requireObjectId(req.params.id, DONATION_ID_ERROR));
  sendPrivateFile(res, file);
}, "Failed to load receipt");

export const adminDownloadDonationReceipt = asyncHandler(async (req: Request, res: Response) => {
  const file = await getDonationReceiptFile(requireObjectId(req.params.id, DONATION_ID_ERROR));
  sendPrivateFile(res, { ...file, mimeType: "application/pdf" });
}, "Failed to load receipt");


// ---------------------------------------------------------------------------
// Admin: donation categories
// ---------------------------------------------------------------------------

const CATEGORY_ID_ERROR = "Invalid category ID";

export const adminListCategories = asyncHandler(async (_req: Request, res: Response) => {
  res.status(200).json({ success: true, categories: await listCategories() });
}, "Failed to fetch categories");

export const adminCreateCategory = asyncHandler<AdminRequest>(async (req, res) => {
  const input = parseCategoryInput(req.body) as CategoryInput;
  const category = await createCategory(input, { adminId: req.adminId as string, ip: req.ip });
  res.status(201).json({ success: true, message: "Category added", category });
}, "Failed to add category");

export const adminUpdateCategory = asyncHandler<AdminRequest>(async (req, res) => {
  const id = requireObjectId(req.params.id, CATEGORY_ID_ERROR);
  const input = parseCategoryInput(req.body, { partial: true });
  const category = await updateCategory(id, input, { adminId: req.adminId as string, ip: req.ip });
  res.status(200).json({ success: true, message: "Category updated", category });
}, "Failed to update category");

export const adminDeleteCategory = asyncHandler<AdminRequest>(async (req, res) => {
  const id = requireObjectId(req.params.id, CATEGORY_ID_ERROR);
  await deleteCategory(id, { adminId: req.adminId as string, ip: req.ip });
  res.status(200).json({ success: true, message: "Category removed" });
}, "Failed to remove category");
