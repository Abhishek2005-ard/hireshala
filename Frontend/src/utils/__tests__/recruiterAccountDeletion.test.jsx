import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, act, renderHook } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { useEffect } from "react";
import toast from "react-hot-toast";

import API from "../api";
import PrivateApi, { clearPendingLoginRedirect } from "../privateApi";
import {
  clearTokenExpiredFlag,
  hydrateSessionFromCookie,
} from "../helper/getTokenForPrivateApi";
import { tokenStorage } from "../helper/tokenStorage";
import {
  ACCOUNT_DELETED_CODE,
  ACCOUNT_DELETED_MESSAGE,
  clearAccountDeletedNotice,
  readAccountDeletedNotice,
  resetAccountDeletionRedirectState,
} from "../session/accountDeletionHandler";
import { subscribeSessionRevocation } from "../sessionEvents";
import ProtectedRoute from "../../routes/ProtectedRoute";
import RecruiterLogin from "../../pages/auth/RecruiterLogin/RecruiterLogin";
import AdminLogin from "../../pages/auth/AdminLogin/AdminLogin";
import { useLogout } from "../../hooks/useLogout";

vi.mock("react-hot-toast", () => ({
  default: {
    error: vi.fn(),
    success: vi.fn(),
    dismiss: vi.fn(),
  },
}));

