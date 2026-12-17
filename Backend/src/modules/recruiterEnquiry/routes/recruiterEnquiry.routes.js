import { Router } from "express";

// import { authMiddleware } from "../../../middlewares/auth.middleware.js";
// import { recruiterOnly } from "../permissions/recruiterEnquiry.permissions.js";

import { createRecruiterEnquiryController } from "../controllers/recruiterEnquiry.controller.js";

import { validateCreateRecruiterEnquiry } from "../validations/recruiterEnquiry.validation.js";
import { recruiterEnquiryRateLimiter } from "../../../middlewares/rateLimiter.middleware.js";

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Recruiter Enquiry
 *   description: Recruiter Enquiry APIs
 */

/**
 * @swagger
 * /api/v1/recruiter-enquiry:
 *   post:
 *     summary: Submit a recruiter enquiry to HireShala Admin
 *     tags: [Recruiter Enquiry]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - recruiterFullName
 *               - designation
 *               - companyName
 *               - contactNumber
 *               - officialEmail
 *             properties:
 *               recruiterFullName:
 *                 type: string
 *                 example: Yash Yadav
 *               designation:
 *                 type: string
 *                 example: HR Manager
 *               companyName:
 *                 type: string
 *                 example: HireShala Technologies
 *               contactNumber:
 *                 type: string
 *                 example: "9876543210"
 *               officialEmail:
 *                 type: string
 *                 format: email
 *                 example: hr@hireshala.com
 *     responses:
 *       201:
 *         description: Recruiter enquiry submitted successfully and notification sent to admin
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Unauthorized
 */

router.post(
  "/",
  recruiterEnquiryRateLimiter,
  // authMiddleware,
  // recruiterOnly,
  validateCreateRecruiterEnquiry,
  createRecruiterEnquiryController,
);

export default router;


// "Recruiter Enquiry module complete hai. Enquiry MongoDB me save ho rahi hai aur email sending 
// integration bhi implement hai. Filhaal SMTP mailer configured nahi hai, isliye emails send hone
//  ki jagah log ho rahi hain. SMTP credentials configure hote hi email sending automatically kaam karegi."