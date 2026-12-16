import { describe, it, expect, beforeEach, vi } from "vitest";
import { normalizeRole, isManagerRole, canCurrentUserExportCsv } from "../roleUtils";
import { tokenStorage } from "../tokenStorage";

describe("normalizeRole", () => {
  it("normalizes sub-admin variants to subadmin", () => {
    expect(normalizeRole("subadmin")).toBe("subadmin");
    expect(normalizeRole("sub-admin")).toBe("subadmin");
    expect(normalizeRole("sub_admin")).toBe("subadmin");
    expect(normalizeRole("  SUB-ADMIN ")).toBe("subadmin");
  });

  it("handles empty and non-string values safely", () => {
    expect(normalizeRole("")).toBe("");
    expect(normalizeRole(null)).toBe("");
    expect(normalizeRole(undefined)).toBe("");
  });

  it("preserves distinct non-subadmin roles", () => {
    expect(normalizeRole("admin")).toBe("admin");
    expect(normalizeRole("super-admin")).toBe("superadmin");
    expect(normalizeRole("recruiter")).toBe("recruiter");
  });

  it("identifies manager, hr-manager, and premium-job-manager variants via isManagerRole", () => {
    expect(isManagerRole("manager")).toBe(true);
    expect(isManagerRole("hr-manager")).toBe(true);
    expect(isManagerRole("hr_manager")).toBe(true);
    expect(isManagerRole("premium-job-manager")).toBe(true);
    expect(isManagerRole("premium_job_manager")).toBe(true);
    expect(isManagerRole("admin")).toBe(false);
    expect(isManagerRole("subadmin")).toBe(false);
  });
});

