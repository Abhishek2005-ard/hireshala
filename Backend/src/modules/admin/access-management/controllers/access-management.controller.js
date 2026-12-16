import mongoose from "mongoose";
import ApiError from "../../../../utils/apiError.util.js";
import ApiResponse from "../../../../utils/apiResponse.util.js";
import asyncHandler from "../../../../utils/asyncHandler.util.js";
import * as service from "../services/access-management.service.js";
import { convertToCsv } from "../../reports/exporters/csv.exporter.js";

import {
  createRoleSchema,
  createSubAdminSchema,
  updateRoleSchema,
  updateSubAdminSchema,
} from "../validations/access-management.validation.js";

const validate = (schema, value) => {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new ApiError(
      400,
      "Validation failed",
      "VALIDATION_FAILED",
      result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
        code: issue.code,
      }))
    );
  }
  return result.data;
};

const profileId = (id) => 
  {
  if (!mongoose.Types.ObjectId.isValid(id)) 
    throw new ApiError(400, "Invalid sub-admin ID");
  return id;
};

const roleId = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id))
     throw new ApiError(400, "Invalid role ID");
  return id;
};

const response = (res, status, data, message) => 
  res.status(status).json(new ApiResponse(status, data, message));

export const getModules = asyncHandler(async (req, res) => 
  {
  return response(res, 200, service.getAccessModules(), 
  "Access modules fetched successfully");
});

export const getStats = asyncHandler(async (req, res) => 
  {
  return response(res, 200, await service.getAccessStats(), 
  "Access-management statistics fetched successfully");
});

export const listRoles = asyncHandler(async (req, res) => 
  {
  return response(res, 200, await service.getRoles(), "Roles fetched successfully");
});

export const createRole = asyncHandler(async (req, res) => 
  {
  return response(res, 201, await service.addRole(validate(createRoleSchema, req.body), req.user.id),
  "Role created successfully");
});

export const updateRole = asyncHandler(async (req, res) => 
  {
  return response(res, 200, await service.editRole(roleId(req.params.roleId),
  validate(updateRoleSchema, req.body), req.user.id), "Role updated successfully");
});

export const deleteRole = asyncHandler(async (req, res) => {
  await service.removeRole(roleId(req.params.roleId));
  return response(res, 200, null, "Role deleted successfully");
});

const parseSubAdminFilters = (query = {}) => {
  let status;
  if (query.status === "true") {
    status = true;
  } else if (query.status === "false") {
    status = false;
  } else if (query.status !== undefined) {
    status = null;
  }

  if (status === null) throw new ApiError(400, "Status must be true or false");
  if (query.search !== undefined && typeof query.search !== "string") {
    throw new ApiError(400, "Search must be a string", "INVALID_SEARCH");
  }
  if (query.role !== undefined && !/^[a-f\d]{24}$/i.test(query.role)) {
    throw new ApiError(400, "Invalid role ID", "INVALID_ROLE_ID");
  }

  return {
    search: typeof query.search === "string" ? query.search.trim() : undefined,
    role: query.role,
    status,
  };
};

const safeCsvCell = (value) => {
  if (value === null || value === undefined) return "";
  const str = String(value);
  return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
};

const formatSubAdminStatus = (profile) => {
  if (!profile?.isActive) return "Disabled";
  if (profile?.expiryDate && new Date(profile.expiryDate) <= new Date()) {
    return "Expired";
  }
  return "Active";
};

const countSubAdminGrantedPages = (permissions = []) =>
  Array.isArray(permissions)
    ? permissions.filter((entry) => Array.isArray(entry?.actions) && entry.actions.length > 0).length
    : 0;

export const listSubAdmins = asyncHandler(async (req, res) => {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 10);

  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100)
    throw new ApiError(400, "Page and limit must be valid positive integers; limit cannot exceed 100");

  const { search, role, status } = parseSubAdminFilters(req.query);
  return response(
    res,
    200,
    await service.getSubAdmins({ search, role, status, page, limit }),
    "Sub-admins fetched successfully"
  );
});

export const exportSubAdminsCsv = asyncHandler(async (req, res) => {
  const { search, role, status } = parseSubAdminFilters(req.query);
  const subAdmins = await service.getSubAdminsForExport({ search, role, status });

  const indexed = subAdmins.map((item, idx) => ({
    sno: idx + 1,
    ...item,
  }));

  const csv = convertToCsv(indexed, [
    { label: "S.No", value: (row) => row.sno },
    { label: "Name", value: (row) => safeCsvCell(row.fullName || "") },
    { label: "Email", value: (row) => safeCsvCell(row.email || "") },
    { label: "Role", value: (row) => safeCsvCell(row.role?.name || "") },
    { label: "Granted Pages", value: (row) => countSubAdminGrantedPages(row.permissions) },
    { label: "Status", value: (row) => formatSubAdminStatus(row) },
  ]);

  const dateSlug = new Date().toISOString().slice(0, 10);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="sub-admin-accounts-${dateSlug}.csv"`
  );
  return res.status(200).send(csv);
});

export const createSubAdmin = asyncHandler(async (req, res) => 
  {
  const subAdmin = await service.addSubAdmin(validate(createSubAdminSchema, req.body), req.user.id);
  return response(res, 201, subAdmin, "Sub-admin created successfully");
});

export const getSubAdmin = asyncHandler(async (req, res) => 
  {
  return response(res, 200, 
    await service.getSubAdmin(profileId(req.params.subAdminId)),
   "Sub-admin fetched successfully");
});

export const updateSubAdmin = asyncHandler(async (req, res) => 
  {
  const subAdmin = await service.editSubAdmin(profileId(req.params.subAdminId), 
  validate(updateSubAdminSchema, req.body), req.user.id);
  return response(res, 200, subAdmin, "Sub-admin updated successfully");
});

export const updateSubAdminStatus = asyncHandler(async (req, res) => 
  {
  if (typeof req.body.isActive !== "boolean") 
  throw new ApiError(400, "isActive must be a boolean");
  return response(res, 200, 
  await service.setSubAdminStatus(profileId(req.params.subAdminId), 
  req.body.isActive, req.user.id), "Sub-admin status updated successfully");
});

export const deleteSubAdmin = asyncHandler(async (req, res) =>
   {
  await service.removeSubAdmin(profileId(req.params.subAdminId), req.user.id);
  return response(res, 200, null, "Sub-admin deleted successfully");
});
