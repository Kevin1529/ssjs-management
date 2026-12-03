import { env } from "../config/env";
import { DONATION_STATUS_LABEL } from "../constants/donation";
import type { IDonation } from "../models/Donation";
import type { MailMessage } from "./mail.service";

type Template = Pick<MailMessage, "subject" | "html" | "text">;

/** Every dynamic value goes through this: donor-supplied text must never become markup. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export const formatRupees = (amount: number): string =>
  `Rs. ${amount.toLocaleString("en-IN")}`;

const formatDate = (date: Date | undefined): string =>
  date
    ? date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      })
    : "-";

const org = () => env.donation.orgName;

function supportLines(): { html: string; text: string } {
  const { supportEmail, supportPhone } = env.donation;
  const parts = [supportEmail && `Email: ${supportEmail}`, supportPhone && `Phone: ${supportPhone}`]
    .filter(Boolean) as string[];

  return {
    html: parts.map((part) => escapeHtml(part)).join("<br>") || "Please reply to this email.",
    text: parts.join("\n") || "Please reply to this email.",
  };
}

function layout(heading: string, bodyHtml: string): string {
  return `<!doctype html>
<html><body style="margin:0;background:#FFFAE8;font-family:Arial,Helvetica,sans-serif;color:#3D4058;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #E7E7D8;border-radius:12px;overflow:hidden;">
        <tr><td style="background:#1B2268;padding:18px 24px;color:#ffffff;font-size:16px;font-weight:bold;">${escapeHtml(org())}</td></tr>
        <tr><td style="padding:24px;">
          <h1 style="margin:0 0 16px;font-size:20px;color:#1B2268;">${escapeHtml(heading)}</h1>
          ${bodyHtml}
        </td></tr>
        <tr><td style="padding:16px 24px;border-top:1px solid #F0F0E5;font-size:12px;color:#7D83B4;">
          This is an automated message from ${escapeHtml(org())}.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

function summaryTable(donation: IDonation): string {
  const rows = donation.categories
    .map(
      (line) =>
        `<tr><td style="padding:6px 0;">${escapeHtml(line.label)}${line.labelGu ? ` <span style="color:#6B6B6B;">(${escapeHtml(line.labelGu)})</span>` : ""}</td><td align="right" style="padding:6px 0;">${escapeHtml(formatRupees(line.amount))}</td></tr>`,
    )
    .join("");

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:12px 0;border-top:1px solid #F0F0E5;border-bottom:1px solid #F0F0E5;font-size:14px;">
    ${rows}
    <tr><td style="padding:8px 0;font-weight:bold;">Total</td><td align="right" style="padding:8px 0;font-weight:bold;">${escapeHtml(formatRupees(donation.totalAmount))}</td></tr>
  </table>`;
}

const summaryText = (donation: IDonation): string =>
  [
    ...donation.categories.map((line) => `- ${line.label}${line.labelGu ? ` (${line.labelGu})` : ""}: ${formatRupees(line.amount)}`),
    `Total: ${formatRupees(donation.totalAmount)}`,
  ].join("\n");

/** Template 1a: acknowledgement to the donor when the request is submitted. */
export function donationSubmittedDonorEmail(donation: IDonation): Template {
  const support = supportLines();
  const no = escapeHtml(donation.donationNo);

  return {
    subject: `Donation received - ${donation.donationNo}`,
    html: layout(
      "Thank you for your donation",
      `<p>Dear ${escapeHtml(donation.donor.fullName)},</p>
       <p>We have received your donation request. Your Donation Reference Number is <strong>${no}</strong>.</p>
       ${summaryTable(donation)}
       <p>UTR / Transaction number: <strong>${escapeHtml(donation.utrNumber)}</strong></p>
       <p>After verification and approval, the donation receipt (PDF) will be sent to this email address within 48 hours.</p>
       <p style="font-size:13px;">Need help? Quote your reference number.<br>${support.html}</p>`,
    ),
    text: `Dear ${donation.donor.fullName},

We have received your donation request. Your Donation Reference Number is ${donation.donationNo}.

${summaryText(donation)}

UTR / Transaction number: ${donation.utrNumber}

After verification and approval, the donation receipt (PDF) will be sent to this email address within 48 hours.

Need help? Quote your reference number.
${support.text}`,
  };
}

