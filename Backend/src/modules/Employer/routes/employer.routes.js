import express from "express";
import {
  createEmployerController,
  getEmployersController,
  getEmployerByIdController,
  updateEmployerController,
  updateEmployerStatusController,
  deleteEmployerController,
  getEmployerStatsController,
  exportEmployersCsvController,
} from "../controllers/employer.controller.js";
import {
  validateCreateEmployer,
  validateUpdateEmployer,
  validateUpdateEmployerStatus,
  validateEmployerParams,
  validateEmployerQuery,
} from "../validations/employer.validation.js";
import { authMiddleware } from "../../../middlewares/auth.middleware.js";
import { adminMiddleware } from "../../../middlewares/admin.middleware.js";
import { requireExportCsvPermission } from "../../../middlewares/sub-admin-access.middleware.js";

const router = express.Router();

router.use(authMiddleware); // Apply authentication middleware to all routes
/**
 * @swagger
 * components:
 *   schemas:
 *     Employer:
 *       type: object
 *       required:
 *         - companyName
 *         - companyEmail
 *         - industry
 *         - companySize
 *         - contactPerson
 *         - address
 *       properties:
 *         id:
 *           type: string
 *           example: "64f1a2b3c4d5e6f7a8b9c0d1"
 *         companyName:
 *           type: string
 *           example: "TechCorp Global"
 *         companyEmail:
 *           type: string
 *           example: "official@techcorp.com"
 *         website:
 *           type: string
 *           example: "https://www.techcorp.com"
 *         industry:
 *           type: string
 *           example: "Information Technology"
 *         companySize:
 *           type: string
 *           example: "51-200"
 *         description:
 *           type: string
 *           example: "Leading provider of software solutions."
 *         logo:
 *           type: string
 *           example: "https://cdn.hireshala.com/logos/techcorp.png"
 *         contactPerson:
 *           type: object
 *           properties:
 *             fullName:
 *               type: string
 *               example: "John Doe"
 *             designation:
 *               type: string
 *               example: "HR Director"
 *             workEmail:
 *               type: string
 *               example: "johndoe@techcorp.com"
 *             phoneCode:
 *               type: string
 *               example: "+91"
 *             phoneNumber:
 *               type: string
 *               example: "9876543210"
 *         address:
 *           type: object
 *           properties:
 *             addressLine1:
 *               type: string
 *               example: "123 Innovation Way"
 *             addressLine2:
 *               type: string
 *               example: "Suite 400"
 *             country:
 *               type: string
 *               example: "India"
 *             state:
 *               type: string
 *               example: "Karnataka"
 *             city:
 *               type: string
 *               example: "Bengaluru"
 *             pinCode:
 *               type: string
 *               example: "560001"
 *         accountSettings:
 *           type: object
 *           properties:
 *             sendWelcomeEmail:
 *               type: boolean
 *               example: true
 *             accountStatus:
 *               type: boolean
 *               example: true
 *         status:
 *           type: string
 *           enum: [ACTIVE, INACTIVE, PENDING, UNDER_REVIEW, REJECTED, SUSPENDED]
 *           example: "ACTIVE"
 */

/**
 * @swagger
 * /api/v1/admin/dashboard/employers/stats:
 *   get:
 *     summary: Get Employer Management dashboard statistics
 *     tags:
 *       - Admin - Employer Management
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Statistics fetched successfully
 */
router.get("/stats", getEmployerStatsController);

/**
 * @swagger
 * /api/v1/admin/dashboard/employers/export:
 *   get:
 *     summary: Export Employers as CSV
 *     tags:
 *       - Admin - Employer Management
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: industry
 *         schema:
 *           type: string
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: CSV file generated successfully
 */
router.get("/export", adminMiddleware, requireExportCsvPermission, validateEmployerQuery, exportEmployersCsvController);

/**
 * @swagger
 * /api/v1/admin/dashboard/employers:
 *   post:
 *     summary: Create a new Employer
 *     tags:
 *       - Admin - Employer Management
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Employer'
 *     responses:
 *       201:
 *         description: Employer created successfully
 *       400:
 *         description: Validation error or email exists
 *   get:
 *     summary: Get paginated list of Employers
 *     tags:
 *       - Admin - Employer Management
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: industry
 *         schema:
 *           type: string
 *       - in: query
 *         name: companySize
 *         schema:
 *           type: string
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of employers retrieved successfully
 */
router.route("/")
  .post(validateCreateEmployer, createEmployerController)
  .get(validateEmployerQuery, getEmployersController);

/**
 * @swagger
 * /api/v1/admin/dashboard/employers/{id}:
 *   get:
 *     summary: Get Employer details by ID
 *     tags:
 *       - Admin - Employer Management
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Employer details fetched
 *       404:
 *         description: Employer not found
 *   put:
 *     summary: Update Employer details
 *     tags:
 *       - Admin - Employer Management
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               companyName:
 *                 type: string
 *                 example: "TechCorp Global"
 *               companyEmail:
 *                 type: string
 *                 example: "official@techcorp.com"
 *               website:
 *                 type: string
 *                 example: "https://www.techcorp.com"
 *               industry:
 *                 type: string
 *                 example: "Information Technology"
 *               companySize:
 *                 type: string
 *                 example: "51-200"
 *               description:
 *                 type: string
 *                 example: "Leading provider of software solutions."
 *               logo:
 *                 type: string
 *                 example: "https://cdn.hireshala.com/logos/techcorp.png"
 *               contactPerson:
 *                 type: object
 *                 properties:
 *                   fullName:
 *                     type: string
 *                     example: "John Doe"
 *                   designation:
 *                     type: string
 *                     example: "HR Director"
 *                   workEmail:
 *                     type: string
 *                     example: "johndoe@techcorp.com"
 *                   phoneCode:
 *                     type: string
 *                     example: "+91"
 *                   phoneNumber:
 *                     type: string
 *                     example: "9876543210"
 *               address:
 *                 type: object
 *                 properties:
 *                   addressLine1:
 *                     type: string
 *                     example: "123 Innovation Way"
 *                   addressLine2:
 *                     type: string
 *                     example: "Suite 400"
 *                   country:
 *                     type: string
 *                     example: "India"
 *                   state:
 *                     type: string
 *                     example: "Karnataka"
 *                   city:
 *                     type: string
 *                     example: "Bengaluru"
 *                   pinCode:
 *                     type: string
 *                     example: "560001"
 *     responses:
 *       200:
 *         description: Employer updated successfully
 *       400:
 *         description: Validation error
 *       404:
 *         description: Employer not found
 *   delete:
 *     summary: Delete Employer
 *     tags:
 *       - Admin - Employer Management
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Employer deleted successfully
 *       404:
 *         description: Employer not found
 */
router.route("/:id")
  .get(validateEmployerParams, getEmployerByIdController)
  .put(validateEmployerParams, validateUpdateEmployer, updateEmployerController)
  .delete(validateEmployerParams, deleteEmployerController);

/**
 * @swagger
 * /api/v1/admin/dashboard/employers/{id}/status:
 *   patch:
 *     summary: Update Employer status or active toggle
 *     tags:
 *       - Admin - Employer Management
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               accountStatus:
 *                 type: boolean
 *               status:
 *                 type: string
 *                 enum: [ACTIVE, INACTIVE, PENDING, UNDER_REVIEW, REJECTED, SUSPENDED]
 *     responses:
 *       200:
 *         description: Status updated successfully
 */
router.patch("/:id/status", validateEmployerParams, validateUpdateEmployerStatus, updateEmployerStatusController);

export default router;