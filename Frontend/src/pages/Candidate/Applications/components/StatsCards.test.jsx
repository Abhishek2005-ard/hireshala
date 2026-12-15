import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import StatsCards from "./StatsCards";

const h = vi.hoisted(() => ({
  getApplicationSummary: vi.fn(),
}));

vi.mock("../../../../services/candidate/applicationServices", () => ({
  getApplicationSummary: h.getApplicationSummary,
}));

describe("Application StatsCards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("does not show zero counts while the request is loading", () => {
    h.getApplicationSummary.mockReturnValue(new Promise(() => {}));
    render(<StatsCards />);
    expect(screen.getAllByText("...").length).toBe(4);
  });

  it("shows an unavailable marker instead of zero after a failed request", async () => {
    h.getApplicationSummary.mockResolvedValue({ success: false, message: "Network down" });
    render(<StatsCards />);
    expect((await screen.findAllByText("—")).length).toBeGreaterThan(0);
  });

  it("displays non-zero Premium Opportunities count from managedHiringApplications", async () => {
    h.getApplicationSummary.mockResolvedValue({
      success: true,
      data: {
        data: {
          totalApplications: 3,
          jobApplications: 1,
          internshipApplications: 0,
          managedHiringApplications: 2,
        },
      },
    });
    render(<StatsCards />);

    expect(await screen.findByText("3")).toBeDefined();
    expect(screen.getByText("1")).toBeDefined();
    expect(screen.getByText("0")).toBeDefined();
    expect(screen.getByText("2")).toBeDefined();
  });
});
