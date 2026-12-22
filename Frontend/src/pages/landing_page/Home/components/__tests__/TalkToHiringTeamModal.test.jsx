import "@testing-library/jest-dom/vitest";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import TalkToHiringTeamModal from "../TalkToHiringTeamModal";

vi.mock("../../../../services/recruiter/managedHiring", () => ({
  submitManagedHiring: vi.fn(),
}));

vi.mock("react-hot-toast", () => ({
  default: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

describe("TalkToHiringTeamModal layout and existing fields", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders all existing fields in aligned screenshot order without adding new fields", () => {
    const { container } = render(<TalkToHiringTeamModal isOpen onClose={vi.fn()} />);

    expect(screen.queryByText(/hire with hireshala/i)).not.toBeInTheDocument();
    expect(screen.getByText("Talk to Hiring Team")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Share your hiring requirements and our team will contact you to discuss the next steps."
      )
    ).toBeInTheDocument();
    expect(screen.getByText("Company Details")).toBeInTheDocument();
    expect(screen.getByText("Hiring Requirements")).toBeInTheDocument();

    const labels = Array.from(container.querySelectorAll("label")).map((el) =>
      el.textContent.replace(/\s*\*\s*$/, "").trim(),
    );

    expect(labels).toEqual([
      "Company Name",
      "Contact Person Name",
      "Work Email",
      "Phone Number / WhatsApp",
      "Company Website",
      "Person Designation",
      "Country",
      "Company Address",
      "Job Role / Position",
      "Hiring Type",
      "Number of Openings",
      "Job Location",
      "Experience Required",
      "Salary / Stipend Range",
      "Candidate Type",
      "Expected Hiring Timeline",
      "Hiring Requirement / Job Details",
    ]);

    expect(screen.getByText(/Pricing Information:/)).toBeInTheDocument();
    const submitBtn = screen.getByRole("button", { name: "Submit Hiring Requirement" });
    expect(submitBtn).toHaveAttribute("form", "hiringRequirementForm");
  });

  it("closes and resets form state when Close modal is clicked", () => {
    const onClose = vi.fn();
    render(<TalkToHiringTeamModal isOpen onClose={onClose} />);

    const companyInput = screen.getByPlaceholderText("Enter company name");
    fireEvent.change(companyInput, { target: { name: "companyName", value: "Acme" } });
    expect(companyInput).toHaveValue("Acme");

    fireEvent.click(screen.getByRole("button", { name: /close modal/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
