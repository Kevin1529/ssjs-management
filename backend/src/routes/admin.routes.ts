import { refreshAdminSession } from "../controllers/session.controller";
import { Router } from "express";
import {
  adminLogin,
  adminLogout,
  approveUser,
  createMember,
  getAllUsers,
  getDashboardStats,
  getPendingUsers,
  getUserDetails,
  updateMemberMobileNumber,
  rejectUser,
} from "../controllers/admin.controller";
import {
  adminApproveDonation,
  adminCreateCategory,
  adminDeleteCategory,
  adminListCategories,
  adminUpdateCategory,
  adminDownloadDonationReceipt,
  adminDownloadReceipt,
  adminGetDonation,
  adminListDonations,
  adminRejectDonation,
  adminResendDonationReceipt,
} from "../controllers/donation.controller";
import { uploadProfileFile } from "../controllers/user.controller";
import { adminAuth } from "../middleware/admin.middleware";
import {
  adminLoginRateLimit,
  sessionRefreshRateLimit,
  uploadRateLimit,
} from "../middleware/rateLimit.middleware";
import { uploadSingleFile } from "../middleware/upload.middleware";

const router = Router();

// Public
router.post("/login", adminLoginRateLimit, adminLogin);
router.post("/logout", adminLogout);

// Protected
router.use(adminAuth);

// "Stay signed in" (session timeout modal).
router.post("/session/refresh", sessionRefreshRateLimit, refreshAdminSession);

router.get("/pending-users", getPendingUsers);
router.get("/users/:id", getUserDetails);
router.patch("/users/:id/update-mobile-number", updateMemberMobileNumber);
router.patch("/approve/:id", approveUser);
router.patch("/reject/:id", rejectUser);
router.get("/all-users", getAllUsers);
router.post("/add-members", createMember);

// Same upload handling as members get, so an admin can attach a photo or
// documents while adding a member. POST /api/admin/upload?type=photo|document
router.post("/upload", uploadRateLimit, uploadSingleFile, uploadProfileFile);
router.get("/dashboard/stats", getDashboardStats);

// Donation management (admin session required by adminAuth above).
router.get("/donations", adminListDonations);
router.get("/donations/:id", adminGetDonation);
router.get("/donations/:id/receipt", adminDownloadReceipt);
router.get("/donations/:id/donation-receipt", adminDownloadDonationReceipt);
router.patch("/donations/:id/approve", adminApproveDonation);
router.patch("/donations/:id/reject", adminRejectDonation);
router.post("/donations/:id/resend-receipt", adminResendDonationReceipt);

// Donation categories (shown on the donate form).
router.get("/donation-categories", adminListCategories);
router.post("/donation-categories", adminCreateCategory);
router.patch("/donation-categories/:id", adminUpdateCategory);
router.delete("/donation-categories/:id", adminDeleteCategory);

export default router;
