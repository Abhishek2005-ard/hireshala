import "@testing-library/jest-dom/vitest";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const h = vi.hoisted(() => ({
  getCandidateApplications: vi.fn().mockResolvedValue({ success: false }),
  getPublicJobById: vi.fn().mockResolvedValue({ success: false }),
  getPublicInternshipById: vi.fn().mockResolvedValue({ success: false }),
}));

vi.mock("../../../../../../services/candidate/applicationServices", () => ({
  getCandidateApplications: h.getCandidateApplications,
}));

vi.mock("../../../../../../services/jobs/publicJobService", () => ({
  getPublicJobById: h.getPublicJobById,
}));

vi.mock("../../../../../../services/internship/publicInternshipService", () => ({
  getPublicInternshipById: h.getPublicInternshipById,
}));

vi.mock("../LogoAvatar", () => ({
  default: ({ item }) => <div>{item?.company || "Logo"}</div>,
}));

vi.mock("../../../../../../components/Common_ui/Modal/ShareApplyModal", () => ({
  default: () => null,
}));

vi.mock("../../../../../../components/Common_ui/Modal/ConfirmManagedHiringModal", () => ({
  default: () => null,
}));

vi.mock("../../../../../../components/cards/OpportunityCard/PremiumOpportunityBanner", () => ({
  default: () => null,
}));

import OpportunityDetailPanel from "../OpportunityDetailPanel";
import OpportunityBrowse from "../OpportunityBrowse";
import InternshipCard from "../InternshipCard";

const futureDeadline = new Date(Date.now() + 7 * 86400000).toISOString();

describe("OpportunityDetailPanel Duration vs Experience", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    h.getCandidateApplications.mockResolvedValue({ success: false });
  });

  afterEach(() => {
    cleanup();
  });

  it("shows Experience instead of Duration for normal jobs and prefers item.experience", async () => {
    render(
      <MemoryRouter initialEntries={["/student/opportunities/job/job-1"]}>
        <OpportunityDetailPanel
          type="job"
          item={{
            _id: "job-1",
            title: "Software developer",
            company: "Wipro",
            workMode: "On-site",
            location: "Ahmednagar",
            experience: "Fresher",
            duration: "6 Months",
            salary: "₹50,000 - ₹60,000",
            openings: 10,
            postedAt: new Date().toISOString(),
            opportunityType: "JOB",
            deadline: futureDeadline,
          }}
        />
      </MemoryRouter>
    );

    await waitFor(() => expect(h.getCandidateApplications).toHaveBeenCalled());
    expect(screen.getByText("Experience")).toBeInTheDocument();
    expect(screen.queryByText("Duration")).not.toBeInTheDocument();
    expect(screen.getAllByText("Fresher").length).toBeGreaterThan(0);
    expect(screen.queryByText("6 Months")).not.toBeInTheDocument();
    expect(screen.getByText("Today")).toBeInTheDocument();
  });

  it("shows posted time in the job card metadata row", () => {
    render(
      <InternshipCard
        item={{
          title: "Software developer",
          company: "Wipro",
          workMode: "Remote",
          location: "Ahmednagar",
          experience: "Fresher",
          postedAt: new Date().toISOString(),
          opportunityType: "JOB",
        }}
      />
    );

    expect(screen.getByText("Today")).toBeInTheDocument();
  });

  it("shows Experience instead of Duration for premium opportunity jobs", async () => {
    render(
      <MemoryRouter initialEntries={["/student/premium-opportunities/job/prem-job-1"]}>
        <OpportunityDetailPanel
          type="job"
          item={{
            _id: "prem-job-1",
            title: "Cloud Engineer",
            company: "HireShala Partner",
            workMode: "Remote",
            location: "Bengaluru",
            experience: "1-3 Years",
            salary: "₹8,00,000",
            openings: 4,
            opportunityType: "JOB",
            postedByType: "MANAGED_BY_HIRESHALA",
            isManaged: true,
            deadline: futureDeadline,
          }}
        />
      </MemoryRouter>
    );

    await waitFor(() => expect(h.getCandidateApplications).toHaveBeenCalled());
    expect(screen.getByText("Experience")).toBeInTheDocument();
    expect(screen.queryByText("Duration")).not.toBeInTheDocument();
    expect(screen.getAllByText("1-3 Years").length).toBeGreaterThan(0);
  });

  it("shows Duration for internships", async () => {
    render(
      <MemoryRouter initialEntries={["/student/opportunities/internship/int-1"]}>
        <OpportunityDetailPanel
          type="internship"
          item={{
            _id: "int-1",
            title: "Frontend Intern",
            company: "Acme",
            workMode: "Hybrid",
            location: "Pune",
            duration: "3 Months",
            stipend: "₹15,000/mo",
            openings: 2,
            opportunityType: "INTERNSHIP",
            deadline: futureDeadline,
          }}
        />
      </MemoryRouter>
    );

    await waitFor(() => expect(h.getCandidateApplications).toHaveBeenCalled());
    expect(screen.getByText("Duration")).toBeInTheDocument();
    expect(screen.queryByText("Experience")).not.toBeInTheDocument();
    expect(screen.getAllByText("3 Months").length).toBeGreaterThan(0);
  });

  it("shows Experience for a premium job selected inside OpportunityBrowse (type='all')", async () => {
    const premJob = {
      _id: "507f1f77bcf86cd799439011",
      id: "507f1f77bcf86cd799439011",
      title: "Premium Full Stack Developer",
      company: "HireShala",
      workMode: "Remote",
      location: "Delhi",
      experience: "2-4 Years",
      salary: "₹10,00,000",
      openings: 3,
      opportunityType: "JOB",
      type: "Job",
      postedByType: "MANAGED_BY_HIRESHALA",
      isManaged: true,
      badge: "Managed by Hireshala",
      deadline: futureDeadline,
    };

    render(
      <MemoryRouter initialEntries={["/student/premium-opportunities/job/507f1f77bcf86cd799439011"]}>
        <Routes>
          <Route
            path="/student/premium-opportunities/:type/:id"
            element={
              <OpportunityBrowse
                type="all"
                items={[premJob]}
                navigatePath="/student/premium-opportunities"
              />
            }
          />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText("Experience")).toBeInTheDocument());
    expect(screen.queryByText("Duration")).not.toBeInTheDocument();
    expect(screen.getAllByText("2-4 Years").length).toBeGreaterThan(0);
  });
});
