/**
 * Deletes uploaded receipts that were never attached to a donation
 * (donor abandoned the form). Run daily, e.g. via cron:
 *   npx ts-node src/scripts/cleanOrphanReceipts.ts
 */
import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { connectDB } from "../config/db";
import { DONATION_RECEIPT_DIR } from "../config/paths";
import Donation from "../models/Donation";
import { receiptRelativePath } from "../services/donationStorage.service";

const MIN_AGE_MS = 24 * 60 * 60 * 1000;

async function main() {
  await connectDB();

  const used = new Set(
    (await Donation.find().select("receiptFilePath").lean()).map((d) => d.receiptFilePath),
  );
  let removed = 0;

  for (const name of await fs.promises.readdir(DONATION_RECEIPT_DIR)) {
    const file = path.join(DONATION_RECEIPT_DIR, name);
    const stats = await fs.promises.stat(file);

    if (stats.isFile() && Date.now() - stats.mtimeMs > MIN_AGE_MS && !used.has(receiptRelativePath(name))) {
      await fs.promises.unlink(file);
      removed += 1;
    }
  }

  console.log(`Removed ${removed} orphaned receipt(s).`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
