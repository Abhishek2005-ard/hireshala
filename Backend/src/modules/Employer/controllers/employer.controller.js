import asyncHandler from "../../../utils/asyncHandler.util.js";
import ApiResponse from "../../../utils/apiResponse.util.js";
import { sanitizeCsvCell } from "../../admin/reports/exporters/csv.exporter.js";
import {
  createEmployerService,
  getEmployersService,
  getEmployerByIdService,
  updateEmployerService,
  updateEmployerStatusService,
  deleteEmployerService,
  getEmployerStatsService,
  exportEmployersService,
} from "../services/employer.service.js";

/**
 * Create a new Employer
 * POST /api/v1/employers or /api/v1/admin/employers
 */
export const createEmployerController = asyncHandler(async (req, res) => {
  const payload = req.validatedBody || req.body;
  const employer = await createEmployerService(payload, req.user);

  return res
    .status(201)
    .json(new ApiResponse(201, employer, "Employer created successfully"));
});

/**
 * Get paginated list of Employers
 * GET /api/v1/employers or /api/v1/admin/employers
 */
export const getEmployersController = asyncHandler(async (req, res) => {
  const queryParams = req.validatedQuery || req.query;
  const result = await getEmployersService(queryParams);

  return res
    .status(200)
    .json(new ApiResponse(200, result, "Employers fetched successfully"));
});

/**
 * Get single Employer by ID
 * GET /api/v1/employers/:id or /api/v1/admin/employers/:id
 */
export const getEmployerByIdController = asyncHandler(async (req, res) => {
  const { id } = req.validatedParams || req.params;
  const employer = await getEmployerByIdService(id);

  return res
    .status(200)
    .json(new ApiResponse(200, employer, "Employer details fetched successfully"));
});

/**
 * Update Employer details
 * PUT /api/v1/employers/:id or /api/v1/admin/employers/:id
 */
export const updateEmployerController = asyncHandler(async (req, res) => {
  const { id } = req.validatedParams || req.params;
  const payload = req.validatedBody || req.body;

  const employer = await updateEmployerService(id, payload);

  return res
    .status(200)
    .json(new ApiResponse(200, employer, "Employer updated successfully"));
});

/**
 * Update Employer account status / global status
 * PATCH /api/v1/employers/:id/status or /api/v1/admin/employers/:id/status
 */
export const updateEmployerStatusController = asyncHandler(async (req, res) => {
  const { id } = req.validatedParams || req.params;
  const payload = req.validatedBody || req.body;

  const employer = await updateEmployerStatusService(id, payload);

  return res
    .status(200)
    .json(new ApiResponse(200, employer, "Employer status updated successfully"));
});

/**
 * Delete Employer
 * DELETE /api/v1/employers/:id or /api/v1/admin/employers/:id
 */
export const deleteEmployerController = asyncHandler(async (req, res) => {
  const { id } = req.validatedParams || req.params;
  const result = await deleteEmployerService(id);

  return res
    .status(200)
    .json(new ApiResponse(200, result, "Employer deleted successfully"));
});

/**
 * Get Employer Management Dashboard Statistics
 * GET /api/v1/employers/stats or /api/v1/admin/employers/stats
 */
export const getEmployerStatsController = asyncHandler(async (req, res) => {
  const stats = await getEmployerStatsService();

  return res
    .status(200)
    .json(new ApiResponse(200, stats, "Employer statistics fetched successfully"));
});

/**
 * Export Employers CSV
 * GET /api/v1/employers/export or /api/v1/admin/employers/export
 */
export const exportEmployersCsvController = asyncHandler(async (req, res) => {
  const queryParams = req.validatedQuery || req.query;
  const employers = await exportEmployersService(queryParams);

  const csvRows = [];

  // Header
  csvRows.push(
    [
      "S.No",
      "Company Name",
      "Company Email",
      "Industry",
      "Company Size",
      "Contact Person",
      "Contact Email",
      "Contact Phone",
      "City",
      "Country",
      "Status",
      "Account Active",
      "Created At",
    ].join(",")
  );

  // Rows
  employers.forEach((emp, index) => {
    const row = [
      index + 1,
      emp.companyName || "",
      emp.companyEmail || "",
      emp.industry || "",
      emp.companySize || "",
      emp.contactPerson?.fullName || "",
      emp.contactPerson?.workEmail || "",
      `${emp.contactPerson?.phoneCode || ""} ${emp.contactPerson?.phoneNumber || ""}`.trim(),
      emp.address?.city || "",
      emp.address?.country || "",
      emp.status || "",
      emp.accountSettings?.accountStatus ? "Active" : "Inactive",
      emp.createdAt ? new Date(emp.createdAt).toISOString() : "",
    ];

    const escapedRow = row.map((val) => `"${sanitizeCsvCell(val).replaceAll('"', '""')}"`);
    csvRows.push(escapedRow.join(","));
  });

  const csvContent = csvRows.join("\n");

  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", 'attachment; filename="employers_export.csv"');

  return res.status(200).send(csvContent);
});
