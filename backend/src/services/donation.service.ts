import { randomUUID } from "crypto";
import fs from "fs";
import { env } from "../config/env";
import { DONATION_CERTIFICATE_DIR } from "../config/paths";
import {
  AUDIT_ACTIONS,
  DONATION_CATEGORIES,
  DONATION_LIMITS,
  DONATION_NUMBER_PREFIX,
  DONATION_TIMEZONE,
} from "../constants/donation";
import Counter from "../models/Counter";
import Donation, { type IDonation } from "../models/Donation";
import { AppError } from "../utils/AppError";
import { removeFileQuietly } from "../utils/fileSignature";
import { escapeRegex } from "../utils/string";
import type {
  CreateDonationInput,
  DonationListFilters,
} from "../validators/donation.validator";
import { recordAudit } from "./audit.service";
import { generateCertificate } from "./certificate.service";
import {
  donationApprovedEmail,
  donationRejectedEmail,
  donationSubmittedAdminEmail,
  donationSubmittedDonorEmail,
} from "./donationEmail.templates";
import {
  certificateRelativePath,
  fileExists,
  inspectStoredReceipt,
  receiptRelativePath,
  resolvePrivatePath,
} from "./donationStorage.service";
import { sendMail } from "./mail.service";

export interface RequestContext {
  ip?: string;
}

// ---------------------------------------------------------------------------
// Public configuration
// ---------------------------------------------------------------------------

export function isPaymentConfigured(): boolean {
  const { bank } = env.donation;
  return Boolean(bank.accountName && bank.bankName && bank.accountNumber && bank.ifsc);
}

/** Everything the donation form needs; contains no secrets. */
export function getDonationConfig() {
  const { bank } = env.donation;

  return {
    minAmount: DONATION_LIMITS.minAmount,
    maxAmount: DONATION_LIMITS.maxAmount,
    categories: DONATION_CATEGORIES.map(({ code, label }) => ({ code, label })),
    paymentConfigured: isPaymentConfigured(),
    payment: {
      accountName: bank.accountName,
      bankName: bank.bankName,
      accountNumber: bank.accountNumber,
      ifsc: bank.ifsc,
      upiId: bank.upiId || null,
      qrImageUrl: bank.qrImageUrl || null,
    },
    organisation: {
      name: env.donation.orgName,
      supportEmail: env.donation.supportEmail,
      supportPhone: env.donation.supportPhone || null,
    },
  };
}

// ---------------------------------------------------------------------------
// Donation number
// ---------------------------------------------------------------------------

