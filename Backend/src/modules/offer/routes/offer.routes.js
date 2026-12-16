import express from "express";

import { authMiddleware } from "../../../middlewares/auth.middleware.js";
import {
  downloadOfferPdfController, exportOffersCsvController,
  getRecruiterOfferByIdController, getRecruiterOfferStatsController,
  listRecruiterOffersController, sendOfferController,
  sendOfferReminderController, updateOfferStatusController,
} from "../controllers/offer.controller.js";

import { requireRecruiterOfferAccess } from "../permissions/offer.permissions.js";

import {
  validateOfferParams, validateOfferQuery,
  validateSendOfferBody,
  validateSendOfferParams,validateUpdateOfferStatusBody,
} from "../validations/offer.validation.js";

const router = express.Router();

router.use(authMiddleware, requireRecruiterOfferAccess);

/**
 * @swagger
 * tags:
 *   name: Offers
 *   description: Recruiter offer creation, email delivery, filtering, exports, and reminders
 *
 * components:
 *   schemas:
 *     Offer:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *           example: 66a7f746e4e11f001d9f4b70
 *         offerType:
 *           type: string
 *           enum: [JOB, INTERNSHIP]
 *         candidateId:
 *           type: string
 *         candidateName:
 *           type: string
 *           example: Rohit Sharma
 *         candidateEmail:
 *           type: string
 *           format: email
 *           example: rohit.sharma@gmail.com
 *         role:
 *           type: string
 *           example: Senior Frontend Developer (React)
 *         department:
 *           type: string
 *           example: Engineering
 *         compensation:
 *           type: number
 *           example: 1500000
 *         compensationType:
 *           type: string
 *           enum: [LPA, MONTHLY]
 *         displayCompensation:
 *           type: string
 *           readOnly: true
 *           example: INR 15,00,000 LPA
 *         targetDoj:
 *           type: string
 *           example: 2026-07-01
 *         status:
 *           type: string
 *           enum: [UNDER_REVIEW, ON_HOLD, ACCEPTED, REJECTED]
 *         emailSentAt:
 *           type: string
 *           format: date-time
 *           nullable: true
 *         reminderSentAt:
 *           type: string
 *           format: date-time
 *           nullable: true
 *     SendOfferRequest:
 *       type: object
 *       required: [offerType, targetDoj]
 *       properties:
 *         offerType:
 *           type: string
 *           enum: [JOB, INTERNSHIP]
 *         jobId:
 *           type: string
 *           nullable: true
 *           example: "507f1f77bcf86cd799439011"
 *         internshipId:
 *           type: string
 *           nullable: true
 *           example: "507f1f77bcf86cd799439012"
 *         candidateName:
 *           type: string
 *           example: Rohit Sharma
 *         candidateEmail:
 *           type: string
 *           format: email
 *           example: rohit.sharma@gmail.com
 *         role:
 *           type: string
 *           example: Senior Frontend Developer (React)
 *         department:
 *           type: string
 *           example: Engineering
 *         compensation:
 *           type: number
 *           example: 1500000
 *         compensationType:
 *           type: string
 *           enum: [LPA, MONTHLY]
 *         targetDoj:
 *           type: string
 *           format: date
 *           example: 2026-07-01
 *         companyName:
 *           type: string
 *           example: TechNova Solutions
 *         sendEmail:
 *           type: boolean
 *           default: true
 *         deliverEmail:
 *           type: boolean
 *           default: true
 *           description: Optional compatibility flag. Unless explicitly false, sendEmail delivers through the configured mailer. emailSentAt is set only after the configured mailer accepts the candidate recipient.
 *         emailSubject:
 *           type: string
 *     UpdateOfferStatusRequest:
 *       type: object
 *       required: [status]
 *       properties:
 *         status:
 *           type: string
 *           enum: [UNDER_REVIEW, ON_HOLD, ACCEPTED, REJECTED]
 *         reason:
 *           type: string
 *           example: Waiting for internal approval
 */

