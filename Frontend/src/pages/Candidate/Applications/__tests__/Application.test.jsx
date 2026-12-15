import "@testing-library/jest-dom/vitest";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const h = vi.hoisted(() => ({
  getCandidateApplications: vi.fn(),
  getApplicationSummary: vi.fn(),
  getPublicJobs: vi.fn(),
  getPublicInternships: vi.fn(),
}));

vi.mock("../../../../services/candidate/applicationServices", () => ({
  getCandidateApplications: h.getCandidateApplications,
  getApplicationSummary: h.getApplicationSummary,
}));

vi.mock("../../../../services/jobs/publicJobService", () => ({
  getPublicJobs: h.getPublicJobs,
}));

vi.mock("../../../../services/internship/publicInternshipService", () => ({
  getPublicInternships: h.getPublicInternships,
}));

vi.mock("../../../../features/internships/components/CompanyLogo", () => ({
  default: ({ company }) => <div>{company}</div>,
}));

vi.mock("../components/HireShalaServices", () => ({
  default: () => <div data-testid="hireshala-services" />,
}));

import Application from "../Application";
import ApplicationTabs from "../components/ApplicationTabs";

describe("Student Portal Application Tracker - Premium Opportunities", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    h.getPublicJobs.mockResolvedValue({ success: true, data: { data: { jobs: [] } } });
    h.getPublicInternships.mockResolvedValue({ success: true, data: { data: { internships: [] } } });
  });

  afterEach(() => {
    cleanup();
  });

  it("shows Premium Opportunities count in StatsCards and lists managed applications under the Premium Opportunities tab", async () => {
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

    h.getCandidateApplications.mockResolvedValue({
      success: true,
      data: {
        data: {
          applications: [
            {
              _id: "app-direct-job",
              applicationType: "JOB",
              status: "APPLIED",
              createdAt: "2026-12-10T10:00:00.000Z",
              jobId: {
                _id: "job-direct",
                title: "Direct Software Engineer",
                postedByType: "POSTED_DIRECTLY_BY_COMPANY",
                isManaged: false,
                companyId: { organizationName: "Acme Corp" },
              },
            },
            {
              _id: "app-prem-job",
              applicationType: "JOB",
              status: "SHORTLISTED",
              createdAt: "2026-12-11T10:00:00.000Z",
              jobId: {
                _id: "job-prem",
                title: "Premium Backend Role",
                postedByType: "MANAGED_BY_HIRESHALA",
                isManaged: true,
                badge: "Managed by Hireshala",
                companyId: { organizationName: "HireShala Partner" },
              },
            },
            {
              _id: "app-prem-intern",
              applicationType: "INTERNSHIP",
              status: "APPLIED",
              createdAt: "2026-12-12T10:00:00.000Z",
              internshipId: {
                _id: "int-prem",
                title: "Premium Product Intern",
                postedByType: "MANAGED_BY_HIRESHALA",
                isManaged: true,
                companyId: { organizationName: "HireShala Labs" },
              },
            },
          ],
          pagination: { page: 1, limit: 100, total: 3, totalPages: 1 },
        },
      },
    });

    render(
      <MemoryRouter>
        <Application />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("3 TOTAL")).toBeInTheDocument();
    });

    expect(h.getCandidateApplications).toHaveBeenCalledWith({ page: 1, limit: 100 });
    const headerSection = screen.getByText("My Applications Tracker").closest("section");
    expect(within(headerSection).getByText("3")).toBeInTheDocument();
    expect(within(headerSection).getByText("1")).toBeInTheDocument();
    expect(within(headerSection).getByText("0")).toBeInTheDocument();
    expect(within(headerSection).getByText("2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Premium Opportunities" }));
    expect(screen.getByText("2 TOTAL")).toBeInTheDocument();
    expect(screen.getByText("Premium Backend Role")).toBeInTheDocument();
    expect(screen.getByText("Premium Product Intern")).toBeInTheDocument();
    expect(screen.queryByText("Direct Software Engineer")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Job Applications" }));
    expect(screen.getByText("1 TOTAL")).toBeInTheDocument();
    expect(screen.getByText("Direct Software Engineer")).toBeInTheDocument();
    expect(screen.queryByText("Premium Backend Role")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Internships" }));
    expect(screen.getByText("0 TOTAL")).toBeInTheDocument();
    expect(screen.getByText("No Internship Applications")).toBeInTheDocument();
  });

  it("loads additional pages of candidate applications so older premium applications are not dropped", async () => {
    h.getApplicationSummary.mockResolvedValue({
      success: true,
      data: {
        data: {
          totalApplications: 2,
          jobApplications: 1,
          internshipApplications: 0,
          managedHiringApplications: 1,
        },
      },
    });

    h.getCandidateApplications
      .mockResolvedValueOnce({
        success: true,
        data: {
          data: {
            applications: [
              {
                _id: "app-p1",
                applicationType: "JOB",
                status: "APPLIED",
                jobId: { _id: "j1", title: "Page One Job", isManaged: false },
              },
            ],
            pagination: { page: 1, limit: 100, total: 2, totalPages: 2 },
          },
        },
      })
      .mockResolvedValueOnce({
        success: true,
        data: {
          data: {
            applications: [
              {
                _id: "app-p2",
                applicationType: "INTERNSHIP",
                status: "APPLIED",
                internshipId: {
                  _id: "i2",
                  title: "Page Two Premium Intern",
                  postedByType: "MANAGED_BY_HIRESHALA",
                  isManaged: true,
                },
              },
            ],
            pagination: { page: 2, limit: 100, total: 2, totalPages: 2 },
          },
        },
      });

    render(
      <MemoryRouter>
        <Application />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("2 TOTAL")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Premium Opportunities" }));
    expect(screen.getByText("1 TOTAL")).toBeInTheDocument();
    expect(screen.getByText("Page Two Premium Intern")).toBeInTheDocument();
  });

  it("matches case-insensitive Premium Opportunities tab ids in ApplicationTabs", () => {
    render(
      <MemoryRouter>
        <ApplicationTabs
          activeTab="Premium Opportunities"
          applications={[
            {
              _id: "prem-1",
              jobTitle: "Managed Role",
              companyName: "HireShala",
              type: "job",
              isManaged: true,
              status: "applied",
            },
          ]}
        />
      </MemoryRouter>
    );

    expect(screen.getByText("1 TOTAL")).toBeInTheDocument();
    expect(screen.getByText("Managed Role")).toBeInTheDocument();
  });
});
