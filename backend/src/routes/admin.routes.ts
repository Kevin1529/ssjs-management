import { Router } from "express";
import {
  adminLogin,
  adminLogout,
  approveUser,
  getAllUsers,
  getDashboardStats,
  getPendingUsers,
  getUserDetails,
  rejectUser,
} from "../controllers/admin.controller";
import { adminAuth } from "../middleware/admin.middleware";
import { adminLoginRateLimit } from "../middleware/rateLimit.middleware";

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
router.get("/dashboard/stats", getDashboardStats);

export default router;
