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

import OpportunityBrowse from "../OpportunityBrowse";
import OpportunityDetailPanel from "../OpportunityDetailPanel";

const LONG_UNBROKEN_TEXT = "a".repeat(120);
const LONG_URL = `https://company.example.com/${"engineering-team-".repeat(8)}careers`;
const futureDeadline = new Date(Date.now() + 7 * 86400000).toISOString();

function expectWrappable(element) {
  expect(element).toBeInTheDocument();
  const wrapped = element.closest("[class*='wrap-anywhere']") || element;
  expect(wrapped.className).toContain("wrap-anywhere");
  expect(element.className).not.toContain("truncate");
}

describe("Student Portal split-view (OpportunityBrowse + OpportunityDetailPanel) text overflow handling", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    h.getCandidateApplications.mockResolvedValue({ success: false });
  });

  afterEach(() => {
    cleanup();
  });

  it("wraps all 12+ Job Description fields including long URLs, skills, benefits, and rich HTML without truncating content", async () => {
    const richJob = {
      _id: "507f1f77bcf86cd799439022",
      id: "507f1f77bcf86cd799439022",
      title: `FullStack_${LONG_UNBROKEN_TEXT}`,
      company: `Corp_${LONG_UNBROKEN_TEXT}`,
      workMode: "Remote",
      location: `City_${LONG_UNBROKEN_TEXT}`,
      experience: `1-3 Years ${LONG_UNBROKEN_TEXT}`,
      salary: "₹12,00,000",
      openings: 3,
      opportunityType: "JOB",
      deadline: futureDeadline,
      about: `<p>${LONG_UNBROKEN_TEXT}</p><p>Normal spaced overview paragraph.</p>`,
      companyDescription: `CompanyBio_${LONG_UNBROKEN_TEXT}`,
      companyLocation: `HQ_${LONG_UNBROKEN_TEXT}`,
      companyWebsite: LONG_URL,
      skills: [`Skill_${LONG_UNBROKEN_TEXT}`, "TypeScript"],
      roleResponsibilities: [`Resp_${LONG_UNBROKEN_TEXT}`, "Build accessible UI components."],
      requirements: [`Req_${LONG_UNBROKEN_TEXT}`],
      preferredQualifications: [`Pref_${LONG_UNBROKEN_TEXT}`],
      eligibility: [`Elig_${LONG_UNBROKEN_TEXT}`],
      employeeBenefits: [`Benefit_${LONG_UNBROKEN_TEXT}`, "Flexible Work Hours"],
      additionalCompensation: `<p>Bonus_${LONG_UNBROKEN_TEXT}</p>`,
      additionalEmployeeBenefits: `Extra_${LONG_UNBROKEN_TEXT}`,
      additionalInfo: `<p>Info_${LONG_UNBROKEN_TEXT}</p>`,
    };

    const { container } = render(
      <MemoryRouter initialEntries={["/student/opportunities/job/507f1f77bcf86cd799439022"]}>
        <Routes>
          <Route
            path="/student/opportunities/:type/:id"
            element={
              <OpportunityBrowse
                type="job"
                items={[richJob]}
                navigatePath="/student/opportunities/job"
              />
            }
          />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText("About the Role")).toBeInTheDocument());

    const detailPanelCard = container.querySelector(".overflow-y-auto.overflow-x-hidden");
    expect(detailPanelCard?.className).toContain("min-w-0");

    expectWrappable(screen.getByRole("heading", { level: 1, name: richJob.title }));
    expectWrappable(screen.getByText(new RegExp(`${LONG_UNBROKEN_TEXT} Normal spaced overview paragraph\\.`)));
    expectWrappable(screen.getByText(`CompanyBio_${LONG_UNBROKEN_TEXT}`));
    expectWrappable(screen.getByText(`HQ_${LONG_UNBROKEN_TEXT}`));

    const websiteLink = screen.getByRole("link", { name: LONG_URL });
    expect(websiteLink).toHaveAttribute("href", LONG_URL);
    expect(websiteLink).toHaveAttribute("target", "_blank");
    expectWrappable(websiteLink);

    expectWrappable(screen.getByText(`Skill_${LONG_UNBROKEN_TEXT}`));
    expectWrappable(screen.getByText(`Resp_${LONG_UNBROKEN_TEXT}`));
    expectWrappable(screen.getByText(`Req_${LONG_UNBROKEN_TEXT}`));
    expectWrappable(screen.getByText(`Pref_${LONG_UNBROKEN_TEXT}`));
    expectWrappable(screen.getByText(`Elig_${LONG_UNBROKEN_TEXT}`));
    expectWrappable(screen.getByText(`Benefit_${LONG_UNBROKEN_TEXT}`));
    expectWrappable(screen.getByText(`Bonus_${LONG_UNBROKEN_TEXT}`));
    expectWrappable(screen.getByText(`Extra_${LONG_UNBROKEN_TEXT}`));
    expectWrappable(screen.getByText(`Info_${LONG_UNBROKEN_TEXT}`));

    expect(screen.getByText(/Normal spaced overview paragraph\./)).toBeInTheDocument();
    expect(screen.getByText("Build accessible UI components.")).toBeInTheDocument();
    expect(screen.getByText("Flexible Work Hours")).toBeInTheDocument();
  });

  it("handles missing optional JD fields gracefully in OpportunityDetailPanel", async () => {
    render(
      <MemoryRouter>
        <OpportunityDetailPanel
          type="job"
          item={{
            _id: "job-empty-fields",
            title: "Associate Developer",
            company: "HireShala",
            deadline: futureDeadline,
          }}
        />
      </MemoryRouter>
    );

    await waitFor(() => expect(h.getCandidateApplications).toHaveBeenCalled());
    expect(screen.getAllByText("Not specified by company.").length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText("Additional Information")).not.toBeInTheDocument();
    expect(screen.queryByText("Additional Employee Benefits")).not.toBeInTheDocument();
  });
});
