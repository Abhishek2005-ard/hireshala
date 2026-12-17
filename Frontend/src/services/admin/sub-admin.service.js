import PrivateApi from "../../utils/privateApi";
import ApiResponseMessage from "../../utils/helper/apiResponseMessage";

const BASE_URL = "/admin/access-management";

/**
 * Fetch paginated sub-admin accounts with optional filters.
 * Endpoint: GET /api/v1/admin/access-management/sub-admins
 * @param {Object} params - { search, role, status, page, limit }
 */
export async function listSubAdmins({ search, role, status, page, limit } = {}) {
  try {
    const params = {};
    if (search !== undefined && search !== "") params.search = search;
    if (role !== undefined && role !== "") params.role = role;
    if (typeof status === "boolean") params.status = status;
    if (page !== undefined) params.page = page;
    if (limit !== undefined) params.limit = limit;

    const response = await PrivateApi.get(`${BASE_URL}/sub-admins`, {
      params,
      skipToast: true,
    });
    return ApiResponseMessage.success(response.data);
  } catch (error) {
    console.error("Failed to fetch sub-admins:", error?.message || error);
    return ApiResponseMessage.err(error);
  }
}

/**
 * Fetch sub-admin access-management statistics.
 * Endpoint: GET /api/v1/admin/access-management/stats
 */
export async function getSubAdminStats() {
  try {
    const response = await PrivateApi.get(`${BASE_URL}/stats`, {
      skipToast: true,
    });
    return ApiResponseMessage.success(response.data);
  } catch (error) {
    console.error("Failed to fetch sub-admin stats:", error?.message || error);
    return ApiResponseMessage.err(error);
  }
}

/**
 * Fetch available roles for sub-admin assignment.
 * Endpoint: GET /api/v1/admin/access-management/roles
 */
export async function getRoles() {
  try {
    const response = await PrivateApi.get(`${BASE_URL}/roles`, {
      skipToast: true,
    });
    return ApiResponseMessage.success(response.data);
  } catch (error) {
    console.error("Failed to fetch roles:", error?.message || error);
    return ApiResponseMessage.err(error);
  }
}

/**
 * Create a new sub-admin account.
 * Endpoint: POST /api/v1/admin/access-management/sub-admins
 * @param {Object} payload
 */
export async function createSubAdmin(payload) {
  try {
    const response = await PrivateApi.post(`${BASE_URL}/sub-admins`, payload, {
      skipToast: true,
    });
    return ApiResponseMessage.success(response.data);
  } catch (error) {
    console.error("Failed to create sub-admin:", error?.message || error);
    return ApiResponseMessage.err(error);
  }
}

/**
 * Update an existing sub-admin account.
 * Endpoint: PATCH /api/v1/admin/access-management/sub-admins/:id
 * @param {string} id
 * @param {Object} payload
 */
export async function updateSubAdmin(id, payload) {
  try {
    const response = await PrivateApi.patch(
      `${BASE_URL}/sub-admins/${id}`,
      payload,
      { skipToast: true }
    );
    return ApiResponseMessage.success(response.data);
  } catch (error) {
    console.error(`Failed to update sub-admin ${id}:`, error?.message || error);
    return ApiResponseMessage.err(error);
  }
}

/**
 * Toggle a sub-admin account's active status.
 * Endpoint: PATCH /api/v1/admin/access-management/sub-admins/:id/status
 * @param {string} id
 * @param {boolean} isActive
 */
export async function setSubAdminStatus(id, isActive) {
  try {
    const response = await PrivateApi.patch(
      `${BASE_URL}/sub-admins/${id}/status`,
      { isActive: isActive === true },
      { skipToast: true }
    );
    return ApiResponseMessage.success(response.data);
  } catch (error) {
    console.error(
      `Failed to update status for sub-admin ${id}:`,
      error?.message || error
    );
    return ApiResponseMessage.err(error);
  }
}

/**
 * Delete a sub-admin account.
 * Endpoint: DELETE /api/v1/admin/access-management/sub-admins/:id
 * @param {string} id
 */
export async function deleteSubAdmin(id) {
  try {
    const response = await PrivateApi.delete(`${BASE_URL}/sub-admins/${id}`, {
      skipToast: true,
    });
    return ApiResponseMessage.success(response.data);
  } catch (error) {
    console.error(`Failed to delete sub-admin ${id}:`, error?.message || error);
    return ApiResponseMessage.err(error);
  }
}

/**
 * Export sub-admin accounts CSV via authenticated backend endpoint.
 * Endpoint: GET /api/v1/admin/access-management/sub-admins/export
 * @param {Object} params - { search, role, status }
 */
export async function exportSubAdminsCsv({ search, role, status } = {}) {
  try {
    const params = {};
    if (search !== undefined && search !== "") params.search = search;
    if (role !== undefined && role !== "") params.role = role;
    if (typeof status === "boolean") params.status = status;

    const response = await PrivateApi.get(`${BASE_URL}/sub-admins/export`, {
      params,
      responseType: "blob",
      skipToast: true,
    });
    return ApiResponseMessage.success(response.data);
  } catch (error) {
    console.error("Failed to export sub-admins CSV:", error?.message || error);
    return ApiResponseMessage.err(error);
  }
}
