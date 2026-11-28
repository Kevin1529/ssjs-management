import { Router } from "express";
import {
  createProfile,
  getMyProfile,
  updateApprovedProfile,
  uploadProfileFile,
} from "../controllers/user.controller";
import authMiddleware from "../middleware/auth.middleware";
import { uploadRateLimit } from "../middleware/rateLimit.middleware";
import { uploadSingleFile } from "../middleware/upload.middleware";

const router = Router();

router.use(authMiddleware);

router.post("/create-profile", createProfile);
router.get("/my-profile", getMyProfile);
router.patch("/update-profile", updateApprovedProfile);

// Upload one profile photo or document.
// POST /api/users/upload?type=photo  |  POST /api/users/upload?type=document
router.post("/upload", uploadRateLimit, uploadSingleFile, uploadProfileFile);

export default router;
