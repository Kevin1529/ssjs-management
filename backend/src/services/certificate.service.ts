import fs from "fs";
import path from "path";
import PDFDocument from "pdfkit";
import { env } from "../config/env";
import { ASSETS_DIR } from "../config/paths";
import type { IDonation } from "../models/Donation";
import { amountInWords } from "../utils/amountInWords";

const NAVY = "#1B2268";
const GOLD = "#E5B72D";
const MUTED = "#6B7280";
const INK = "#20264F";

const PAGE = { width: 595.28, height: 841.89 };
const MARGIN = 48;
const CONTENT_WIDTH = PAGE.width - MARGIN * 2;

// Built-in PDF fonts have no rupee glyph, so amounts are written as "Rs.".
const rupees = (amount: number) => `Rs. ${amount.toLocaleString("en-IN")}`;

const formatDate = (date: Date) =>
  date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

function readableFile(filePath: string): string | null {
  if (!filePath) return null;
  const absolute = path.resolve(filePath);
  return fs.existsSync(absolute) && fs.statSync(absolute).isFile() ? absolute : null;
}

/**
 * Renders the donation certificate to `outputPath`. The caller supplies the
 * approval date so regenerating later produces an identical document.
 */
export function generateCertificate(
  donation: IDonation,
  approvedAt: Date,
  outputPath: string,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: MARGIN,
      info: {
        Title: `Donation Certificate ${donation.donationNo}`,
        Author: env.donation.orgName,
        Subject: "Donation Certificate",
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
  // Frame
  doc.lineWidth(2.5).strokeColor(NAVY).rect(24, 24, PAGE.width - 48, PAGE.height - 48).stroke();
  doc.lineWidth(0.8).strokeColor(GOLD).rect(31, 31, PAGE.width - 62, PAGE.height - 62).stroke();

  // Header: logo + organisation
  const logo = readableFile(path.join(ASSETS_DIR, "ssjmm-logo.png"));
  let y = 58;
  if (logo) {
    doc.image(logo, PAGE.width / 2 - 38, y, { width: 76, height: 76 });
    y += 88;
  }

  doc.font("Helvetica-Bold").fontSize(15).fillColor(NAVY);
  doc.text(env.donation.orgName.toUpperCase(), MARGIN, y, { width: CONTENT_WIDTH, align: "center" });
  y = doc.y + 14;

  doc.font("Helvetica-Bold").fontSize(26).fillColor(INK);
  doc.text("DONATION CERTIFICATE", MARGIN, y, {
    width: CONTENT_WIDTH,
    align: "center",
    characterSpacing: 1.5,
  });
  y = doc.y + 6;
  doc.moveTo(PAGE.width / 2 - 60, y).lineTo(PAGE.width / 2 + 60, y).lineWidth(2).strokeColor(GOLD).stroke();
  y += 20;

  // Number / date strip
  doc.font("Helvetica").fontSize(10).fillColor(MUTED);
  doc.text("Certificate / Donation No.", MARGIN, y);
  doc.text("Date of approval", MARGIN, y, { width: CONTENT_WIDTH, align: "right" });
  doc.font("Helvetica-Bold").fontSize(12).fillColor(INK);
  doc.text(donation.donationNo, MARGIN, y + 14);
  doc.text(formatDate(approvedAt), MARGIN, y + 14, { width: CONTENT_WIDTH, align: "right" });
  y += 44;

  // Statement
  doc.font("Helvetica").fontSize(12).fillColor(INK);
  doc.text("This is to certify that", MARGIN, y, { width: CONTENT_WIDTH, align: "center" });
  y = doc.y + 8;
  doc.font("Helvetica-Bold").fontSize(20).fillColor(NAVY);
  doc.text(donation.donor.fullName, MARGIN, y, { width: CONTENT_WIDTH, align: "center" });
  y = doc.y + 8;
  doc.font("Helvetica").fontSize(12).fillColor(INK);
  doc.text(
    `has generously donated ${rupees(donation.totalAmount)} to ${env.donation.orgName}. ` +
      "We acknowledge the receipt of this contribution with sincere gratitude.",
    MARGIN + 20,
    y,
    { width: CONTENT_WIDTH - 40, align: "center", lineGap: 3 },
  );
  y = doc.y + 22;

  // Detail rows
  const detail = (label: string, value: string) => {
    doc.font("Helvetica").fontSize(10).fillColor(MUTED).text(label, MARGIN + 10, y, { width: 170 });
    doc.font("Helvetica-Bold").fontSize(11).fillColor(INK);
    doc.text(value, MARGIN + 185, y - 1, { width: CONTENT_WIDTH - 195 });
    y = Math.max(doc.y, y + 14) + 7;
  };

  detail("Donor name (as per PAN card)", donation.donor.fullName);
  detail("Donation number", donation.donationNo);
  detail("UTR / transaction number", donation.utrNumber);
  detail("Payment status", "Payment received and verified");
  detail("Approval date", formatDate(approvedAt));
  y += 6;

  // Category table
  const tableX = MARGIN + 10;
  const tableWidth = CONTENT_WIDTH - 20;
  const amountX = tableX + tableWidth - 140;

  doc.rect(tableX, y, tableWidth, 24).fill(NAVY);
  doc.font("Helvetica-Bold").fontSize(10).fillColor("#FFFFFF");
  doc.text("Donation category", tableX + 12, y + 7, { width: tableWidth - 170 });
  doc.text("Amount", amountX, y + 7, { width: 128, align: "right" });
  y += 24;

  donation.categories.forEach((line, index) => {
    if (index % 2 === 1) doc.rect(tableX, y, tableWidth, 24).fill("#F8F8F0");
    doc.font("Helvetica").fontSize(11).fillColor(INK);
    doc.text(line.label, tableX + 12, y + 7, { width: tableWidth - 170 });
    doc.text(rupees(line.amount), amountX, y + 7, { width: 128, align: "right" });
    y += 24;
  });

  doc.moveTo(tableX, y).lineTo(tableX + tableWidth, y).lineWidth(1).strokeColor(NAVY).stroke();
  doc.font("Helvetica-Bold").fontSize(12).fillColor(NAVY);
  doc.text("Total donation", tableX + 12, y + 8, { width: tableWidth - 170 });
  doc.text(rupees(donation.totalAmount), amountX, y + 8, { width: 128, align: "right" });
  y += 34;

  doc.font("Helvetica-Oblique").fontSize(10).fillColor(MUTED);
  doc.text(amountInWords(donation.totalAmount), tableX, y, { width: tableWidth });
  y = doc.y + 30;

  // Signature (bottom-right). Falls back to a blank signing space.
  const signatureTop = Math.max(y, PAGE.height - 215);
  const sigX = PAGE.width - MARGIN - 200;
  const signature = readableFile(env.donation.signatureImagePath);

  if (signature) {
    doc.image(signature, sigX + 30, signatureTop, { fit: [140, 55], align: "center" });
  }
  const lineY = signatureTop + 62;
  doc.moveTo(sigX, lineY).lineTo(sigX + 200, lineY).lineWidth(0.8).strokeColor(INK).stroke();
  if (env.donation.signatoryName) {
    doc.font("Helvetica-Bold").fontSize(11).fillColor(INK);
    doc.text(env.donation.signatoryName, sigX, lineY + 6, { width: 200, align: "center" });
  } else {
    doc.y = lineY + 6;
  }
  doc.font("Helvetica").fontSize(9).fillColor(MUTED);
  doc.text(env.donation.signatoryTitle, sigX, doc.y + 1, { width: 200, align: "center" });
  doc.text(env.donation.orgName, sigX, doc.y + 1, { width: 200, align: "center" });

  // Footer
  doc.font("Helvetica").fontSize(8).fillColor(MUTED);
  doc.text(
    "This certificate was generated electronically after verification of the donor's payment and is valid without a physical stamp.",
    MARGIN,
    PAGE.height - 80,
    { width: CONTENT_WIDTH, align: "center", lineBreak: true },
  );
}
