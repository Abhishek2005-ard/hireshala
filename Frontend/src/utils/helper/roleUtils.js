import { tokenStorage } from "./tokenStorage";

/**
 * Normalize a role string for comparison (lowercase, strip "-" and "_").
 * Aligns backend "subadmin" with frontend "sub-admin" / "sub_admin".
 */
export const normalizeRole = (role) =>
  String(role || "")
    .trim()
    .toLowerCase()
    .replace(/[-_]/g, "");

/**
 * Returns true if the logged-in user is permitted to export CSVs.
 * Admins/super-admins are always allowed; sub-admins require `user.canExportCsv`.
 * Non-admin roles (e.g. recruiter on other portals) are not affected here.
 */
export const canCurrentUserExportCsv = () => {
  const user = tokenStorage.getVerifiedUser();
  if (!user || typeof user !== "object") {
    return false;
  }
  const rawRole = typeof user.role === "object" ? user.role?.name : user.role;
  const role = normalizeRole(rawRole);
  if (!role) {
    return false;
  }
  if (role !== "subadmin") {
    return true;
  }
  return user.canExportCsv === true;
};

/**
 * Checks whether a role represents a Premium Job Manager account.
 */
export const isManagerRole = (role) => {
  const normalized = normalizeRole(role);
  return (
    normalized === "manager" ||
    normalized === "hrmanager" ||
    normalized === "premiumjobmanager"
  );
};
