import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockPatch = vi.fn();
const mockPost = vi.fn();
const mockGet = vi.fn();

vi.mock("../../../../utils/privateApi", () => ({
  default: {
    patch: (...args) => mockPatch(...args),
    post: (...args) => mockPost(...args),
    get: (...args) => mockGet(...args),
  },
}));

import {
  changeEmail,
  sendEmailOtp,
  verifyEmailOtp,
} from "../candidate-change";
import { tokenStorage } from "../../../../utils/helper/tokenStorage";

describe("candidate-change email update services", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("normalizes newEmail, sends it via PrivateApi, and syncs stored user, signup info, and rotated token", async () => {
    localStorage.setItem(
      "user",
      JSON.stringify({ name: "Asha Rao", email: "old@example.com" }),
    );
    localStorage.setItem("email", "old@example.com");
    localStorage.setItem(
      "candidate-signup-info",
      JSON.stringify({
        firstName: "Asha",
        lastName: "Rao",
        email: "old@example.com",
      }),
    );

    const rotatedJwt = "header.payload.signature";
    mockPatch.mockResolvedValue({
      data: {
        success: true,
        message: "Email updated successfully",
        data: {
          accessToken: rotatedJwt,
          hasPassword: true,
          user: { authProvider: "local" },
        },
      },
    });

    const result = await changeEmail("  New.Email@Example.COM ");

    expect(mockPatch).toHaveBeenCalledWith(
      "/auth/change-email",
      { newEmail: "new.email@example.com" },
      { skipToast: true, suppressErrorToast: true },
    );
    expect(result.success).toBe(true);
    expect(tokenStorage.getToken()).toBe(rotatedJwt);
    expect(localStorage.getItem("token")).toBeNull();
    const updatedUser = JSON.parse(localStorage.getItem("user"));
    expect(updatedUser.email).toBe("new.email@example.com");
    expect(updatedUser.authProvider).toBe("local");
    expect(updatedUser.hasPassword).toBe(true);
    expect(localStorage.getItem("userType")).toBe("local");
    expect(localStorage.getItem("email")).toBe("new.email@example.com");
    expect(
      JSON.parse(localStorage.getItem("candidate-signup-info")).email,
    ).toBe("new.email@example.com");
  });

  it("does not overwrite stored email when changeEmail fails", async () => {
    localStorage.setItem(
      "user",
      JSON.stringify({ name: "Asha Rao", email: "old@example.com" }),
    );
    vi.spyOn(console, "error").mockImplementation(() => {});
    mockPatch.mockRejectedValue({
      status: 409,
      response: { data: { message: "Email is already registered" } },
    });

    const result = await changeEmail("taken@example.com");

    expect(result.success).toBe(false);
    expect(result.message).toBe("Email is already registered");
    expect(JSON.parse(localStorage.getItem("user")).email).toBe(
      "old@example.com",
    );
  });

  it("normalizes email in sendEmailOtp and verifyEmailOtp via PrivateApi", async () => {
    mockPost.mockResolvedValue({ data: { success: true } });

    await sendEmailOtp({
      email: "  User@Example.COM ",
      purpose: "CHANGE_EMAIL",
    });
    expect(mockPost).toHaveBeenNthCalledWith(
      1,
      "/auth/send-otp",
      { email: "user@example.com", purpose: "CHANGE_EMAIL" },
      { skipToast: true, suppressErrorToast: true },
    );

    await verifyEmailOtp({
      email: " User@Example.COM ",
      otp: "123456",
      purpose: "CHANGE_EMAIL",
    });
    expect(mockPost).toHaveBeenNthCalledWith(
      2,
      "/auth/verify-otp",
      { email: "user@example.com", otp: "123456", purpose: "CHANGE_EMAIL" },
      { skipToast: true, suppressErrorToast: true },
    );
  });
});
