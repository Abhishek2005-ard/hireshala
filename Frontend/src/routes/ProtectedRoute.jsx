import { useEffect, useReducer } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { tokenStorage } from "../utils/helper/tokenStorage";
import { subscribeSessionRevocation } from "../utils/sessionEvents";
import {
  isTokenValid,
  getUserRole,
  getRoleDashboard,
  hasRequiredRole,
} from "./authUtils";
import {
  canSubAdminAccessAdminPath,
  getFirstAllowedAdminPath,
  getGrantedFrontendModuleIds,
  getStoredAuthUser,
  hasKnownPermissions,
  isStoredSubAdmin,
} from "../utils/helper/subAdminAccess";
import { isManagedHiringPortalPath } from "../utils/helper/recruiterBasePath";

const MANAGED_RECRUITER_ROLES = new Set([
  "managed_hiring_recruiter",
  "managed-hiring",
  "managed_recruiter",
]);

const isManagedRecruiterSession = (userRole, storedUser) => {
  const roleLower = String(userRole || "").toLowerCase();
  if (MANAGED_RECRUITER_ROLES.has(roleLower)) {
    return true;
  }
  if (
    typeof localStorage !== "undefined" &&
    localStorage.getItem("recruiterPortalMode") === "managed_hiring"
  ) {
    return true;
  }
  return Boolean(
    storedUser?.isManagedHiring ||
      storedUser?.isManagedHiringHr ||
      storedUser?.isAdminManaged ||
      storedUser?.portalMode === "managed_hiring"
  );
};

/**
 * ProtectedRoute Component
 * Guards routes by checking if an authentication token exists and is structurally valid.
 * Redirects unauthenticated users to the specified login route.
 * If logged in with an unauthorized role, redirects to that user's appropriate dashboard.
 *
 * @param {Object} props
 * @param {string} [props.redirectTo="/candidate-login"] - Fallback URL when token is missing/invalid
 * @param {Array<string>|string} [props.allowedRoles] - Optional roles required to access the route
 * @param {React.ReactNode} [props.children] - Children components (if not using Outlet)
 */
export default function ProtectedRoute({
  redirectTo = "/candidate-login",
  allowedRoles,
  children,
}) {
  const location = useLocation();
  const [, forceAuthCheck] = useReducer((count) => count + 1, 0);
  const token = tokenStorage.getToken();
  const validToken = token && isTokenValid(token) ? token : null;

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.addEventListener !== "function") {
      return undefined;
    }
    window.addEventListener("hireshala:auth-cleared", forceAuthCheck);
    return () => {
      window.removeEventListener("hireshala:auth-cleared", forceAuthCheck);
    };
  }, []);

  useEffect(() => {
    if (!validToken) return undefined;
    return subscribeSessionRevocation(validToken, redirectTo);
  }, [validToken, redirectTo]);

  // 1. Check if token exists
  if (!token) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  // 2. Check token validity
  if (!validToken) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  // 3. Optional Role-based check
  if (!hasRequiredRole(allowedRoles)) {
    const userRole = getUserRole();
    const targetDashboard = getRoleDashboard(userRole);
    return <Navigate to={targetDashboard || redirectTo} replace />;
  }

  // 4. Isolate normal recruiter (/recruiter/*) and managed recruiter (/premium-hr-recruiter/*) portals
  const isStandardRecruiterPath =
    location.pathname === "/recruiter" || location.pathname.startsWith("/recruiter/");
  const isManagedPortalPath = isManagedHiringPortalPath(location.pathname);
  if (isStandardRecruiterPath || isManagedPortalPath) {
    const storedUser = getStoredAuthUser();
    const isManagedSession = isManagedRecruiterSession(getUserRole(), storedUser);
    if (isStandardRecruiterPath && isManagedSession) {
      return <Navigate to="/premium-hr-recruiter/dashboard" replace />;
    }
    if (isManagedPortalPath && !isManagedSession) {
      return <Navigate to="/recruiter/dashboard" replace />;
    }
  }

  // 5. Sub-admins may only open the admin sections they were granted.
  // When the stored user carries no permissions payload yet (older
  // session), fall through and let the API enforce access; the sidebar
  // fetches /auth/me and populates storage for subsequent navigations.
  if (location.pathname.startsWith("/admin")) {
    const storedUser = getStoredAuthUser();
    if (isStoredSubAdmin(storedUser) && hasKnownPermissions(storedUser)) {
      const grantedModuleIds = getGrantedFrontendModuleIds(storedUser);
      if (!canSubAdminAccessAdminPath(grantedModuleIds, location.pathname)) {
        return <Navigate to={getFirstAllowedAdminPath(grantedModuleIds)} replace />;
      }
    }
  }

  return children || <Outlet />;
}

/**
 * GuestRoute Component
 * Prevents already authenticated users from viewing login/signup pages.
 * Automatically redirects logged-in users to their respective portal dashboard.
 */
export function GuestRoute({ children }) {
  const token = tokenStorage.getToken();

  if (token && isTokenValid(token)) {
    const userRole = getUserRole();
    const targetDashboard = getRoleDashboard(userRole);
    if (targetDashboard) {
      return <Navigate to={targetDashboard} replace />;
    }
  }

  return children || <Outlet />;
}

// Re-export utility functions for backward compatibility
export { isTokenValid, getUserRole, getRoleDashboard, hasRequiredRole };

/**
 * Higher-Order Component (HOC) wrapper for protected components.
 */
export function withProtectedRoute(Component, options = {}) {
  return function WrappedProtectedComponent(props) {
    return (
      <ProtectedRoute {...options}>
        <Component {...props} />
      </ProtectedRoute>
    );
  };
}
