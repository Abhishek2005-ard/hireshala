import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import ApplicationDetail from "../ApplicationDetail";

const h = vi.hoisted(() => ({
  applicationId: { value: "app-1" },
  navigate: vi.fn(),
  getApplicationById: vi.fn(),
}));

vi.mock("react-router-dom", () => ({
  useParams: () => ({ id: h.applicationId.value }),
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

vi.mock("../../../../utils/helper/detailsDataHelper", () => ({
  extractCompanyName: () => "Acme Inc",
  extractLogoUrl: () => "https://example.com/logo.png",
  formatArrayText: (value) => {
    if (!value) return [];
    return Array.isArray(value) ? value : [value];
  },
  formatLocationStr: () => "Bengaluru",
  formatPackageStr: () => "₹10,00,000",
  formatPrettyDate: (value) => (value ? "01 Jan 2026" : "N/A"),
}));

const baseApplication = {
  _id: "app-1",
  applicationType: "JOB",
  status: "SELECTED",
  createdAt: "2026-01-01T00:00:00.000Z",
  jobId: {
    title: "Frontend Engineer",
    aboutTheRole: "First line",
    roleResponsibilities: ["Second line"],
  },
  statusHistory: [
    { status: "APPLIED", changedAt: "2026-01-01T00:00:00.000Z" },
    { status: "SHORTLISTED", changedAt: "2026-01-05T00:00:00.000Z", note: "Good fit" },
    { status: "SELECTED", changedAt: "2026-01-10T00:00:00.000Z" },
  ],
};

const respond = (data, success = true) =>
  Promise.resolve({ success, data: { data }, message: success ? "OK" : "Nope" });

describe("ApplicationDetail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    h.applicationId.value = "app-1";
  });

  it("shows a loading state while fetching", () => {
    h.getApplicationById.mockReturnValue(new Promise(() => {}));
    render(<ApplicationDetail />);
    expect(screen.getByText("Loading application details...")).toBeDefined();
  });

  it("renders the JD and application status", async () => {
    h.getApplicationById.mockReturnValue(respond(baseApplication));
    render(<ApplicationDetail />);

    expect(await screen.findByText("Frontend Engineer")).toBeDefined();
    expect(screen.getAllByText("Selected").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Acme Inc").length).toBeGreaterThan(0);
    expect(screen.getByText("First line")).toBeDefined();
    expect(screen.getByText("Second line")).toBeDefined();
    expect(screen.getByText("Good fit")).toBeDefined();
    expect(screen.getByText("Job Application")).toBeDefined();
    expect(screen.getByText("Status Timeline")).toBeDefined();
    expect(h.getApplicationById).toHaveBeenCalledWith("app-1");
  });

  it("navigates back to the applications list", async () => {
    h.getApplicationById.mockReturnValue(respond(baseApplication));
    render(<ApplicationDetail />);
    await screen.findByText("Frontend Engineer");

    fireEvent.click(screen.getByRole("button", { name: /back to applications/i }));
    expect(h.navigate).toHaveBeenCalledWith("/student/applications");
  });

  it("shows an error when the request fails", async () => {
    h.getApplicationById.mockReturnValue(respond(null, false));
    render(<ApplicationDetail />);
    expect(await screen.findByText("Nope")).toBeDefined();
  });

  it("shows not found when the application is missing", async () => {
    h.getApplicationById.mockReturnValue(respond(null));
    render(<ApplicationDetail />);
    expect(await screen.findByText(/Application not found/)).toBeDefined();
  });

  it("handles a rejected request", async () => {
    h.getApplicationById.mockRejectedValue(new Error("Network down"));
    render(<ApplicationDetail />);
    expect(await screen.findByText("Network down")).toBeDefined();
  });

  it("handles a missing route id", async () => {
    h.applicationId.value = undefined;
    render(<ApplicationDetail />);
    expect(await screen.findByText("Invalid application link.")).toBeDefined();
    expect(h.getApplicationById).not.toHaveBeenCalled();
  });

  it("renders internship fallback content without description or timeline", async () => {
    h.getApplicationById.mockReturnValue(
      respond({ _id: "app-2", applicationType: "INTERNSHIP", status: "UNKNOWN_STATUS" })
    );
    render(<ApplicationDetail />);

    expect((await screen.findAllByText("Internship")).length).toBeGreaterThan(0);
    expect(screen.getByText("Internship Application")).toBeDefined();
    expect(screen.getByText("Unknown status")).toBeDefined();
    expect(screen.getByText("No description provided for this role.")).toBeDefined();
    expect(screen.queryByText("Status Timeline")).toBeNull();
  });

  it("renders JD from internship aboutRole and responsibilities", async () => {
    h.getApplicationById.mockReturnValue(
      respond({
        _id: "app-3",
        applicationType: "INTERNSHIP",
        status: "APPLIED",
        internshipId: {
          title: "Intern",
          aboutRole: "Internship about text",
          rolesAndResponsibilities: ["Internship duty text"],
        },
      })
    );
    render(<ApplicationDetail />);

    expect(await screen.findByText("Internship about text")).toBeDefined();
    expect(screen.getByText("Role Responsibilities")).toBeDefined();
    expect(screen.getByText("Internship duty text")).toBeDefined();
  });

  it("renders HTML stored in aboutTheRole like the public job page", async () => {
    h.getApplicationById.mockReturnValue(
      respond({
        _id: "app-4",
        applicationType: "JOB",
        status: "APPLIED",
        jobId: {
          title: "HTML Role",
          aboutTheRole: "<p>Line one</p><ul><li>Line two</li></ul>",
          roleResponsibilities: ["Own the UI"],
          requirements: ["React"],
          preferredQualifications: ["TypeScript"],
          eligibility: ["2026 batch"],
        },
      })
    );
    const { container } = render(<ApplicationDetail />);

    expect(await screen.findByText("About the Role")).toBeDefined();
    expect(container.querySelector("ul li")?.textContent).toBe("Line two");
    expect(screen.getByText("Role Responsibilities")).toBeDefined();
    expect(screen.getByText("Requirements & Qualifications")).toBeDefined();
    expect(screen.getByText("Preferred Qualifications")).toBeDefined();
    expect(screen.getByText("Eligibility")).toBeDefined();
  });

  it("ignores state updates after unmount", async () => {
    h.getApplicationById.mockReturnValue(respond(baseApplication));
    const { unmount } = render(<ApplicationDetail />);
    unmount();
    await waitFor(() => expect(h.getApplicationById).toHaveBeenCalledTimes(1));
  });

  it("renders a Premium Opportunity badge when the opportunity is managed by HireShala", async () => {
    h.getApplicationById.mockReturnValue(
      respond({
        ...baseApplication,
        jobId: {
          ...baseApplication.jobId,
          isManaged: true,
          postedByType: "MANAGED_BY_HIRESHALA",
        },
      })
    );
    render(<ApplicationDetail />);
    expect(await screen.findByText("Premium Opportunity")).toBeDefined();
    expect(screen.getByText("Job Application")).toBeDefined();
  });
});
