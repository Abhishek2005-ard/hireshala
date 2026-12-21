import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";

const { mockGet, mockExportToCsv } = vi.hoisted(() => ({
  mockGet: vi.fn(),
  mockExportToCsv: vi.fn(),
}));

vi.mock("../../../../utils/api", () => ({
  default: { get: mockGet, post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

vi.mock("../../../../components/admin/common", async () => {
  const actual = await vi.importActual("../../../../components/admin/common");
  return { ...actual, exportToCsv: mockExportToCsv };
});

import ManagedHiring from "../PremiumJobsHrRecruiter";
import ViewHrModal from "../components/ViewHrModal";

describe("PremiumJobsHrRecruiter HR export", () => {
  beforeEach(() => {
    mockGet.mockReset();
    mockExportToCsv.mockReset();
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("exports CSV with ID and HR Name as separate header columns", async () => {
    mockGet.mockImplementation(async (url) => {
      if (url.includes("/accounts")) {
        return {
          data: {
            success: true,
            data: [
              {
                id: "1",
                hrId: "HSMR01",
                name: "Ananya Sharma",
                email: "ananya@hireshala.com",
                mobile: "+91 98765 43210",
                status: "Active",
                today: 2,
                thisMonth: 10,
                thisYear: 50,
                allTime: 200,
                categories: ["Internships"],
              },
            ],
          },
        };
      }
      return { data: { success: true, data: [] } };
    });

    render(<ManagedHiring />);

    await waitFor(() => {
      expect(screen.getAllByText("HSMR01").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Ananya Sharma").length).toBeGreaterThan(0);
    });

    const exportButtons = screen.getAllByRole("button", { name: /Export Data/i });
    fireEvent.click(exportButtons[exportButtons.length - 1]);

    expect(mockExportToCsv).toHaveBeenCalledTimes(1);
    const [, headers, rows] = mockExportToCsv.mock.calls[0];
    expect(headers.slice(0, 2)).toEqual(["ID", "HR Name"]);
    expect(rows[0].slice(0, 2)).toEqual(["HSMR01", "Ananya Sharma"]);
  });

  it("uses the premium opportunity ID in the HR job list and details", () => {
    render(
      <ViewHrModal
        isOpen
        onClose={vi.fn()}
        hr={{
          name: "Ananya Sharma",
          hrId: "HSMR01",
          postedJobs: [
            {
              id: "mongo-job-id",
              jobId: "HSPO2",
              jobTitle: "Frontend Engineer",
              companyName: "Acme",
              category: "Fresher jobs",
              jobStatus: "Active",
            },
          ],
        }}
      />
    );

    expect(screen.getByText("HSPO2")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "View" }));
    expect(screen.getAllByText("HSPO2")).toHaveLength(3);
  });
});
