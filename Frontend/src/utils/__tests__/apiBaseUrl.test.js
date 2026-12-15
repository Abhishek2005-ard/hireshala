import { describe, it, expect, vi, beforeEach } from "vitest";
import { resolveApiBaseUrl } from "../apiBaseUrl";

describe("resolveApiBaseUrl", () => {
  it("keeps localhost base URL unchanged when running on localhost", () => {
    expect(
      resolveApiBaseUrl("http://localhost:5000/api/v1", { hostname: "localhost" })
    ).toBe("http://localhost:5000/api/v1");
  });

  it("rewrites cross-origin Render URL to same-origin /api/v1 on deployed domains", () => {
    expect(
      resolveApiBaseUrl("https://hireshala-202.onrender.com/api/v1/", {
        hostname: "hireshala.com",
      })
    ).toBe("/api/v1");

    expect(
      resolveApiBaseUrl("https://hireshala-202.onrender.com/api/v1", {
        hostname: "hireshala-preview.vercel.app",
      })
    ).toBe("/api/v1");
  });

  it("preserves already same-origin URLs", () => {
    expect(resolveApiBaseUrl("/api/v1/", { hostname: "hireshala.com" })).toBe(
      "/api/v1"
    );
    expect(
      resolveApiBaseUrl("https://hireshala.com/api/v1", {
        hostname: "hireshala.com",
      })
    ).toBe("https://hireshala.com/api/v1");
  });
});

describe("hydrateSessionFromCookie error handling", () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
  });

  it("preserves localStorage session hints on transient 503 network failures", async () => {
    localStorage.setItem("userRole", "recruiter");
    localStorage.setItem("user", JSON.stringify({ role: "recruiter" }));

    const postMock = vi.fn().mockRejectedValue({
      response: { status: 503, data: { message: "Service starting" } },
    });
    vi.doMock("../api", () => ({
      default: {
        post: postMock,
      },
    }));

    const { hydrateSessionFromCookie } = await import("../helper/getTokenForPrivateApi");
    const result = await hydrateSessionFromCookie({ retryDelaysMs: [0, 0] });

    expect(postMock).toHaveBeenCalledTimes(3);
    expect(result.success).toBe(false);
    expect(result.error?.code).toBe("REFRESH_FAILED");
    expect(result.error?.status).toBe(503);
    expect(localStorage.getItem("userRole")).toBe("recruiter");
    expect(localStorage.getItem("user")).not.toBeNull();
  });

  it("retries transient 503 cold starts and restores session when server recovers", async () => {
    localStorage.setItem("userRole", "admin");
    localStorage.setItem("user", JSON.stringify({ role: "admin" }));

    const validJwt = "header.payload.signature";
    const postMock = vi
      .fn()
      .mockRejectedValueOnce({
        response: { status: 502, data: { message: "Bad Gateway" } },
      })
      .mockResolvedValueOnce({
        data: { data: { accessToken: validJwt } },
      });

    vi.doMock("../api", () => ({
      default: {
        post: postMock,
      },
    }));

    const { hydrateSessionFromCookie } = await import("../helper/getTokenForPrivateApi");
    const result = await hydrateSessionFromCookie({ retryDelaysMs: [0, 0] });

    expect(postMock).toHaveBeenCalledTimes(2);
    expect(result.success).toBe(true);
    expect(result.data?.token).toBe(validJwt);
    expect(localStorage.getItem("userRole")).toBe("admin");
  });

  it("clears auth storage without retrying when refresh fails with 401 REFRESH_TOKEN_MISSING", async () => {
    localStorage.setItem("userRole", "recruiter");
    localStorage.setItem("user", JSON.stringify({ role: "recruiter" }));

    const postMock = vi.fn().mockRejectedValue({
      response: { status: 401, data: { code: "REFRESH_TOKEN_MISSING" } },
    });
    vi.doMock("../api", () => ({
      default: {
        post: postMock,
      },
    }));

    const { hydrateSessionFromCookie } = await import("../helper/getTokenForPrivateApi");
    const result = await hydrateSessionFromCookie({ retryDelaysMs: [0, 0] });

    expect(postMock).toHaveBeenCalledTimes(1);
    expect(result.success).toBe(false);
    expect(result.error?.code).toBe("REFRESH_TOKEN_EXPIRED");
    expect(result.error?.status).toBe(401);
    expect(localStorage.getItem("userRole")).toBeNull();
    expect(localStorage.getItem("user")).toBeNull();
  });
});
