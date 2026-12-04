import { Router } from "express";
import { sendOTP, userLogout, verifyOTP } from "../controllers/auth.controller";
import { getCsrfToken } from "../controllers/csrf.controller";
import { refreshUserSession } from "../controllers/session.controller";
import authMiddleware from "../middleware/auth.middleware";
import {
  otpIpRateLimit,
  otpMobileRateLimit,
  otpVerifyIpRateLimit,
  otpVerifyMobileRateLimit,
  sessionRefreshRateLimit,
} from "../middleware/rateLimit.middleware";

const router = Router();

router.get("/csrf", getCsrfToken);
router.post("/send-otp", otpIpRateLimit, otpMobileRateLimit, sendOTP);
router.post("/verify-otp", otpVerifyIpRateLimit, otpVerifyMobileRateLimit, verifyOTP);
router.post("/logout", userLogout);

// "Stay signed in" (session timeout modal).
router.post("/session/refresh", sessionRefreshRateLimit, authMiddleware, refreshUserSession);

export default router;
