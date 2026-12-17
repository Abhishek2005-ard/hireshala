import express from "express";
import {
  getAllSubscriptionsController,
  getSubscriptionByIdController,
  createSubscriptionController,
  updateSubscriptionController,
  deleteSubscriptionController,
  getSubscriptionStatsController,
} from "../controllers/subscription-management.controller.js";
import { authMiddleware } from "../../../../middlewares/auth.middleware.js";
import { adminMiddleware } from "../../../../middlewares/admin.middleware.js";
import { validateSubscriptionsQuery } from "../validations/subscription-management.validation.js";

const router = express.Router();

router.use(authMiddleware, adminMiddleware);

router.get("/stats", getSubscriptionStatsController);
router.get("/", validateSubscriptionsQuery, getAllSubscriptionsController);
router.post("/", createSubscriptionController);
router.get("/:id", getSubscriptionByIdController);
router.patch("/:id", updateSubscriptionController);
router.put("/:id", updateSubscriptionController);
router.delete("/:id", deleteSubscriptionController);

export default router;