/** "DON-2026-000042": the counter restarts each (IST) calendar year. */
async function generateDonationNumber(): Promise<string> {
  const year = new Intl.DateTimeFormat("en-CA", {
    timeZone: DONATION_TIMEZONE,
    year: "numeric",
  }).format(new Date());

  const counter = await Counter.findOneAndUpdate(
    { name: `donation-${year}` },
    { $inc: { sequence: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );
  if (!counter) throw new Error("Unable to allocate a donation number");

  return `${DONATION_NUMBER_PREFIX}-${year}-${String(counter.sequence).padStart(6, "0")}`;
}

// ---------------------------------------------------------------------------
// Create
// ---------------------------------------------------------------------------

const isDuplicateKeyError = (error: unknown): error is { code: number; keyPattern?: object } =>
  typeof error === "object" && error !== null && (error as { code?: number }).code === 11000;

export async function createDonation(
  input: CreateDonationInput,
  context: RequestContext,
): Promise<IDonation> {
  if (!isPaymentConfigured()) {
    throw new AppError(503, "Donations are temporarily unavailable. Please try again later.");
  }

  // Fast, friendly duplicate check; the unique index below is the real guarantee.
  if (await Donation.exists({ activeUtr: input.utrNumber })) {
    throw AppError.conflict("This UTR / transaction number has already been submitted.");
  }

  const receiptMimeType = await inspectStoredReceipt(input.receiptId);
  // Checked before a number is allocated so a bad request never leaves a gap in the sequence.
  if (await Donation.exists({ receiptFilePath: receiptRelativePath(input.receiptId) })) {
    throw AppError.badRequest("This payment receipt was already used. Please upload it again.");
  }
  const donationNo = await generateDonationNumber();

  let donation: IDonation;
  try {
    donation = await Donation.create({
      donationNo,
      donor: {
        fullName: input.fullName,
        email: input.email,
        mobileNumber: input.mobileNumber,
        address: input.address,
      },
      categories: input.categories,
      totalAmount: input.totalAmount,
      utrNumber: input.utrNumber,
      activeUtr: input.utrNumber,
      receiptFilePath: receiptRelativePath(input.receiptId),
      receiptOriginalName: input.receiptOriginalName,
      receiptMimeType,
      status: "PENDING",
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      const keys = Object.keys((error as { keyPattern?: object }).keyPattern ?? {});
      if (keys.includes("receiptFilePath")) {
        throw AppError.badRequest("This payment receipt was already used. Please upload it again.");
      }
      throw AppError.conflict("This UTR / transaction number has already been submitted.");
    }
    throw error;
  }

  await recordAudit({
    action: AUDIT_ACTIONS.donationSubmitted,
    entityType: "Donation",
    entityId: donation.id,
    actorType: "PUBLIC",
    ip: context.ip,
    metadata: { donationNo, totalAmount: donation.totalAmount, utrNumber: donation.utrNumber },
  });

  // Notifications never fail the submission: the donation is already saved.
  void notifySubmission(donation);

  return donation;
}

async function notifySubmission(donation: IDonation): Promise<void> {
  const { adminNotifyEmail } = env.mail;

  const jobs = [
    adminNotifyEmail
      ? sendMail({ to: adminNotifyEmail, ...donationSubmittedAdminEmail(donation) })
      : Promise.reject(new Error("ADMIN_NOTIFY_EMAIL is not configured")),
    sendMail({ to: donation.donor.email, ...donationSubmittedDonorEmail(donation) }),
  ];

  const results = await Promise.allSettled(jobs);
  results.forEach((result, index) => {
    if (result.status === "rejected") {
      console.error(
        `Donation ${donation.donationNo}: ${index === 0 ? "admin" : "donor"} submission email failed:`,
        result.reason,
      );
    }
  });
}

// ---------------------------------------------------------------------------
// Read
// ---------------------------------------------------------------------------

export async function listDonations(
  filters: DonationListFilters,
  { skip, limit }: { skip: number; limit: number },
) {
  const filter: Record<string, unknown> = {};
  const contains = (value: string) => new RegExp(escapeRegex(value), "i");

  if (filters.status !== "ALL") filter.status = filters.status;
  if (filters.donationNo) filter.donationNo = contains(filters.donationNo);
  if (filters.donorName) filter["donor.fullName"] = contains(filters.donorName);
  if (filters.email) filter["donor.email"] = contains(filters.email);
  if (filters.mobile) filter["donor.mobileNumber"] = contains(filters.mobile);

  if (filters.from || filters.to) {
    filter.createdAt = {
      ...(filters.from && { $gte: filters.from }),
      ...(filters.to && { $lte: filters.to }),
    };
  }
  if (filters.minAmount !== undefined || filters.maxAmount !== undefined) {
    filter.totalAmount = {
      ...(filters.minAmount !== undefined && { $gte: filters.minAmount }),
      ...(filters.maxAmount !== undefined && { $lte: filters.maxAmount }),
    };
  }

  const [donations, totalCount] = await Promise.all([
    Donation.find(filter)
      .select("-__v -receiptFilePath -certificateFilePath")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Donation.countDocuments(filter),
  ]);

  return { donations, totalCount };
}

export async function getDonationById(id: string) {
  const donation = await Donation.findById(id)
    .select("-__v -receiptFilePath -certificateFilePath")
    .lean();
  if (!donation) throw AppError.notFound("Donation not found");
  return donation;
}

async function requireDonation(id: string): Promise<IDonation> {
  const donation = await Donation.findById(id);
  if (!donation) throw AppError.notFound("Donation not found");
  return donation;
}

export async function getReceiptFile(id: string) {
  const donation = await requireDonation(id);
  const absolutePath = resolvePrivatePath(donation.receiptFilePath);

  if (!(await fileExists(absolutePath))) throw AppError.notFound("Receipt file is missing");

  return {
    absolutePath,
    mimeType: donation.receiptMimeType,
    downloadName: `${donation.donationNo}-receipt${donation.receiptMimeType === "application/pdf" ? ".pdf" : donation.receiptMimeType === "image/png" ? ".png" : ".jpg"}`,
  };
}

// ---------------------------------------------------------------------------
// Approve
// ---------------------------------------------------------------------------

export interface ReviewOutcome {
  donation: IDonation;
  /** False when the decision was saved but the email could not be sent. */
  emailSent: boolean;
}

export async function approveDonation(
  id: string,
  adminId: string,
  context: RequestContext,
): Promise<ReviewOutcome> {
  const donation = await requireDonation(id);

  if (donation.status === "APPROVED") throw AppError.conflict("Donation is already approved");
  if (donation.status !== "PENDING") throw AppError.badRequest("Only pending donations can be approved");

  const approvedAt = new Date();
  const finalRelative = certificateRelativePath(donation.donationNo);
  const finalPath = resolvePrivatePath(finalRelative);
  // Written under a unique temporary name so two concurrent approvals never clobber each other.
  const tempPath = `${DONATION_CERTIFICATE_DIR}/${donation.donationNo}.${randomUUID()}.tmp`;

  await generateCertificate(donation, approvedAt, tempPath).catch(async (error) => {
    await removeFileQuietly(tempPath);
    throw new AppError(500, "Failed to generate the donation certificate", undefined, error);
  });

  // Conditional update: only one request can move a donation out of PENDING.
  const approved = await Donation.findOneAndUpdate(
    { _id: id, status: "PENDING" },
    {
      $set: {
        status: "APPROVED",
        approvedAt,
        approvedBy: adminId,
        certificateFilePath: finalRelative,
      },
      $unset: { rejectionReason: 1, rejectedAt: 1, rejectedBy: 1, lastEmailError: 1 },
    },
    { new: true, runValidators: true },
  );

  if (!approved) {
    await removeFileQuietly(tempPath);
    throw AppError.conflict("Donation status changed. Refresh and try again.");
  }

  await fs.promises.rename(tempPath, finalPath);

  await recordAudit({
    action: AUDIT_ACTIONS.donationApproved,
    entityType: "Donation",
    entityId: approved.id,
    actorType: "ADMIN",
    actorId: adminId,
    ip: context.ip,
    metadata: { donationNo: approved.donationNo, totalAmount: approved.totalAmount },
  });

  const emailSent = await emailCertificate(approved);
  return { donation: approved, emailSent };
}

/** Sends the certificate and records the outcome on the donation. */
async function emailCertificate(donation: IDonation): Promise<boolean> {
  try {
    const absolutePath = await ensureCertificateFile(donation);

    await sendMail({
      to: donation.donor.email,
      ...donationApprovedEmail(donation),
      attachments: [
        {
          filename: `Donation-Certificate-${donation.donationNo}.pdf`,
          path: absolutePath,
          contentType: "application/pdf",
        },
      ],
    });

    await Donation.updateOne(
      { _id: donation._id },
      { $set: { certificateEmailedAt: new Date() }, $unset: { lastEmailError: 1 } },
    );
    return true;
  } catch (error) {
    console.error(`Donation ${donation.donationNo}: certificate email failed:`, error);
    await Donation.updateOne(
      { _id: donation._id },
      { $set: { lastEmailError: error instanceof Error ? error.message.slice(0, 300) : "Email failed" } },
    );
    return false;
  }
}

/** Returns the certificate's absolute path, regenerating it if the file went missing. */
async function ensureCertificateFile(donation: IDonation): Promise<string> {
  if (donation.status !== "APPROVED" || !donation.approvedAt) {
    throw AppError.badRequest("A certificate exists only for approved donations");
  }

  const relative = donation.certificateFilePath ?? certificateRelativePath(donation.donationNo);
  const absolutePath = resolvePrivatePath(relative);

  if (!(await fileExists(absolutePath))) {
    const tempPath = `${absolutePath}.${randomUUID()}.tmp`;
    try {
      await generateCertificate(donation, donation.approvedAt, tempPath);
      await fs.promises.rename(tempPath, absolutePath);
    } catch (error) {
      await removeFileQuietly(tempPath);
      throw error;
    }
    if (!donation.certificateFilePath) {
      await Donation.updateOne({ _id: donation._id }, { $set: { certificateFilePath: relative } });
    }
  }

  return absolutePath;
}

export async function getCertificateFile(id: string) {
  const donation = await requireDonation(id);
  const absolutePath = await ensureCertificateFile(donation);
  return { absolutePath, downloadName: `Donation-Certificate-${donation.donationNo}.pdf` };
}

export async function resendCertificate(
  id: string,
  adminId: string,
  context: RequestContext,
): Promise<boolean> {
  const donation = await requireDonation(id);
  if (donation.status !== "APPROVED") {
    throw AppError.badRequest("Only approved donations have a certificate to send");
  }

  const emailSent = await emailCertificate(donation);

  await recordAudit({
    action: AUDIT_ACTIONS.certificateResent,
    entityType: "Donation",
    entityId: donation.id,
    actorType: "ADMIN",
    actorId: adminId,
    ip: context.ip,
    metadata: { donationNo: donation.donationNo, emailSent },
  });

  return emailSent;
}

// ---------------------------------------------------------------------------
// Reject
// ---------------------------------------------------------------------------

export async function rejectDonation(
  id: string,
  reason: string,
  adminId: string,
  context: RequestContext,
): Promise<ReviewOutcome> {
  const existing = await requireDonation(id);
  if (existing.status === "REJECTED") throw AppError.conflict("Donation is already rejected");
  if (existing.status !== "PENDING") throw AppError.badRequest("Only pending donations can be rejected");

  const rejected = await Donation.findOneAndUpdate(
    { _id: id, status: "PENDING" },
    {
      $set: {
        status: "REJECTED",
        rejectionReason: reason,
        rejectedAt: new Date(),
        rejectedBy: adminId,
      },
      // Frees the UTR so the donor can resubmit a corrected request.
      $unset: { activeUtr: 1 },
    },
    { new: true, runValidators: true },
  );

  if (!rejected) throw AppError.conflict("Donation status changed. Refresh and try again.");

  await recordAudit({
    action: AUDIT_ACTIONS.donationRejected,
    entityType: "Donation",
    entityId: rejected.id,
    actorType: "ADMIN",
    actorId: adminId,
    ip: context.ip,
    metadata: { donationNo: rejected.donationNo, reason },
  });

  let emailSent = true;
  try {
    await sendMail({ to: rejected.donor.email, ...donationRejectedEmail(rejected) });
  } catch (error) {
    emailSent = false;
    console.error(`Donation ${rejected.donationNo}: rejection email failed:`, error);
    await Donation.updateOne(
      { _id: rejected._id },
      { $set: { lastEmailError: error instanceof Error ? error.message.slice(0, 300) : "Email failed" } },
    );
  }

  return { donation: rejected, emailSent };
}
