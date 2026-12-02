import { Router } from "express";
import adminRoutes from "./admin.routes";
import authRoutes from "./auth.routes";
import donationRoutes from "./donation.routes";
import userRoutes from "./user.routes";

const router = Router();

router.get("/health", (_req, res) => {
  res.status(200).json({ success: true, message: "Backend is running" });
});

router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/donations", donationRoutes);
router.use("/admin", adminRoutes);

export default router;
