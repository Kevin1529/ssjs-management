import fs from "fs";
import PDFDocument from "pdfkit";
import { ORG_LOGO_PNG_BASE64 } from "../assets/orgLogo";
import { env } from "../config/env";
import type { IDonation } from "../models/Donation";
import { amountInWords } from "../utils/amountInWords";

const NAVY = "#1B2268";
const INK = "#20264F";
const MUTED = "#6B7280";
const RULE = "#D9D9CC";
const ZEBRA = "#F8F8F0";

const PAGE = { width: 595.28, height: 841.89 };
const MARGIN = 44;
const WIDTH = PAGE.width - MARGIN * 2;

// Built-in PDF fonts have no rupee glyph, so amounts are written as "Rs.".
const rupees = (amount: number) => `Rs. ${amount.toLocaleString("en-IN")}`;

const formatDate = (date: Date) =>
  date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

/** A configured logo file wins; otherwise the logo embedded in the source is used. */
function loadLogo(): Buffer | null {
  const configured = env.donation.logoPath;
  try {
    if (configured && fs.statSync(configured).isFile()) return fs.readFileSync(configured);
  } catch {
    // fall through to the embedded logo
  }
  return Buffer.from(ORG_LOGO_PNG_BASE64, "base64");
}

function loadSignature(): Buffer | null {
  const configured = env.donation.signatureImagePath;
  try {
    return configured && fs.statSync(configured).isFile() ? fs.readFileSync(configured) : null;
  } catch {
    return null;
  }
}

/**
 * Renders the standard donation receipt to `outputPath`. The caller supplies the
 * approval date so regenerating later produces an identical document.
 */
export function generateDonationReceipt(
  donation: IDonation,
  approvedAt: Date,
  outputPath: string,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: MARGIN,
      info: {
        Title: `Donation Receipt ${donation.donationNo}`,
        Author: env.donation.orgName,
        Subject: "Donation Receipt",
      },
    });

    const stream = fs.createWriteStream(outputPath);
    stream.on("finish", resolve);
    stream.on("error", reject);
    doc.on("error", reject);
    doc.pipe(stream);

    try {
      draw(doc, donation, approvedAt);
      doc.end();
    } catch (error) {
      doc.end();
      reject(error);
    }
  });
}

