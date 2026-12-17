import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import CorporateHelpModal from "../CorporateHelpModal";
import PrivateApi from "../../../../../../utils/privateApi";
import toast from "react-hot-toast";

vi.mock("../../../../../../utils/privateApi", () => ({
  default: {
    post: vi.fn(),
  },
}));

vi.mock("react-hot-toast", () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const candidateProfileHookMock = vi.hoisted(() => ({
  useCandidateProfile: vi.fn(),
}));
vi.mock("../../../../../../hooks/useCandidateProfile", () => candidateProfileHookMock);

vi.mock("../../../../../../components/Common_ui/Select/Select", () => ({
  default: ({ value, onChange, placeholder, error, options }) => (
    <div data-testid="mock-select-wrapper" data-options={JSON.stringify(options || [])}>
      <input
        data-testid="mock-topic-select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
      {error && <span data-testid="mock-topic-error">{error}</span>}
    </div>
  ),
}));

describe("CorporateHelpModal Component", () => {
  const mockOnClose = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    candidateProfileHookMock.useCandidateProfile.mockReturnValue({
      profile: {},
      isLoading: false,
    });
  });

  describe("A. Modal Visibility", () => {
    it("renders nothing when isOpen is false", () => {
      const { container } = render(
        <CorporateHelpModal isOpen={false} onClose={mockOnClose} />
      );
      expect(container.firstChild).toBeNull();
    });

    it("renders modal content when isOpen is true", () => {
      render(<CorporateHelpModal isOpen={true} onClose={mockOnClose} />);
      expect(screen.getByText("Help & Enquiry")).toBeDefined();
      expect(
        screen.getByText("Ask us about fees, deployment, eligibility or refunds.")
      ).toBeDefined();
      expect(screen.getByPlaceholderText("Your name")).toBeDefined();
      expect(screen.getByPlaceholderText("Your mobile number")).toBeDefined();
      expect(screen.getByPlaceholderText("you@example.com")).toBeDefined();
      expect(screen.getByPlaceholderText("Write your question here...")).toBeDefined();
    });

    it("invokes onClose when clicking the top close button", () => {
      render(<CorporateHelpModal isOpen={true} onClose={mockOnClose} />);
      const closeButtons = screen.getAllByRole("button");
      fireEvent.click(closeButtons[0]);
      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it("invokes onClose when clicking the Cancel button", () => {
      render(<CorporateHelpModal isOpen={true} onClose={mockOnClose} />);
      const cancelButton = screen.getByRole("button", { name: /cancel/i });
      fireEvent.click(cancelButton);
      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it("does not close when clicking modal content", () => {
      render(<CorporateHelpModal isOpen={true} onClose={mockOnClose} />);
      const modalHeading = screen.getByText("Help & Enquiry");
      const card = modalHeading.closest(".relative");
      expect(card).toBeDefined();
      fireEvent.click(card);
      expect(mockOnClose).not.toHaveBeenCalled();
    });
  });

  describe("B. Auto-fill from candidate profile", () => {
    it("pre-fills name and email from the profile API", () => {
      candidateProfileHookMock.useCandidateProfile.mockReturnValue({
        profile: {
          firstName: "Jane",
          lastName: "Doe",
          email: "jane@example.com",
        },
        isLoading: false,
      });

      render(<CorporateHelpModal isOpen={true} onClose={mockOnClose} />);
      expect(screen.getByPlaceholderText("Your name").value).toBe("Jane Doe");
      expect(screen.getByPlaceholderText("you@example.com").value).toBe("jane@example.com");
    });

    it("does not use cached identity when the profile has no values", () => {
      localStorage.setItem("candidate-firstName", "Stale");
      localStorage.setItem("candidate-signup-info", JSON.stringify({
        firstName: "Stale",
        email: "stale@example.com",
      }));

      render(<CorporateHelpModal isOpen={true} onClose={mockOnClose} />);
      expect(screen.getByPlaceholderText("Your name").value).toBe("");
      expect(screen.getByPlaceholderText("you@example.com").value).toBe("");
    });
  });

  describe("C. Form Validation", () => {
    it("displays error messages when required fields are empty on submit", async () => {
      render(<CorporateHelpModal isOpen={true} onClose={mockOnClose} />);
      const form = screen.getByRole("button", { name: /submit enquiry/i }).closest("form");
      fireEvent.submit(form);

      expect(await screen.findByText("Full name is required")).toBeDefined();
      expect(await screen.findByText("Mobile number is required")).toBeDefined();
      expect(await screen.findByText("Email address is required")).toBeDefined();
      expect(await screen.findByText("Please select a topic")).toBeDefined();
      expect(await screen.findByText("Please enter your question")).toBeDefined();
      expect(PrivateApi.post).not.toHaveBeenCalled();
    });

    it("validates mobile number format (must be 10 digits)", async () => {
      render(<CorporateHelpModal isOpen={true} onClose={mockOnClose} />);
      const mobileInput = screen.getByPlaceholderText("Your mobile number");
      const form = screen.getByRole("button", { name: /submit enquiry/i }).closest("form");

      fireEvent.change(mobileInput, { target: { name: "mobileNumber", value: "12345" } });
      fireEvent.submit(form);

      expect(
        await screen.findByText("Please enter a valid 10-digit mobile number")
      ).toBeDefined();
      expect(PrivateApi.post).not.toHaveBeenCalled();
    });

    it("validates email format", async () => {
      render(<CorporateHelpModal isOpen={true} onClose={mockOnClose} />);
      const emailInput = screen.getByPlaceholderText("you@example.com");
      const form = screen.getByRole("button", { name: /submit enquiry/i }).closest("form");

      fireEvent.change(emailInput, { target: { name: "email", value: "not-an-email" } });
      fireEvent.submit(form);

      expect(await screen.findByText("Please enter a valid email address")).toBeDefined();
      expect(PrivateApi.post).not.toHaveBeenCalled();
    });

    it("clears individual field errors when user edits that field", async () => {
      render(<CorporateHelpModal isOpen={true} onClose={mockOnClose} />);
      const form = screen.getByRole("button", { name: /submit enquiry/i }).closest("form");
      fireEvent.submit(form);

      expect(await screen.findByText("Full name is required")).toBeDefined();

      const nameInput = screen.getByPlaceholderText("Your name");
      fireEvent.change(nameInput, { target: { name: "fullName", value: "Alice" } });
      expect(screen.queryByText("Full name is required")).toBeNull();

      const topicSelect = screen.getByTestId("mock-topic-select");
      fireEvent.change(topicSelect, { target: { value: "Refund policy" } });
      expect(screen.queryByText("Please select a topic")).toBeNull();
    });
  });

  describe("D. Topic Mapping and API Payloads", () => {
    const expectedMappings = [
      { label: "Registration fee", apiVal: "REGISTRATION_FEE" },
      { label: "Total program fee and payment schedule", apiVal: "PROGRAM_FEE_AND_PAYMENT" },
      { label: "Deployment commitment", apiVal: "DEPLOYMENT_COMMITMENT" },
      { label: "Refund policy", apiVal: "REFUND_POLICY" },
      { label: "Eligibility and preferred domain", apiVal: "ELIGIBILITY_AND_PREFERRED_DOMAIN" },
      { label: "Program details", apiVal: "PROGRAM_DETAILS" },
      { label: "Other question", apiVal: "PROGRAM_DETAILS" },
    ];

    expectedMappings.forEach(({ label, apiVal }) => {
      it(`maps topic "${label}" to API value "${apiVal}"`, async () => {
        PrivateApi.post.mockResolvedValueOnce({ data: { success: true } });

        render(<CorporateHelpModal isOpen={true} onClose={mockOnClose} />);

        fireEvent.change(screen.getByPlaceholderText("Your name"), {
          target: { name: "fullName", value: "Test User" },
        });
        fireEvent.change(screen.getByPlaceholderText("Your mobile number"), {
          target: { name: "mobileNumber", value: "9876543210" },
        });
        fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
          target: { name: "email", value: "test@example.com" },
        });
        fireEvent.change(screen.getByTestId("mock-topic-select"), {
          target: { value: label },
        });
        fireEvent.change(screen.getByPlaceholderText("Write your question here..."), {
          target: { name: "question", value: `Question about ${label}` },
        });

        const form = screen.getByRole("button", { name: /submit enquiry/i }).closest("form");
        fireEvent.submit(form);

        await waitFor(() => {
          expect(PrivateApi.post).toHaveBeenCalledWith(
            "/premium/corporate-launchpad/help-enquiries",
            {
              fullName: "Test User",
              mobileNumber: "9876543210",
              email: "test@example.com",
              topic: apiVal,
              question: `Question about ${label}`,
            }
          );
        });
      });
    });

    it("displays error if an unmapped or invalid topic is submitted", async () => {
      render(<CorporateHelpModal isOpen={true} onClose={mockOnClose} />);

      fireEvent.change(screen.getByPlaceholderText("Your name"), {
        target: { name: "fullName", value: "Test User" },
      });
      fireEvent.change(screen.getByPlaceholderText("Your mobile number"), {
        target: { name: "mobileNumber", value: "9876543210" },
      });
      fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
        target: { name: "email", value: "test@example.com" },
      });
      fireEvent.change(screen.getByTestId("mock-topic-select"), {
        target: { value: "Unknown Nonexistent Topic" },
      });
      fireEvent.change(screen.getByPlaceholderText("Write your question here..."), {
        target: { name: "question", value: "My query" },
      });

      const form = screen.getByRole("button", { name: /submit enquiry/i }).closest("form");
      fireEvent.submit(form);

      expect(await screen.findByText("Please select a valid topic")).toBeDefined();
      expect(PrivateApi.post).not.toHaveBeenCalled();
    });
  });

  describe("E. Successful API Submission", () => {
    it("handles successful response, shows toast, resets form, and closes modal", async () => {
      PrivateApi.post.mockResolvedValueOnce({
        data: { success: true, message: "Enquiry saved" },
      });

      render(<CorporateHelpModal isOpen={true} onClose={mockOnClose} />);

      fireEvent.change(screen.getByPlaceholderText("Your name"), {
        target: { name: "fullName", value: " John Doe " },
      });
      fireEvent.change(screen.getByPlaceholderText("Your mobile number"), {
        target: { name: "mobileNumber", value: " 9876543210 " },
      });
      fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
        target: { name: "email", value: " john@example.com " },
      });
      fireEvent.change(screen.getByTestId("mock-topic-select"), {
        target: { value: "Refund policy" },
      });
      fireEvent.change(screen.getByPlaceholderText("Write your question here..."), {
        target: { name: "question", value: " Can I get a refund? " },
      });

      const form = screen.getByRole("button", { name: /submit enquiry/i }).closest("form");
      fireEvent.submit(form);

      await waitFor(() => {
        expect(PrivateApi.post).toHaveBeenCalledWith(
          "/premium/corporate-launchpad/help-enquiries",
          {
            fullName: "John Doe",
            mobileNumber: "9876543210",
            email: "john@example.com",
            topic: "REFUND_POLICY",
            question: "Can I get a refund?",
          }
        );
      });

      expect(toast.success).toHaveBeenCalledWith(
        "Your enquiry has been submitted! Our team will contact you shortly."
      );
      expect(mockOnClose).toHaveBeenCalled();
    });
  });

  describe("F. API Error Handling", () => {
    it("handles API response with success === false and custom message", async () => {
      PrivateApi.post.mockResolvedValueOnce({
        data: { success: false, message: "Server rejected request" },
      });

      render(<CorporateHelpModal isOpen={true} onClose={mockOnClose} />);

      fireEvent.change(screen.getByPlaceholderText("Your name"), {
        target: { name: "fullName", value: "Bob" },
      });
      fireEvent.change(screen.getByPlaceholderText("Your mobile number"), {
        target: { name: "mobileNumber", value: "9876543210" },
      });
      fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
        target: { name: "email", value: "bob@example.com" },
      });
      fireEvent.change(screen.getByTestId("mock-topic-select"), {
        target: { value: "Program details" },
      });
      fireEvent.change(screen.getByPlaceholderText("Write your question here..."), {
        target: { name: "question", value: "Question" },
      });

      const form = screen.getByRole("button", { name: /submit enquiry/i }).closest("form");
      fireEvent.submit(form);

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith("Server rejected request");
      });
      expect(mockOnClose).not.toHaveBeenCalled();
    });

    it("handles API response with success === false and fallback message", async () => {
      PrivateApi.post.mockResolvedValueOnce({
        data: { success: false },
      });

      render(<CorporateHelpModal isOpen={true} onClose={mockOnClose} />);

      fireEvent.change(screen.getByPlaceholderText("Your name"), {
        target: { name: "fullName", value: "Bob" },
      });
      fireEvent.change(screen.getByPlaceholderText("Your mobile number"), {
        target: { name: "mobileNumber", value: "9876543210" },
      });
      fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
        target: { name: "email", value: "bob@example.com" },
      });
      fireEvent.change(screen.getByTestId("mock-topic-select"), {
        target: { value: "Program details" },
      });
      fireEvent.change(screen.getByPlaceholderText("Write your question here..."), {
        target: { name: "question", value: "Question" },
      });

      const form = screen.getByRole("button", { name: /submit enquiry/i }).closest("form");
      fireEvent.submit(form);

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(
          "Failed to submit enquiry. Please try again."
        );
      });
      expect(mockOnClose).not.toHaveBeenCalled();
    });

    it("handles network error rejection gracefully", async () => {
      const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      PrivateApi.post.mockRejectedValueOnce(new Error("Network timeout"));

      render(<CorporateHelpModal isOpen={true} onClose={mockOnClose} />);

      fireEvent.change(screen.getByPlaceholderText("Your name"), {
        target: { name: "fullName", value: "Bob" },
      });
      fireEvent.change(screen.getByPlaceholderText("Your mobile number"), {
        target: { name: "mobileNumber", value: "9876543210" },
      });
      fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
        target: { name: "email", value: "bob@example.com" },
      });
      fireEvent.change(screen.getByTestId("mock-topic-select"), {
        target: { value: "Program details" },
      });
      fireEvent.change(screen.getByPlaceholderText("Write your question here..."), {
        target: { name: "question", value: "Question" },
      });

      const form = screen.getByRole("button", { name: /submit enquiry/i }).closest("form");
      fireEvent.submit(form);

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith("An error occurred. Please try again.");
      });
      expect(consoleErrorSpy).toHaveBeenCalled();
      expect(mockOnClose).not.toHaveBeenCalled();
      consoleErrorSpy.mockRestore();
    });
  });

  const fillAndSubmitHelpForm = (topicLabel, questionText) => {
    fireEvent.change(screen.getByPlaceholderText("Your name"), {
      target: { name: "fullName", value: "User" },
    });
    fireEvent.change(screen.getByPlaceholderText("Your mobile number"), {
      target: { name: "mobileNumber", value: "9876543210" },
    });
    fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
      target: { name: "email", value: "user@example.com" },
    });
    fireEvent.change(screen.getByTestId("mock-topic-select"), {
      target: { value: topicLabel },
    });
    fireEvent.change(screen.getByPlaceholderText("Write your question here..."), {
      target: { name: "question", value: questionText },
    });
    fireEvent.submit(
      screen.getByRole("button", { name: /submit enquiry/i }).closest("form")
    );
  };

  describe("G. Loading and Disabled States", () => {
    it("disables buttons and shows spinner while submitting", async () => {
      let resolvePromise;
      PrivateApi.post.mockReturnValue(
        new Promise((resolve) => {
          resolvePromise = resolve;
        })
      );

      render(<CorporateHelpModal isOpen={true} onClose={mockOnClose} />);

      const submitBtn = screen.getByRole("button", { name: /submit enquiry/i });
      const cancelBtn = screen.getByRole("button", { name: /cancel/i });
      fillAndSubmitHelpForm("Program details", "Details query");

      expect(screen.getByText("Loading...")).toBeDefined();
      expect(submitBtn.disabled).toBe(true);
      expect(cancelBtn.disabled).toBe(true);

      resolvePromise({ data: { success: true } });
      await waitFor(() => {
        expect(submitBtn.disabled).toBe(false);
      });
    });

    it("uses current plan registration fee and deployment commitment when programData is provided", async () => {
      PrivateApi.post.mockResolvedValue({ data: { success: true } });

      render(
        <CorporateHelpModal
          isOpen={true}
          onClose={mockOnClose}
          programData={{
            price: 120000,
            registrationCharge: 2500,
            deploymentCommitment: 45,
          }}
        />
      );

      const options = JSON.parse(
        screen.getByTestId("mock-select-wrapper").getAttribute("data-options")
      );
      expect(options).toContain("₹2,500 registration fee");
      expect(options).toContain("45-day deployment commitment");

      fillAndSubmitHelpForm("₹2,500 registration fee", "Fee query");

      await waitFor(() => {
        expect(PrivateApi.post).toHaveBeenCalledWith(
          "/premium/corporate-launchpad/help-enquiries",
          expect.objectContaining({ topic: "REGISTRATION_FEE" })
        );
      });
    });
  });
});