/**
 * @swagger
 * /api/v1/offers:
 *   get:
 *     summary: List recruiter offers and shortlisted/interview-scheduled candidates awaiting an offer
 *     tags: [Offers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search candidate name, email, role, or department
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [UNDER_REVIEW, ON_HOLD, ACCEPTED, REJECTED]
 *       - in: query
 *         name: offerType
 *         schema:
 *           type: string
 *           enum: [JOB, INTERNSHIP]
 *       - in: query
 *         name: filter
 *         schema:
 *           type: string
 *         description: UI shortcut filter such as Jobs, Internships, Accepted, or On Hold
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [createdAt, candidateName, role, department, compensation, targetDoj, status]
 *           default: createdAt
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *     responses:
 *       200:
 *         description: Offers and UI draft rows fetched successfully. Draft rows have isOfferDraft=true and use candidateId with the send-offer endpoint.
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Recruiter access required
 */
router.get("/", validateOfferQuery, listRecruiterOffersController);

/**
 * @swagger
 * /api/v1/offers/stats:
 *   get:
 *     summary: Get recruiter offer dashboard stats
 *     tags: [Offers]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Offer stats fetched successfully
 */
router.get("/stats", getRecruiterOfferStatsController);

/**
 * @swagger
 * /api/v1/offers/export:
 *   get:
 *     summary: Export recruiter offers as CSV
 *     tags: [Offers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [UNDER_REVIEW, ON_HOLD, ACCEPTED, REJECTED]
 *       - in: query
 *         name: offerType
 *         schema:
 *           type: string
 *           enum: [JOB, INTERNSHIP]
 *     responses:
 *       200:
 *         description: CSV file generated successfully
 *         content:
 *           text/csv:
 *             schema:
 *               type: string
 */
router.get("/export", validateOfferQuery, exportOffersCsvController);

/**
 * @swagger
 * /api/v1/offers/{offerId}:
 *   get:
 *     summary: Get offer detail
 *     tags: [Offers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: offerId
 *         required: true
 *         schema:
 *           type: string
 *         description: MongoDB offer id
 *     responses:
 *       200:
 *         description: Offer fetched successfully
 *       404:
 *         description: Offer not found
 */
router.get("/:offerId", validateOfferParams, getRecruiterOfferByIdController);

/**
 * @swagger
 * /api/v1/offers/{offerId}/pdf:
 *   get:
 *     summary: Download offer letter PDF
 *     tags: [Offers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: offerId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: PDF generated successfully
 *         content:
 *           application/pdf:
 *             schema:
 *               type: string
 *               format: binary
 *       404:
 *         description: Offer not found
 */
router.get("/:offerId/pdf", validateOfferParams, downloadOfferPdfController);

/**
 * @swagger
 * /api/v1/offers/candidates/{candidateId}/send:
 *   post:
 *     summary: Create an offer and optionally deliver the offer email
 *     tags: [Offers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: candidateId
 *         required: true
 *         schema:
 *           type: string
 *         description: Candidate user/profile id
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SendOfferRequest'
 *     responses:
 *       201:
 *         description: Offer processed successfully
 *       400:
 *         description: Validation failed
 *       409:
 *         description: Offer already exists for this candidate and posting
 */
router.post("/candidates/:candidateId/send", validateSendOfferParams, validateSendOfferBody, sendOfferController);

/**
 * @swagger
 * /api/v1/offers/{offerId}/status:
 *   patch:
 *     summary: Update offer status
  *     description: Update the offer lifecycle status.
 *     tags: [Offers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: offerId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateOfferStatusRequest'
 *     responses:
 *       200:
 *         description: Offer status updated successfully
 *       404:
 *         description: Offer not found
 */
router.patch("/:offerId/status", validateOfferParams, validateUpdateOfferStatusBody, updateOfferStatusController);

/**
 * @swagger
 * /api/v1/offers/{offerId}/reminder:
 *   post:
 *     summary: Send offer reminder by WhatsApp and email
 *     tags: [Offers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: offerId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Offer reminder sent successfully
 *       404:
 *         description: Offer not found
 */
router.post("/:offerId/reminder", validateOfferParams, sendOfferReminderController);

export default router;