describe("role normalization in authUtils, admin-auth, and privateApi", () => {
  beforeEach(() => {
    localStorage.clear();
    tokenStorage.removeToken();
    tokenStorage.clearVerifiedUser();
    vi.restoreAllMocks();
    vi.resetModules();
    vi.doUnmock("../../privateApi");
    vi.doUnmock("../../api");
    vi.doUnmock("../storageHelper");
  });

  it("routes subadmin, sub-admin, and sub_admin to /admin/dashboard in getRoleDashboard", async () => {
    const { getRoleDashboard } = await import("../../../routes/authUtils");
    expect(getRoleDashboard("subadmin")).toBe("/admin/dashboard");
    expect(getRoleDashboard("sub-admin")).toBe("/admin/dashboard");
    expect(getRoleDashboard("sub_admin")).toBe("/admin/dashboard");
    expect(getRoleDashboard("admin")).toBe("/admin/dashboard");
    expect(getRoleDashboard("candidate")).toBe("/student/dashboard");
  });

  it("matches subadmin against allowedRoles=['admin', 'sub-admin'] in hasRequiredRole", async () => {
    const { hasRequiredRole } = await import("../../../routes/authUtils");
    const { tokenStorage: freshTokenStorage } = await import("../tokenStorage");
    freshTokenStorage.setVerifiedUser({ role: "subadmin" });
    expect(hasRequiredRole(["admin", "sub-admin", "super-admin"])).toBe(true);
    expect(hasRequiredRole(["recruiter"])).toBe(false);
  });

  it("allows backend subadmin role in adminLogin", async () => {
    const mockPost = vi.fn().mockResolvedValue({
      data: {
        data: {
          accessToken:
            "eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoic3ViYWRtaW4ifQ.signature",
          user: { id: "u1", role: "subadmin" },
        },
      },
    });
    vi.doMock("../../api", () => ({ default: { post: mockPost } }));

    const { adminLogin } = await import("../../../services/admin/admin-auth");
    const res = await adminLogin({
      email: "subadmin@example.com",
      password: "Password@123",
    });

    expect(res.success).toBe(true);
    expect(localStorage.getItem("userRole")).toBe("subadmin");
  });

  it("redirects subadmin and admin to admin login (not candidate-login) in privateApi", async () => {
    vi.doMock("../storageHelper", async (importOriginal) => {
      const actual = await importOriginal();
      return { ...actual, clearAuthStorage: vi.fn() };
    });

    const { tokenStorage: freshTokenStorage } = await import("../tokenStorage");
    freshTokenStorage.removeToken();
    freshTokenStorage.clearVerifiedUser();
    localStorage.setItem("userRole", "subadmin");
    const replaceSpy = vi.fn();
    Object.defineProperty(window, "location", {
      writable: true,
      value: { ...window.location, pathname: "/", replace: replaceSpy },
    });

    vi.useFakeTimers();
    const { default: PrivateApi } = await import("../../privateApi");
    freshTokenStorage.removeToken();
    const requestInterceptor =
      PrivateApi.interceptors.request.handlers[0].fulfilled;

    await expect(requestInterceptor({ headers: {} })).rejects.toThrow(
      "No authentication token found"
    );
    vi.advanceTimersByTime(1200);
    expect(replaceSpy).toHaveBeenCalledWith("/hs-secure-root-9874/login");
    vi.useRealTimers();
  }, 15000);

  it("includes subadmin in AdminRouter allowedRoles and manager in HrManagerRoute", async () => {
    let capturedAllowedRoles = [];
    vi.doMock("../../../routes/ProtectedRoute", () => ({
      default: ({ allowedRoles }) => {
        capturedAllowedRoles = allowedRoles;
        return null;
      },
    }));

    const React = await import("react");
    const { render } = await import("@testing-library/react");
    const { MemoryRouter } = await import("react-router-dom");
    const { default: AdminRouter } = await import("../../../routes/AdminRoute");

    render(
      React.createElement(
        MemoryRouter,
        { initialEntries: ["/dashboard"] },
        React.createElement(AdminRouter)
      )
    );

    expect(capturedAllowedRoles).toContain("subadmin");
    expect(capturedAllowedRoles).toContain("sub-admin");
    expect(capturedAllowedRoles).not.toContain("manager");

    const { default: HrManagerRoute } = await import("../../../routes/HrManagerRoute");
    render(
      React.createElement(
        MemoryRouter,
        { initialEntries: ["/"] },
        React.createElement(HrManagerRoute)
      )
    );
    expect(capturedAllowedRoles).toContain("manager");
    expect(capturedAllowedRoles).toContain("premium-job-manager");
  });

  it("routes manager roles to /premium-job-manager and allows manager login in adminLogin", async () => {
    const { getRoleDashboard, hasRequiredRole } = await import("../../../routes/authUtils");
    const { tokenStorage: freshTokenStorage } = await import("../tokenStorage");
    expect(getRoleDashboard("manager")).toBe("/premium-job-manager");
    expect(getRoleDashboard("hr-manager")).toBe("/premium-job-manager");
    expect(getRoleDashboard("premium-job-manager")).toBe("/premium-job-manager");

    freshTokenStorage.setVerifiedUser({ role: "manager" });
    expect(hasRequiredRole(["admin", "manager"])).toBe(true);
    expect(hasRequiredRole(["admin", "sub-admin", "super-admin"])).toBe(false);

    const mockPost = vi.fn().mockResolvedValue({
      data: {
        data: {
          accessToken:
            "eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoibWFuYWdlciJ9.signature",
          user: { id: "u2", role: "manager", managerID: "HSMG-001" },
        },
      },
    });
    vi.doMock("../../api", () => ({ default: { post: mockPost } }));
    vi.doMock("../../privateApi", () => ({
      default: {
        get: vi.fn().mockResolvedValue({ data: { data: {} } }),
      },
    }));

    const { adminLogin } = await import("../../../services/admin/admin-auth");
    const res = await adminLogin({
      email: "manager@example.com",
      password: "Password@123",
    });

    expect(res.success).toBe(true);
    expect(localStorage.getItem("userRole")).toBe("manager");
  });

  it("redirects manager role to admin login in privateApi when token is missing", async () => {
    vi.doMock("../storageHelper", async (importOriginal) => {
      const actual = await importOriginal();
      return { ...actual, clearAuthStorage: vi.fn() };
    });

    const { tokenStorage: freshTokenStorage } = await import("../tokenStorage");
    freshTokenStorage.removeToken();
    freshTokenStorage.clearVerifiedUser();
    localStorage.setItem("userRole", "manager");
    const replaceSpy = vi.fn();
    Object.defineProperty(window, "location", {
      writable: true,
      value: { ...window.location, pathname: "/premium-job-manager", replace: replaceSpy },
    });

    vi.useFakeTimers();
    const { default: PrivateApi } = await import("../../privateApi");
    freshTokenStorage.removeToken();
    const requestInterceptor =
      PrivateApi.interceptors.request.handlers[0].fulfilled;

    await expect(requestInterceptor({ headers: {} })).rejects.toThrow(
      "No authentication token found"
    );
    vi.advanceTimersByTime(1200);
    expect(replaceSpy).toHaveBeenCalledWith("/hs-secure-root-9874/login");
    vi.useRealTimers();
  }, 15000);

  it("handles authUtils fallbacks and adminLogin rejection for non-admin roles", async () => {
    const {
      getRoleDashboard,
      getUserRole,
      hasRequiredRole,
      isTokenValid,
    } = await import("../../../routes/authUtils");
    const { tokenStorage: freshTokenStorage } = await import("../tokenStorage");

    expect(isTokenValid("")).toBe(false);
    expect(isTokenValid("null")).toBe(false);
    expect(getRoleDashboard("managed_hiring_recruiter")).toBe("/premium-hr-recruiter/dashboard");
    freshTokenStorage.setVerifiedUser({ role: "recruiter", portalMode: "managed_hiring" });
    expect(getRoleDashboard("recruiter")).toBe("/premium-hr-recruiter/dashboard");
    freshTokenStorage.clearVerifiedUser();
    localStorage.setItem("user", "{bad-json");
    expect(getRoleDashboard("recruiter")).toBe("/recruiter/dashboard");
    expect(getRoleDashboard("unknown")).toBeNull();
    expect(hasRequiredRole(undefined)).toBe(true);
    localStorage.clear();
    expect(hasRequiredRole(["admin"])).toBe(false);
    localStorage.setItem("candidate-signup-info", "1");
    expect(getUserRole()).toBeNull();

    const mockPost = vi.fn().mockResolvedValue({
      data: {
        data: {
          accessToken:
            "eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiY2FuZGlkYXRlIn0.signature",
          user: { id: "u3" },
        },
      },
    });
    vi.doMock("../../api", () => ({ default: { post: mockPost } }));
    const { adminLogin } = await import("../../../services/admin/admin-auth");
    const denied = await adminLogin({
      email: "student@example.com",
      password: "Password@123",
    });
    expect(denied.success).toBe(false);
    expect(localStorage.getItem("userRole")).toBeNull();
  });

  it("canCurrentUserExportCsv allows admin and gates subadmin on verified user.canExportCsv", () => {
    tokenStorage.setVerifiedUser({ role: "admin" });
    expect(canCurrentUserExportCsv()).toBe(true);

    tokenStorage.setVerifiedUser({ role: "subadmin" });
    expect(canCurrentUserExportCsv()).toBe(false);

    tokenStorage.setVerifiedUser({ role: "subadmin", canExportCsv: true });
    expect(canCurrentUserExportCsv()).toBe(true);

    tokenStorage.clearVerifiedUser();
    localStorage.setItem("userRole", "admin");
    localStorage.setItem("user", JSON.stringify({ role: "admin", canExportCsv: true }));
    expect(canCurrentUserExportCsv()).toBe(false);
  });

  it("disables ExportButton for restricted subadmins and enables it when allowed", async () => {
    const React = await import("react");
    const { render, screen, fireEvent, cleanup } = await import(
      "@testing-library/react"
    );
    const { default: ExportButton } = await import(
      "../../../components/admin/common/ExportButton"
    );
    const { tokenStorage: freshTokenStorage } = await import("../tokenStorage");

    const onExport = vi.fn();
    freshTokenStorage.setVerifiedUser({ role: "subadmin", canExportCsv: false });

    render(
      React.createElement(ExportButton, { onClick: onExport, label: "Export CSV" })
    );
    const btn = screen.getByRole("button", { name: /Export CSV/i });
    expect(btn).toBeDisabled();
    fireEvent.click(btn);
    expect(onExport).not.toHaveBeenCalled();

    cleanup();
    freshTokenStorage.setVerifiedUser({ role: "subadmin", canExportCsv: true });
    render(
      React.createElement(ExportButton, { onClick: onExport, label: "Export CSV" })
    );
    const enabledBtn = screen.getByRole("button", { name: /Export CSV/i });
    expect(enabledBtn).not.toBeDisabled();
    fireEvent.click(enabledBtn);
    expect(onExport).toHaveBeenCalledTimes(1);
  });
});