const toBase64Url = (obj) =>
  btoa(JSON.stringify(obj)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

const makeJwt = (payload) => {
  const header = toBase64Url({ alg: "HS256", typ: "JWT" });
  const body = toBase64Url(payload);
  return `${header}.${body}.sig`;
};

const seedRecruiterSession = (token, overrides = {}) => {
  tokenStorage.setToken(token);
  tokenStorage.setVerifiedUser({
    id: "rec-user-1",
    email: "recruiter@acme.com",
    role: overrides.role || overrides.userRole || "recruiter",
    ...(overrides.userFields || {}),
    ...(overrides.portalMode === "managed_hiring"
      ? { portalMode: "managed_hiring", isManagedHiring: true }
      : {}),
  });
  localStorage.setItem("userRole", overrides.userRole || "recruiter");
  localStorage.setItem(
    "user",
    JSON.stringify({
      id: "rec-user-1",
      email: "recruiter@acme.com",
      role: overrides.role || "recruiter",
      ...(overrides.userFields || {}),
    }),
  );
  localStorage.setItem("recruiter-unique-id", "HSR-001");
  localStorage.setItem(
    "recruiter-signup-info",
    JSON.stringify({ firstName: "Aarav", lastName: "Sharma", email: "recruiter@acme.com", companyName: "Acme Corp" }),
  );
  localStorage.setItem("recruiterSelectedCompany", "Acme Corp");
  localStorage.setItem("recruiter-company", "Acme Corp");
  localStorage.setItem("recruiterPortalMode", overrides.portalMode || "recruiter");
  sessionStorage.setItem("token", token);
};

describe("Recruiter Account Deletion Session Termination", () => {
  const nowSec = Math.floor(Date.now() / 1000);
  const activeRecruiterToken = makeJwt({
    id: "rec-user-1",
    role: "recruiter",
    exp: nowSec + 900,
  });
  const expiredRecruiterToken = makeJwt({
    id: "rec-user-1",
    role: "recruiter",
    exp: nowSec - 60,
  });

  const originalAdapter = PrivateApi.defaults.adapter;
  const originalLocation = window.location;
  let replaceMock;

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    clearTokenExpiredFlag();
    clearAccountDeletedNotice();
    clearPendingLoginRedirect();
    resetAccountDeletionRedirectState();
    tokenStorage.removeToken();
    PrivateApi.defaults.adapter = originalAdapter;

    replaceMock = vi.fn();
    Object.defineProperty(window, "location", {
      configurable: true,
      writable: true,
      value: {
        ...originalLocation,
        pathname: "/recruiter/dashboard",
        replace: replaceMock,
      },
    });
  });

  afterEach(() => {
    clearPendingLoginRedirect();
    resetAccountDeletionRedirectState();
    clearAccountDeletedNotice();
    tokenStorage.removeToken();
    PrivateApi.defaults.adapter = originalAdapter;
    Object.defineProperty(window, "location", {
      configurable: true,
      writable: true,
      value: originalLocation,
    });
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("clears all recruiter tokens and storage, persists notice, and redirects to /recruiter-login on ACCOUNT_DELETED", async () => {
    seedRecruiterSession(activeRecruiterToken);

    let adapterCalls = 0;
    PrivateApi.defaults.adapter = async (config) => {
      adapterCalls += 1;
      const err = new Error("Deleted");
      err.config = config;
      err.response = {
        status: 403,
        data: {
          success: false,
          code: ACCOUNT_DELETED_CODE,
          message: ACCOUNT_DELETED_MESSAGE,
        },
      };
      throw err;
    };

    await expect(PrivateApi.get("/recruiter/dashboard/stats")).rejects.toThrow();

    expect(adapterCalls).toBe(1);
    expect(tokenStorage.getToken()).toBeNull();
    expect(localStorage.getItem("user")).toBeNull();
    expect(localStorage.getItem("userRole")).toBeNull();
    expect(localStorage.getItem("recruiter-unique-id")).toBeNull();
    expect(localStorage.getItem("recruiter-signup-info")).toBeNull();
    expect(localStorage.getItem("recruiterSelectedCompany")).toBeNull();
    expect(localStorage.getItem("recruiter-company")).toBeNull();
    expect(localStorage.getItem("recruiterPortalMode")).toBeNull();
    expect(sessionStorage.getItem("token")).toBeNull();

    expect(readAccountDeletedNotice()).toBe(ACCOUNT_DELETED_MESSAGE);
    expect(toast.error).toHaveBeenCalledWith(
      ACCOUNT_DELETED_MESSAGE,
      expect.objectContaining({ id: "account-deleted-toast" }),
    );
    expect(replaceMock).toHaveBeenCalledTimes(1);
    expect(replaceMock).toHaveBeenCalledWith("/recruiter-login");

    // Further authenticated recruiter API calls are prevented
    await expect(PrivateApi.get("/recruiter/profile")).rejects.toThrow(
      "No authentication token found",
    );
    expect(adapterCalls).toBe(1);
  });

  it("redirects managed hiring recruiters to the admin login route when deleted", async () => {
    window.location.pathname = "/premium-hr-recruiter/dashboard";
    seedRecruiterSession(activeRecruiterToken, {
      userRole: "managed_hiring_recruiter",
      portalMode: "managed_hiring",
    });

    PrivateApi.defaults.adapter = async (config) => {
      const err = new Error("Deleted");
      err.config = config;
      err.response = {
        status: 403,
        data: {
          success: false,
          code: ACCOUNT_DELETED_CODE,
          message: ACCOUNT_DELETED_MESSAGE,
        },
      };
      throw err;
    };

    await expect(PrivateApi.get("/recruiter/profile")).rejects.toThrow();
    expect(replaceMock).toHaveBeenCalledWith("/hs-secure-root-9874/login");
  });

  it("does NOT trigger account-deletion logout or redirect for unrelated 400, 403, 404, or 500 errors", async () => {
    seedRecruiterSession(activeRecruiterToken);

    const unrelatedErrors = [
      { status: 400, data: { code: "VALIDATION_ERROR", message: "Bad request" } },
      { status: 403, data: { code: "ACCOUNT_DISABLED", message: "Your account has been blocked by HireShala." } },
      { status: 403, data: { code: "FORBIDDEN", message: "Permission denied" } },
      { status: 404, data: { code: "NOT_FOUND", message: "Job not found" } },
      { status: 500, data: { code: "INTERNAL_SERVER_ERROR", message: "Server error" } },
    ];

    for (const resp of unrelatedErrors) {
      PrivateApi.defaults.adapter = async (config) => {
        const err = new Error(resp.data.message);
        err.config = config;
        err.response = resp;
        throw err;
      };

      await expect(PrivateApi.get("/recruiter/jobs")).rejects.toThrow();
      expect(tokenStorage.getToken()).toBe(activeRecruiterToken);
      expect(localStorage.getItem("userRole")).toBe("recruiter");
      expect(readAccountDeletedNotice()).toBe("");
      expect(replaceMock).not.toHaveBeenCalled();
    }
  });

  it("handles deleted-account rejection during refresh-token hydration without overwriting the removal message", async () => {
    localStorage.setItem("userRole", "recruiter");
    vi.spyOn(API, "post").mockRejectedValueOnce({
      response: {
        status: 403,
        data: {
          success: false,
          code: ACCOUNT_DELETED_CODE,
          message: ACCOUNT_DELETED_MESSAGE,
        },
      },
    });

    const result = await hydrateSessionFromCookie();
    expect(result.success).toBe(false);
    expect(tokenStorage.getToken()).toBeNull();
    expect(localStorage.getItem("userRole")).toBeNull();
    expect(readAccountDeletedNotice()).toBe(ACCOUNT_DELETED_MESSAGE);
    expect(toast.error).toHaveBeenCalledWith(
      ACCOUNT_DELETED_MESSAGE,
      expect.objectContaining({ id: "account-deleted-toast" }),
    );
    expect(toast.error).not.toHaveBeenCalledWith(
      "Your session has expired. Please log in again.",
      expect.anything(),
    );
  });

  it("handles deleted-account rejection when an expired token attempts refresh inside PrivateApi", async () => {
    seedRecruiterSession(expiredRecruiterToken);
    vi.spyOn(API, "post").mockRejectedValueOnce({
      response: {
        status: 403,
        data: {
          success: false,
          code: ACCOUNT_DELETED_CODE,
          message: ACCOUNT_DELETED_MESSAGE,
        },
      },
    });

    await expect(PrivateApi.get("/recruiter/dashboard/stats")).rejects.toThrow(
      ACCOUNT_DELETED_MESSAGE,
    );
    expect(tokenStorage.getToken()).toBeNull();
    expect(readAccountDeletedNotice()).toBe(ACCOUNT_DELETED_MESSAGE);
    expect(replaceMock).toHaveBeenCalledWith("/recruiter-login");
  });

  it("prevents redirect loops when already on /recruiter-login and coalesces concurrent deletion responses", async () => {
    seedRecruiterSession(activeRecruiterToken);
    PrivateApi.defaults.adapter = async (config) => {
      const err = new Error("Deleted");
      err.config = config;
      err.response = {
        status: 403,
        data: {
          success: false,
          code: ACCOUNT_DELETED_CODE,
          message: ACCOUNT_DELETED_MESSAGE,
        },
      };
      throw err;
    };

    await Promise.allSettled([
      PrivateApi.get("/recruiter/dashboard/stats"),
      PrivateApi.get("/recruiter/profile"),
      PrivateApi.get("/recruiter/jobs"),
    ]);

    expect(replaceMock).toHaveBeenCalledTimes(1);

    // Already on /recruiter-login -> must not call replace again
    clearPendingLoginRedirect();
    resetAccountDeletionRedirectState();
    window.location.pathname = "/recruiter-login";
    seedRecruiterSession(activeRecruiterToken);
    await expect(PrivateApi.get("/recruiter/profile")).rejects.toThrow();
    expect(replaceMock).toHaveBeenCalledTimes(1);
  });

  it("displays the exact account-removal message on RecruiterLogin and AdminLogin after redirect and clears one-time notice", () => {
    sessionStorage.setItem("hireshala:account-deleted-notice", ACCOUNT_DELETED_MESSAGE);

    const { unmount } = render(
      <MemoryRouter initialEntries={["/recruiter-login"]}>
        <RecruiterLogin />
      </MemoryRouter>,
    );

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(ACCOUNT_DELETED_MESSAGE);
    expect(toast.error).toHaveBeenCalledWith(
      ACCOUNT_DELETED_MESSAGE,
      expect.objectContaining({ id: "account-deleted-toast" }),
    );
    expect(readAccountDeletedNotice()).toBe("");
    unmount();

    // Also verify AdminLogin displays it for managed hiring recruiters
    vi.clearAllMocks();
    sessionStorage.setItem("hireshala:account-deleted-notice", ACCOUNT_DELETED_MESSAGE);
    render(
      <MemoryRouter initialEntries={["/hs-secure-root-9874/login"]}>
        <AdminLogin />
      </MemoryRouter>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(ACCOUNT_DELETED_MESSAGE);
  });

  it("immediately logs out an already-authenticated recruiter in ProtectedRoute and redirects to RecruiterLogin on ACCOUNT_DELETED", async () => {
    seedRecruiterSession(activeRecruiterToken);

    PrivateApi.defaults.adapter = async (config) => {
      const err = new Error("Account removed");
      err.config = config;
      err.response = {
        status: 403,
        data: {
          success: false,
          code: ACCOUNT_DELETED_CODE,
          message: ACCOUNT_DELETED_MESSAGE,
        },
      };
      throw err;
    };

    function RecruiterDashboardProbe() {
      useEffect(() => {
        PrivateApi.get("/recruiter/dashboard/stats").catch(() => {});
      }, []);
      return <div>Recruiter Dashboard Content</div>;
    }

    render(
      <MemoryRouter initialEntries={["/recruiter/dashboard"]}>
        <Routes>
          <Route
            element={
              <ProtectedRoute
                redirectTo="/recruiter-login"
                allowedRoles={["recruiter", "employer", "company"]}
              />
            }
          >
            <Route path="/recruiter/dashboard" element={<RecruiterDashboardProbe />} />
          </Route>
          <Route path="/recruiter-login" element={<RecruiterLogin />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(ACCOUNT_DELETED_MESSAGE);
    });
    expect(screen.queryByText("Recruiter Dashboard Content")).not.toBeInTheDocument();
    expect(tokenStorage.getToken()).toBeNull();
  });

  it("handles real-time SSE session-revoked ACCOUNT_DELETED events immediately", () => {
    seedRecruiterSession(activeRecruiterToken);
    const listeners = {};
    const closeMock = vi.fn();
    vi.stubGlobal(
      "EventSource",
      vi.fn(function MockEventSource() {
        this.addEventListener = (name, cb) => {
          listeners[name] = cb;
        };
        this.close = closeMock;
      }),
    );

    const unsubscribe = subscribeSessionRevocation(activeRecruiterToken, "/recruiter-login");
    expect(typeof listeners["session-revoked"]).toBe("function");

    listeners["session-revoked"]({
      data: JSON.stringify({
        reason: ACCOUNT_DELETED_CODE,
        message: ACCOUNT_DELETED_MESSAGE,
      }),
    });

    expect(closeMock).toHaveBeenCalled();
    expect(tokenStorage.getToken()).toBeNull();
    expect(readAccountDeletedNotice()).toBe(ACCOUNT_DELETED_MESSAGE);
    expect(replaceMock).toHaveBeenCalledWith("/recruiter-login");
    unsubscribe();
  });

  it("preserves normal recruiter logout behaviour", async () => {
    seedRecruiterSession(activeRecruiterToken);
    let logoutCalled = false;
    PrivateApi.defaults.adapter = async (config) => {
      if (config.url === "/auth/logout") {
        logoutCalled = true;
      }
      return {
        status: 200,
        data: { success: true, message: "Logout successful" },
        headers: {},
        config,
      };
    };

    const { result } = renderHook(() => useLogout("recruiter"), {
      wrapper: ({ children }) => <MemoryRouter>{children}</MemoryRouter>,
    });

    await act(async () => {
      await result.current.handleSignOut();
    });

    expect(logoutCalled).toBe(true);
    expect(tokenStorage.getToken()).toBeNull();
    expect(localStorage.getItem("user")).toBeNull();
    expect(readAccountDeletedNotice()).toBe("");
    expect(toast.success).toHaveBeenCalledWith("Signed out successfully!");
  });
});
