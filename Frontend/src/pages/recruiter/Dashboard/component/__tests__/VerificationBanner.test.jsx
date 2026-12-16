import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import VerificationBanner from "../VerificationBanner";
import { recruiterProfile } from "../../../../../services/recuriter/recruiter-profile";

vi.mock("../../../../../services/recuriter/recruiter-profile", () => ({
  recruiterProfile: vi.fn(),
}));

const profileResponse = (accountStatus, wrapped = false) => ({
  success: true,
  data: { data: wrapped ? { recruiter: { accountStatus } } : { accountStatus } },
});

describe("VerificationBanner", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("shows a green Verified badge once the admin has approved the recruiter", async () => {
    recruiterProfile.mockResolvedValue(profileResponse("approved"));

    render(<VerificationBanner />);

    expect(await screen.findByText("Profile Verified")).toBeTruthy();
    expect(screen.getByText("Verified")).toBeTruthy();
    expect(screen.queryByText("Profile Verification Under Review")).toBeNull();
  });

  it("reads the status from a wrapped recruiter payload", async () => {
    recruiterProfile.mockResolvedValue(profileResponse("approved", true));

    render(<VerificationBanner />);

    expect(await screen.findByText("Profile Verified")).toBeTruthy();
  });

  it("keeps the under-review message while the admin has not approved yet", async () => {
    recruiterProfile.mockResolvedValue(profileResponse("under_review"));

    render(<VerificationBanner />);

    expect(await screen.findByText("Profile Verification Under Review")).toBeTruthy();
    expect(screen.queryByText("Verified")).toBeNull();
  });

  it("tells the recruiter the profile must be 100% filled in correctly or approval is refused", async () => {
    recruiterProfile.mockResolvedValue(profileResponse("under_review"));

    render(<VerificationBanner />);

    expect(
      await screen.findByText(/make sure your profile is 100% filled in correctly\. Approval will not be granted otherwise\./i)
    ).toBeTruthy();
  });

  it("does not show that warning once the profile is verified", async () => {
    recruiterProfile.mockResolvedValue(profileResponse("approved"));

    render(<VerificationBanner />);

    await screen.findByText("Profile Verified");
    expect(screen.queryByText(/100% filled in correctly/i)).toBeNull();
  });

  it("shows the on-hold state", async () => {
    recruiterProfile.mockResolvedValue(profileResponse("on_hold"));

    render(<VerificationBanner />);

    expect(await screen.findByText("Profile Verification On Hold")).toBeTruthy();
    expect(screen.getByText("On hold")).toBeTruthy();
  });

  it("shows the rejected state", async () => {
    recruiterProfile.mockResolvedValue(profileResponse("rejected"));

    render(<VerificationBanner />);

    expect(await screen.findByText("Profile Verification Rejected")).toBeTruthy();
    expect(screen.getByText("Rejected")).toBeTruthy();
  });

  it("treats an unrecognised legacy status as under review", async () => {
    recruiterProfile.mockResolvedValue(profileResponse("ACTIVE"));

    render(<VerificationBanner />);

    expect(await screen.findByText("Profile Verification Under Review")).toBeTruthy();
  });

  it("treats inherited object keys as an unknown status", async () => {
    recruiterProfile.mockResolvedValue(profileResponse("constructor"));

    render(<VerificationBanner />);

    expect(await screen.findByText("Profile Verification Under Review")).toBeTruthy();
  });

  it("falls back to under review when the profile has no status", async () => {
    recruiterProfile.mockResolvedValue({ success: true, data: { data: {} } });

    render(<VerificationBanner />);

    expect(await screen.findByText("Profile Verification Under Review")).toBeTruthy();
  });

  it("renders nothing while loading and when the profile request fails", async () => {
    recruiterProfile.mockResolvedValue({ success: false });

    render(<VerificationBanner />);

    expect(screen.queryByTestId("verification-banner")).toBeNull();
    await waitFor(() => expect(recruiterProfile).toHaveBeenCalledTimes(1));
    expect(screen.queryByTestId("verification-banner")).toBeNull();
  });

  it("hides Profile Verified when closed and keeps it hidden across remounts", async () => {
    localStorage.setItem("user", JSON.stringify({ _id: "rec-1", email: "r1@example.com" }));
    recruiterProfile.mockResolvedValue(profileResponse("approved"));

    const first = render(<VerificationBanner />);
    await screen.findByText("Profile Verified");

    fireEvent.click(screen.getByRole("button", { name: /Close banner/i }));
    expect(screen.queryByTestId("verification-banner")).toBeNull();

    first.unmount();

    render(<VerificationBanner />);
    await waitFor(() => expect(recruiterProfile).toHaveBeenCalledTimes(2));
    expect(screen.queryByTestId("verification-banner")).toBeNull();
  });

  it("shows a new verification status even if an earlier status was dismissed, and isolates dismissals per user", async () => {
    localStorage.setItem("user", JSON.stringify({ _id: "rec-1" }));
    recruiterProfile.mockResolvedValue(profileResponse("under_review"));

    const first = render(<VerificationBanner />);
    await screen.findByText("Profile Verification Under Review");
    fireEvent.click(screen.getByRole("button", { name: /Close banner/i }));
    expect(screen.queryByTestId("verification-banner")).toBeNull();
    first.unmount();

    // Status upgrades to approved -> new banner should appear for the same recruiter
    recruiterProfile.mockResolvedValue(profileResponse("approved"));
    const second = render(<VerificationBanner />);
    expect(await screen.findByText("Profile Verified")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Close banner/i }));
    second.unmount();

    // Switching to another recruiter shows their banner normally
    localStorage.setItem("user", JSON.stringify({ _id: "rec-2" }));
    render(<VerificationBanner />);
    expect(await screen.findByText("Profile Verified")).toBeTruthy();
  });
});
