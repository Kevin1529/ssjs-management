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
  rejectUser,
} from "../controllers/admin.controller";
import { uploadProfileFile } from "../controllers/user.controller";
import { adminAuth } from "../middleware/admin.middleware";
import { adminLoginRateLimit, uploadRateLimit } from "../middleware/rateLimit.middleware";
import { uploadSingleFile } from "../middleware/upload.middleware";

const router = Router();

// Public
router.post("/login", adminLoginRateLimit, adminLogin);
router.post("/logout", adminLogout);

// Protected
router.use(adminAuth);

router.get("/pending-users", getPendingUsers);
router.get("/users/:id", getUserDetails);
router.patch("/approve/:id", approveUser);
router.patch("/reject/:id", rejectUser);
router.get("/all-users", getAllUsers);
router.post("/add-members", createMember);

// Same upload handling as members get, so an admin can attach a photo or
// documents while adding a member. POST /api/admin/upload?type=photo|document
router.post("/upload", uploadRateLimit, uploadSingleFile, uploadProfileFile);
router.get("/dashboard/stats", getDashboardStats);

export default router;
