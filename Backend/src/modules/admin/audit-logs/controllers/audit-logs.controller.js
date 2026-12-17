import asyncHandler from "../../../../utils/asyncHandler.util.js";
import ApiResponse from "../../../../utils/apiResponse.util.js";
import {
  getAuditLogsService,
  getAuditLogByIdService,
  createAuditLogService,
  getAuditLogStatsService,
} from "../services/audit-logs.service.js";

export const getAuditLogsController = asyncHandler(async (req, res) => {
  const { search, action, module, userId, startDate, endDate, page = 1, limit = 10 } =
    req.validatedQuery || req.query;

  const result = await getAuditLogsService({
    search: search?.trim(),
    action: action?.trim(),
    module: module?.trim(),
    userId: userId?.trim(),
    startDate: startDate?.trim(),
    endDate: endDate?.trim(),
    page: Number(page),
    limit: Number(limit),
  });

  return res.status(200).json(
    new ApiResponse(200, result, "Audit logs fetched successfully.")
  );
});

export const getAuditLogByIdController = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const log = await getAuditLogByIdService(id);
  return res.status(200).json(
    new ApiResponse(200, log, "Audit log details fetched successfully.")
  );
});

export const createAuditLogController = asyncHandler(async (req, res) => {
  const logData = {
    ...req.body,
    userId: req.user?._id || req.user?.id || req.body.userId,
    userName: req.user?.name || req.user?.firstName || req.body.userName,
    userEmail: req.user?.email || req.body.userEmail,
    userRole: req.user?.role || req.body.userRole || "admin",
    ipAddress: req.ip || req.headers["x-forwarded-for"] || "",
    userAgent: req.headers["user-agent"] || "",
  };

  const newLog = await createAuditLogService(logData);
  return res.status(201).json(
    new ApiResponse(201, newLog, "Audit log created successfully.")
  );
});

export const getAuditLogStatsController = asyncHandler(async (req, res) => {
  const stats = await getAuditLogStatsService();
  return res.status(200).json(
    new ApiResponse(200, stats, "Audit log stats fetched successfully.")
  );
});
