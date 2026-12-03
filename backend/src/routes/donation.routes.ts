import { Router } from "express";
import { getConfig, getPaymentQr, submitDonation, uploadReceipt } from "../controllers/donation.controller";
import { uploadReceiptFile } from "../middleware/donationUpload.middleware";
import {
  donationSubmitRateLimit,
  donationUploadRateLimit,
} from "../middleware/rateLimit.middleware";

const router = Router();

// Public: anyone can donate without an account. CSRF (global) and rate limits protect writes.
router.get("/config", getConfig);
router.get("/payment-qr", getPaymentQr);
router.post("/receipt", donationUploadRateLimit, uploadReceiptFile, uploadReceipt);
router.post("/", donationSubmitRateLimit, submitDonation);

export default router;