function draw(doc: PDFKit.PDFDocument, donation: IDonation, approvedAt: Date): void {
  const { donor } = donation;
  let y = MARGIN;

  doc.lineWidth(1).strokeColor(NAVY).rect(24, 24, PAGE.width - 48, PAGE.height - 48).stroke();

  // ---- Letterhead -------------------------------------------------------
  const logo = loadLogo();
  const textX = logo ? MARGIN + 74 : MARGIN;
  if (logo) doc.image(logo, MARGIN, y, { fit: [62, 62] });

  doc.font("Helvetica-Bold").fontSize(15).fillColor(NAVY);
  doc.text(env.donation.orgName.toUpperCase(), textX, y + 6, { width: WIDTH - (textX - MARGIN) });

  doc.font("Helvetica").fontSize(9).fillColor(MUTED);
  const lines = [
    env.donation.address,
    env.donation.registrationNo && `Reg. No: ${env.donation.registrationNo}`,
    [env.donation.supportEmail, env.donation.supportPhone].filter(Boolean).join("  |  "),
  ].filter(Boolean) as string[];
  lines.forEach((line) => doc.text(line, textX, doc.y + 1, { width: WIDTH - (textX - MARGIN) }));

  y = Math.max(doc.y, y + 62) + 12;
  doc.moveTo(MARGIN, y).lineTo(MARGIN + WIDTH, y).lineWidth(1.5).strokeColor(NAVY).stroke();
  y += 14;

  // ---- Title + receipt meta --------------------------------------------
  doc.font("Helvetica-Bold").fontSize(18).fillColor(INK);
  doc.text("DONATION RECEIPT", MARGIN, y, { width: WIDTH, align: "center", characterSpacing: 1 });
  y = doc.y + 14;

  const metaRow = (left: [string, string], right: [string, string]) => {
    doc.font("Helvetica").fontSize(9).fillColor(MUTED);
    doc.text(left[0], MARGIN, y);
    doc.text(right[0], MARGIN + WIDTH / 2, y);
    doc.font("Helvetica-Bold").fontSize(11).fillColor(INK);
    doc.text(left[1], MARGIN, y + 12);
    doc.text(right[1], MARGIN + WIDTH / 2, y + 12);
    y += 36;
  };
  metaRow(["Receipt No.", donation.donationNo], ["Receipt date", formatDate(approvedAt)]);

  // ---- Received from ----------------------------------------------------
  doc.rect(MARGIN, y, WIDTH, 1).fill(RULE);
  y += 12;
  doc.font("Helvetica").fontSize(9).fillColor(MUTED).text("Received with thanks from", MARGIN, y);
  y += 14;
  doc.font("Helvetica-Bold").fontSize(13).fillColor(INK).text(donor.fullName, MARGIN, y);
  doc.font("Helvetica").fontSize(9).fillColor(MUTED).text("(Name as per PAN card)", MARGIN, doc.y + 1);
  y = doc.y + 6;
  doc.font("Helvetica").fontSize(10).fillColor(INK);
  doc.text(donor.address, MARGIN, y, { width: WIDTH * 0.6 });
  doc.text(`${donor.email}  |  ${donor.mobileNumber}`, MARGIN, doc.y + 2, { width: WIDTH });
  y = doc.y + 16;

  // ---- Items table ------------------------------------------------------
  const colNo = MARGIN + 8;
  const colName = MARGIN + 44;
  const colAmount = MARGIN + WIDTH - 130;
  const rowH = 26;

  doc.rect(MARGIN, y, WIDTH, rowH).fill(NAVY);
  doc.font("Helvetica-Bold").fontSize(10).fillColor("#FFFFFF");
  doc.text("S.No", colNo, y + 8, { width: 34 });
  doc.text("Particulars (donation towards)", colName, y + 8, { width: WIDTH - 190 });
  doc.text("Amount", colAmount, y + 8, { width: 122, align: "right" });
  y += rowH;

  donation.categories.forEach((line, index) => {
    if (index % 2 === 1) doc.rect(MARGIN, y, WIDTH, rowH).fill(ZEBRA);
    doc.font("Helvetica").fontSize(11).fillColor(INK);
    doc.text(String(index + 1), colNo, y + 8, { width: 34 });
    doc.text(line.label, colName, y + 8, { width: WIDTH - 190 });
    doc.text(rupees(line.amount), colAmount, y + 8, { width: 122, align: "right" });
    y += rowH;
  });

  doc.moveTo(MARGIN, y).lineTo(MARGIN + WIDTH, y).lineWidth(1).strokeColor(NAVY).stroke();
  doc.font("Helvetica-Bold").fontSize(12).fillColor(NAVY);
  doc.text("Total received", colName, y + 9, { width: WIDTH - 190 });
  doc.text(rupees(donation.totalAmount), colAmount, y + 9, { width: 122, align: "right" });
  y += 34;

  doc.font("Helvetica-Oblique").fontSize(10).fillColor(INK);
  doc.text(`Amount in words: ${amountInWords(donation.totalAmount)}`, MARGIN, y, { width: WIDTH });
  y = doc.y + 18;

  // ---- Payment details --------------------------------------------------
  const boxH = 96;
  doc.roundedRect(MARGIN, y, WIDTH, boxH, 4).lineWidth(0.8).strokeColor(RULE).stroke();
  doc.font("Helvetica-Bold").fontSize(10).fillColor(NAVY).text("Payment details", MARGIN + 12, y + 10);

  const cell = (label: string, value: string, column: 0 | 1, row: 0 | 1) => {
    const x = MARGIN + 12 + column * (WIDTH / 2);
    const top = y + 30 + row * 32;
    doc.font("Helvetica").fontSize(9).fillColor(MUTED).text(label, x, top, { width: WIDTH / 2 - 24 });
    doc.font("Helvetica-Bold").fontSize(10).fillColor(INK).text(value, x, top + 11, { width: WIDTH / 2 - 24 });
  };
  cell("Mode of payment", "Bank transfer / UPI", 0, 0);
  cell("UTR / transaction no.", donation.utrNumber, 1, 0);
  cell("Payment status", "Received and verified", 0, 1);
  cell("Verified on", formatDate(approvedAt), 1, 1);
  y += boxH + 24;

  // ---- Signature --------------------------------------------------------
  const sigTop = Math.max(y, PAGE.height - 230);
  const sigX = MARGIN + WIDTH - 200;
  const signature = loadSignature();
  if (signature) doc.image(signature, sigX + 30, sigTop, { fit: [140, 52], align: "center" });

  const lineY = sigTop + 58;
  doc.moveTo(sigX, lineY).lineTo(sigX + 200, lineY).lineWidth(0.8).strokeColor(INK).stroke();
  doc.y = lineY + 6;
  if (env.donation.signatoryName) {
    doc.font("Helvetica-Bold").fontSize(10).fillColor(INK);
    doc.text(env.donation.signatoryName, sigX, doc.y, { width: 200, align: "center" });
  }
  doc.font("Helvetica").fontSize(9).fillColor(MUTED);
  doc.text(env.donation.signatoryTitle, sigX, doc.y + 1, { width: 200, align: "center" });
  doc.text(`For ${env.donation.orgName}`, sigX, doc.y + 1, { width: 200, align: "center" });

  doc.font("Helvetica-Bold").fontSize(11).fillColor(NAVY);
  doc.text("Thank you for your generous support.", MARGIN, lineY + 6, { width: 280 });

  // ---- Footer -----------------------------------------------------------
  doc.font("Helvetica").fontSize(8).fillColor(MUTED);
  doc.text(
    "This is a computer-generated receipt issued after verification of the payment and does not require a physical signature.",
    MARGIN,
    PAGE.height - 70,
    { width: WIDTH, align: "center" },
  );
}
