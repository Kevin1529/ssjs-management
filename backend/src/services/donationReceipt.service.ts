import fs from "fs";
import PDFDocument from "pdfkit";
import { GUJARATI_FONT_WOFF_BASE64 } from "../assets/gujaratiFont";
import { ORG_LOGO_PNG_BASE64 } from "../assets/orgLogo";
import { env } from "../config/env";
import type { IDonation } from "../models/Donation";
import { amountInWords } from "../utils/amountInWords";

const NAVY = "#1B2268";
const INK = "#20264F";
const MUTED = "#6B7280";
const RULE = "#D9D9CC";
const ZEBRA = "#F8F8F0";

const GUJARATI_FONT = "NotoSansGujarati";
/** A run of Gujarati letters (with spaces between words); everything else is Latin. */
const GUJARATI_RUN = /([\u0A80-\u0AFF\u200C\u200D]+(?:[ ]+[\u0A80-\u0AFF\u200C\u200D]+)*)/;

/**
 * Draws text that may mix Latin and Gujarati on one line. The Gujarati font has no Latin
 * glyphs (not even brackets or "/"), so each run goes to the font that has it. Runs are
 * placed one after another by measured width.
 */
function drawMixed(
  doc: PDFKit.PDFDocument,
  text: string,
  x: number,
  y: number,
  options: { size: number; color: string; latinFont?: string },
) {
  let cursor = x;
  text
    .split(GUJARATI_RUN)
    .filter((part) => part !== "")
    .forEach((part) => {
      const gujarati = /[\u0A80-\u0AFF]/.test(part);
      doc
        .font(gujarati ? GUJARATI_FONT : (options.latinFont ?? "Helvetica"))
        .fontSize(options.size)
        .fillColor(options.color);
      doc.text(part, cursor, y, { lineBreak: false });
      cursor += doc.widthOfString(part);
    });
}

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

    doc.registerFont(GUJARATI_FONT, Buffer.from(GUJARATI_FONT_WOFF_BASE64, "base64"));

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

  // ---- Layout budget ----------------------------------------------------
  // The receipt must stay on ONE page however many categories were donated to. The
  // rows share whatever vertical space is left once the fixed blocks below the
  // table (total, amount in words, payment details, signature) are reserved.
  const PAGE_BOTTOM = PAGE.height - 46; // footer sits just above the page border
  const HEADER_H = 26;
  const count = donation.categories.length;
  const hasGu = (line: { labelGu?: string }) => Boolean(line.labelGu);
  const sumHeights = (heightOf: (line: { labelGu?: string }) => number) =>
    donation.categories.reduce((sum, line) => sum + heightOf(line), 0);

  // Three densities, picked by how much room the donation's lines need:
  //  roomy   - two-line rows (English, Gujarati beneath), spacious payment box, signature pinned low
  //  stacked - two-line rows, tighter rows and a one-row payment box
  //  dense   - one line per category ("English (ગુજરાતી)") sized to fill what is left
  const roomyRow = (line: { labelGu?: string }) => (hasGu(line) ? 38 : 26);
  const stackedRow = (line: { labelGu?: string }) => (hasGu(line) ? 32 : 22);
  const ROOMY_BELOW = 34 + 32 + 18 + 96 + 24 + 100; // total, words, payment box, signature
  const COMPACT_BELOW = 26 + 30 + 52 + 12 + 100;

  const mode: "roomy" | "stacked" | "dense" =
    y + HEADER_H + sumHeights(roomyRow) + ROOMY_BELOW <= PAGE_BOTTOM - 26
      ? "roomy"
      : y + HEADER_H + sumHeights(stackedRow) + COMPACT_BELOW <= PAGE_BOTTOM
        ? "stacked"
        : "dense";
  const roomy = mode === "roomy";
  const twoLine = mode !== "dense";

  const denseRowH = Math.max(
    11,
    Math.min(21, (PAGE_BOTTOM - y - HEADER_H - COMPACT_BELOW) / Math.max(donation.categories.length, 1)),
  );
  const rowFont = roomy ? 11 : mode === "stacked" ? 9.5 : Math.max(6.5, Math.min(9.5, denseRowH * 0.5));
  const stackGuSize = roomy ? 9.5 : 8.5;
  const stackGap = roomy ? 15 : 12;
  const rowHeight = (line: { labelGu?: string }) =>
    roomy ? roomyRow(line) : mode === "stacked" ? stackedRow(line) : denseRowH;

  // ---- Items table ------------------------------------------------------
  const colNo = MARGIN + 8;
  const colName = MARGIN + 44;
  const colAmount = MARGIN + WIDTH - 130;
  const nameWidth = WIDTH - 190;

  doc.rect(MARGIN, y, WIDTH, HEADER_H).fill(NAVY);
  doc.font("Helvetica-Bold").fontSize(10).fillColor("#FFFFFF");
  doc.text("S.No", colNo, y + 8, { width: 34 });
  doc.text("Particulars (donation towards)", colName, y + 8, { width: nameWidth });
  doc.text("Amount", colAmount, y + 8, { width: 122, align: "right" });
  y += HEADER_H;

  donation.categories.forEach((line, index) => {
    const h = rowHeight(line);
    if (index % 2 === 1) doc.rect(MARGIN, y, WIDTH, h).fill(ZEBRA);
    const textY = mode === "dense" ? y + (h - rowFont) / 2 - 1 : y + (roomy ? 8 : 5);

    doc.font("Helvetica").fontSize(rowFont).fillColor(INK);
    doc.text(String(index + 1), colNo, textY, { width: 34, lineBreak: false });

    if (twoLine) {
      // English on the first line, Gujarati beneath it.
      doc.text(line.label, colName, textY, { width: nameWidth });
      if (line.labelGu) {
        drawMixed(doc, line.labelGu, colName, textY + stackGap, { size: stackGuSize, color: MUTED });
      }
    } else {
      // Dense: "English (ગુજરાતી)" on one line.
      const combined = line.labelGu ? `${line.label} (${line.labelGu})` : line.label;
      drawMixed(doc, combined, colName, textY, { size: rowFont, color: INK });
    }

    doc.font("Helvetica").fontSize(rowFont).fillColor(INK);
    doc.text(rupees(line.amount), colAmount, textY, { width: 122, align: "right", lineBreak: false });
    y += h;
  });

  doc.moveTo(MARGIN, y).lineTo(MARGIN + WIDTH, y).lineWidth(1).strokeColor(NAVY).stroke();
  doc.font("Helvetica-Bold").fontSize(12).fillColor(NAVY);
  doc.text("Total received", colName, y + (roomy ? 9 : 6), { width: nameWidth });
  doc.text(rupees(donation.totalAmount), colAmount, y + (roomy ? 9 : 6), { width: 122, align: "right" });
  y += roomy ? 34 : 26;

  doc.font("Helvetica-Oblique").fontSize(roomy ? 10 : 9).fillColor(INK);
  doc.text(`Amount in words: ${amountInWords(donation.totalAmount)}`, MARGIN, y, { width: WIDTH });
  y = doc.y + (roomy ? 18 : 10);

  // ---- Payment details --------------------------------------------------
  const boxH = roomy ? 96 : 52;
  doc.roundedRect(MARGIN, y, WIDTH, boxH, 4).lineWidth(0.8).strokeColor(RULE).stroke();

  const cell = (label: string, value: string, column: number, row: number) => {
    if (roomy) {
      const x = MARGIN + 12 + column * (WIDTH / 2);
      const top = y + 30 + row * 32;
      doc.font("Helvetica").fontSize(9).fillColor(MUTED).text(label, x, top, { width: WIDTH / 2 - 24 });
      doc.font("Helvetica-Bold").fontSize(10).fillColor(INK).text(value, x, top + 11, { width: WIDTH / 2 - 24 });
    } else {
      // One row of four columns.
      const colW = (WIDTH - 24) / 4;
      const x = MARGIN + 12 + column * colW;
      doc.font("Helvetica").fontSize(8).fillColor(MUTED).text(label, x, y + 9, { width: colW - 8 });
      doc.font("Helvetica-Bold").fontSize(9).fillColor(INK).text(value, x, y + 21, { width: colW - 8 });
    }
  };
  if (roomy) {
    doc.font("Helvetica-Bold").fontSize(10).fillColor(NAVY).text("Payment details", MARGIN + 12, y + 10);
  }
  cell("Mode of payment", "Bank transfer / UPI", 0, 0);
  cell("UTR / transaction no.", donation.utrNumber, roomy ? 1 : 1, 0);
  cell("Payment status", "Received and verified", roomy ? 0 : 2, roomy ? 1 : 0);
  cell("Verified on", formatDate(approvedAt), roomy ? 1 : 3, roomy ? 1 : 0);
  y += boxH + (roomy ? 24 : 12);

  // ---- Signature --------------------------------------------------------
  // Roomy: pinned near the bottom. Dense: directly under the content, so it can
  // never fall onto a second page.
  const sigTop = roomy ? Math.max(y, PAGE.height - 230) : y;
  const sigX = MARGIN + WIDTH - 200;
  const signature = loadSignature();
  const sigImageH = roomy ? 52 : 38;
  if (signature) doc.image(signature, sigX + 30, sigTop, { fit: [140, sigImageH], align: "center" });

  const lineY = sigTop + sigImageH + 6;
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
    PAGE.height - 62,
    { width: WIDTH, align: "center", lineBreak: false },
  );
}
