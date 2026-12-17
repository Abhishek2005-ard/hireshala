import express from "express";
import {
  getAllPartnersController,
  getPartnerByIdController,
  createPartnerController,
  updatePartnerController,
  toggleVisibilityController,
  deletePartnerController,
  getPartnerStatsController,
} from "../controllers/industry-partner-management.controller.js";
import { authMiddleware } from "../../../../middlewares/auth.middleware.js";
import { adminMiddleware } from "../../../../middlewares/admin.middleware.js";
import { validatePartnersQuery } from "../validations/industry-partner-management.validation.js";

const router = express.Router();

router.use(authMiddleware, adminMiddleware);

router.get("/stats", getPartnerStatsController);
router.get("/", validatePartnersQuery, getAllPartnersController);
router.post("/", createPartnerController);
router.get("/:id", getPartnerByIdController);
router.patch("/:id/visibility", toggleVisibilityController);
router.put("/:id/visibility", toggleVisibilityController);
router.patch("/:id", updatePartnerController);
router.put("/:id", updatePartnerController);
router.delete("/:id", deletePartnerController);

export default router;
