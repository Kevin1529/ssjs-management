import type { Request, Response } from "express";
import {
  approveDonation,
  createDonation,
  getCertificateFile,
  getDonationById,
  getDonationConfig,
  getReceiptFile,
  listDonations,
  rejectDonation,
  resendCertificate,
} from "../services/donation.service";
import { assertValidReceiptUpload } from "../services/donationStorage.service";
import type { AdminRequest } from "../types/requests";
import { AppError } from "../utils/AppError";
import { asyncHandler } from "../utils/asyncHandler";
import { parsePagination } from "../utils/pagination";
import { parseRejectionReason } from "../validators/admin.validator";
import { requireObjectId } from "../validators/common";
import {
  parseCreateDonationInput,
  parseDonationListFilters,
} from "../validators/donation.validator";

const DONATION_ID_ERROR = "Invalid donation ID";

// ---------------------------------------------------------------------------
// Public (no login): the Donate button is available to every visitor.
// ---------------------------------------------------------------------------

export const getConfig = (_req: Request, res: Response) => {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({ success: true, config: getDonationConfig() });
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
  const input = parseCreateDonationInput(req.body);
  const donation = await createDonation(input, { ip: req.ip });

  res.status(201).json({
    success: true,
    message: `Thank you for your donation. Your Donation Reference Number is ${donation.donationNo}. Your donation request has been submitted successfully. After verification and approval, the donation certificate (PDF) will be generated and sent to your registered email within 48 hours.`,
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
      ? "Donation approved and certificate emailed to the donor"
      : "Donation approved, but the certificate email could not be sent. Use Resend certificate to retry.",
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

export const adminResendCertificate = asyncHandler<AdminRequest>(async (req, res) => {
  const id = requireObjectId(req.params.id, DONATION_ID_ERROR);
  const emailSent = await resendCertificate(id, req.adminId as string, { ip: req.ip });

  res.status(emailSent ? 200 : 502).json({
    success: emailSent,
    emailSent,
    message: emailSent
      ? "Certificate emailed to the donor"
      : "The certificate email could not be sent. Check the mail configuration and try again.",
  });
}, "Failed to resend certificate");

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

export const adminDownloadCertificate = asyncHandler(async (req: Request, res: Response) => {
  const file = await getCertificateFile(requireObjectId(req.params.id, DONATION_ID_ERROR));
  sendPrivateFile(res, { ...file, mimeType: "application/pdf" });
}, "Failed to load certificate");

