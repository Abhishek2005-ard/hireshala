import "@testing-library/jest-dom/vitest";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";

const h = vi.hoisted(() => ({
  getApplicationById: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock("react-router-dom", () => ({
  useParams: () => ({ id: "app-overflow-1" }),
  useNavigate: () => h.navigate,
}));

vi.mock("../../../../services/candidate/applicationServices", () => ({
  getApplicationById: h.getApplicationById,
}));

vi.mock("../../../../components/Common_ui/Loader/Loader", () => ({
  default: ({ text }) => <div>{text}</div>,
}));

vi.mock("../../../../features/internships/components/CompanyLogo", () => ({
  default: ({ company }) => <div>{company}</div>,
}));

import ApplicationDetail from "../ApplicationDetail";

const LONG_UNBROKEN_TEXT = "a".repeat(120);

function expectWrappable(el) {
  expect(el).toBeInTheDocument();
  const wrapped = el.closest("[class*='wrap-anywhere']") || el;
  expect(wrapped.className).toContain("wrap-anywhere");
}

describe("ApplicationDetail text overflow handling", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("wraps long unbroken HTML, plain JD sections, title, company, and timeline notes", async () => {
    h.getApplicationById.mockResolvedValue({
      success: true,
      data: {
        data: {
          _id: "app-overflow-1",
          applicationType: "JOB",
          status: "SHORTLISTED",
          createdAt: "2026-12-01T00:00:00.000Z",
          jobId: {
            title: `AppTitle_${LONG_UNBROKEN_TEXT}`,
            companyId: { organizationName: `AppCompany_${LONG_UNBROKEN_TEXT}` },
            about: `<p>AppAbout_${LONG_UNBROKEN_TEXT}</p>`,
            roleResponsibilities: [`AppResp_${LONG_UNBROKEN_TEXT}`],
            requirements: [`AppReq_${LONG_UNBROKEN_TEXT}`],
            preferredQualifications: [`AppPref_${LONG_UNBROKEN_TEXT}`],
            eligibility: [`AppElig_${LONG_UNBROKEN_TEXT}`],
          },
          statusHistory: [
            {
              status: "SHORTLISTED",
              changedAt: "2026-12-02T00:00:00.000Z",
              note: `AppNote_${LONG_UNBROKEN_TEXT}`,
            },
          ],
        },
      },
    });

    render(<ApplicationDetail />);

    expectWrappable(await screen.findByRole("heading", { level: 1, name: `AppTitle_${LONG_UNBROKEN_TEXT}` }));
    expectWrappable(screen.getByText(`AppAbout_${LONG_UNBROKEN_TEXT}`));
    expectWrappable(screen.getByText(`AppResp_${LONG_UNBROKEN_TEXT}`));
    expectWrappable(screen.getByText(`AppReq_${LONG_UNBROKEN_TEXT}`));
    expectWrappable(screen.getByText(`AppPref_${LONG_UNBROKEN_TEXT}`));
    expectWrappable(screen.getByText(`AppElig_${LONG_UNBROKEN_TEXT}`));
    expectWrappable(screen.getByText(`AppNote_${LONG_UNBROKEN_TEXT}`));
  });
});