/** Template 1b: review request to the admin when a donation is submitted. */
export function donationSubmittedAdminEmail(donation: IDonation): Template {
  const link = env.donation.adminPanelUrl
    ? `${env.donation.adminPanelUrl}/admin/donations/${donation._id.toString()}`
    : "";
  const { donor } = donation;

  return {
    subject: `New donation awaiting approval - ${donation.donationNo}`,
    html: layout(
      "New donation awaiting review",
      `<p>A donation has been submitted and needs verification against the bank statement.</p>
       <table role="presentation" cellpadding="0" cellspacing="0" style="font-size:14px;">
         <tr><td style="padding:3px 16px 3px 0;color:#7D83B4;">Reference</td><td><strong>${escapeHtml(donation.donationNo)}</strong></td></tr>
         <tr><td style="padding:3px 16px 3px 0;color:#7D83B4;">Donor</td><td>${escapeHtml(donor.fullName)}</td></tr>
         <tr><td style="padding:3px 16px 3px 0;color:#7D83B4;">Email</td><td>${escapeHtml(donor.email)}</td></tr>
         <tr><td style="padding:3px 16px 3px 0;color:#7D83B4;">Mobile</td><td>${escapeHtml(donor.mobileNumber)}</td></tr>
         <tr><td style="padding:3px 16px 3px 0;color:#7D83B4;">UTR</td><td>${escapeHtml(donation.utrNumber)}</td></tr>
       </table>
       ${summaryTable(donation)}
       ${link ? `<p><a href="${escapeHtml(link)}" style="display:inline-block;background:#1B2268;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;">Review donation</a></p>` : ""}`,
    ),
    text: `New donation awaiting review

Reference: ${donation.donationNo}
Donor: ${donor.fullName}
Email: ${donor.email}
Mobile: ${donor.mobileNumber}
UTR: ${donation.utrNumber}

${summaryText(donation)}
${link ? `\nReview: ${link}` : ""}`,
  };
}

/** Template 2: approval, with the receipt attached by the caller. */
export function donationApprovedEmail(donation: IDonation): Template {
  const support = supportLines();

  return {
    subject: `Your donation receipt - ${donation.donationNo}`,
    html: layout(
      "Your donation has been approved",
      `<p>Dear ${escapeHtml(donation.donor.fullName)},</p>
       <p>We have verified and received your donation. Thank you for your generosity.</p>
       <p>Donation Reference Number: <strong>${escapeHtml(donation.donationNo)}</strong><br>
          Approved on: ${escapeHtml(formatDate(donation.approvedAt))}</p>
       ${summaryTable(donation)}
       <p>Your donation receipt is attached to this email as a PDF.</p>
       <p style="font-size:13px;">${support.html}</p>`,
    ),
    text: `Dear ${donation.donor.fullName},

We have verified and received your donation. Thank you for your generosity.

Donation Reference Number: ${donation.donationNo}
Approved on: ${formatDate(donation.approvedAt)}

${summaryText(donation)}

Your donation receipt is attached to this email as a PDF.

${support.text}`,
  };
}

/** Template 3: rejection with reason and support contact. */
export function donationRejectedEmail(donation: IDonation): Template {
  const support = supportLines();
  const reason = donation.rejectionReason ?? "";

  return {
    subject: `Donation ${DONATION_STATUS_LABEL.REJECTED.toLowerCase()} - ${donation.donationNo}`,
    html: layout(
      "We could not verify your donation",
      `<p>Dear ${escapeHtml(donation.donor.fullName)},</p>
       <p>We were unable to approve your donation request.</p>
       <p>Donation Reference Number: <strong>${escapeHtml(donation.donationNo)}</strong></p>
       <p style="margin:12px 0;padding:12px 16px;background:#FEF2F2;border-radius:8px;color:#B91C1C;">
         <strong>Reason:</strong> ${escapeHtml(reason).replace(/\n/g, "<br>")}
       </p>
       <p>If a payment was made, please contact us with your reference number and we will help resolve it.</p>
       <p style="font-size:13px;"><strong>Support</strong><br>${support.html}</p>`,
    ),
    text: `Dear ${donation.donor.fullName},

We were unable to approve your donation request.

Donation Reference Number: ${donation.donationNo}
Reason: ${reason}

If a payment was made, please contact us with your reference number and we will help resolve it.

Support
${support.text}`,
  };
}
