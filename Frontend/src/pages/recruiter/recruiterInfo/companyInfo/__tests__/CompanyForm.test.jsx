import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import CompanyForm from "../CompanyForm";

const h = vi.hoisted(() => ({ get: vi.fn(), save: vi.fn() }));

vi.mock("../../../../../utils/privateApi", () => ({ default: { get: h.get } }));
vi.mock("../../../../../services/recuriter/recruiter-profile", () => ({
  companyInfo: h.save,
}));

const filledCompany = {
  organizationName: "Acme Inc",
  officialEmail: "hr@acme.com",
  contactNumber: "9876543210",
  industry: "Technology",
  companySize: "51-200",
  headquartersLocation: "Pune",
  fullAddress: "MG Road, Pune",
};

const respondWith = (company) => h.get.mockResolvedValue({ data: { data: company } });

const NOTICE = /already filled in and can't be changed here/i;

describe("CompanyForm - locked company", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("shows the notice, read-only fields and a Continue button for a filled company", async () => {
    respondWith(filledCompany);

    render(<CompanyForm onSubmitSuccess={vi.fn()} onCancel={vi.fn()} />);

    expect(await screen.findByText(NOTICE)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /continue to dashboard/i })).toBeEnabled();
    expect(screen.getByLabelText(/official company email/i)).toBeDisabled();
    expect(screen.queryByRole("button", { name: /complete profile/i })).not.toBeInTheDocument();
  });

  it("continues to the dashboard without saving anything", async () => {
    respondWith(filledCompany);
    const onSubmitSuccess = vi.fn();

    render(<CompanyForm onSubmitSuccess={onSubmitSuccess} onCancel={vi.fn()} />);

    fireEvent.click(await screen.findByRole("button", { name: /continue to dashboard/i }));

    expect(onSubmitSuccess).toHaveBeenCalledTimes(1);
    expect(h.save).not.toHaveBeenCalled();
  });

  it("keeps the Back button working", async () => {
    respondWith(filledCompany);
    const onCancel = vi.fn();

    render(<CompanyForm onSubmitSuccess={vi.fn()} onCancel={onCancel} />);

    await screen.findByText(NOTICE);
    fireEvent.click(screen.getByRole("button", { name: /back/i }));

    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

describe("CompanyForm - company still being filled in", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("stays editable when the company only has the signup placeholder number", async () => {
    respondWith({ ...filledCompany, contactNumber: "0000000000", companySize: "" });

    render(<CompanyForm onSubmitSuccess={vi.fn()} onCancel={vi.fn()} />);

    await waitFor(() => expect(h.get).toHaveBeenCalled());
    expect(await screen.findByRole("button", { name: /complete profile/i })).toBeInTheDocument();
    expect(screen.queryByText(NOTICE)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/official company email/i)).toBeEnabled();
  });

  it("stays editable for a recruiter with no company yet", async () => {
    h.get.mockRejectedValue(new Error("not found"));

    render(<CompanyForm onSubmitSuccess={vi.fn()} onCancel={vi.fn()} />);

    expect(await screen.findByRole("button", { name: /complete profile/i })).toBeInTheDocument();
    expect(screen.queryByText(NOTICE)).not.toBeInTheDocument();
  });
});

describe("CompanyForm - details already filled by someone else", () => {
  const PARTIAL_NOTICE = /some company details were already filled in/i;

  // The signup placeholder number and the registration number are still empty.
  const partlyFilled = {
    ...filledCompany,
    contactNumber: "0000000000",
    registrationNumber: "",
    cinNumber: "234567876543234567",
    lockedFields: ["organizationName", "officialEmail", "industry", "companySize", "headquartersLocation", "fullAddress", "cinNumber"],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("shows the filled details as read-only and leaves the empty ones editable", async () => {
    respondWith(partlyFilled);

    render(<CompanyForm onSubmitSuccess={vi.fn()} onCancel={vi.fn()} />);

    expect(await screen.findByText(PARTIAL_NOTICE)).toBeInTheDocument();
    expect(screen.getByLabelText(/official company email/i)).toHaveAttribute("readonly");
    expect(screen.getByLabelText(/^cin number/i)).toHaveAttribute("readonly");
    expect(screen.getByLabelText(/headquarters location/i)).toHaveAttribute("readonly");
    expect(screen.getByLabelText(/company size/i)).toHaveAttribute("aria-readonly", "true");

    expect(screen.getByLabelText(/registration number/i)).not.toHaveAttribute("readonly");
    expect(screen.getByLabelText(/company contact number/i)).not.toHaveAttribute("readonly");
    expect(screen.getByRole("button", { name: /complete profile/i })).toBeInTheDocument();
  });

  it("does not let the company name be edited or a directory company be picked", async () => {
    respondWith(partlyFilled);

    render(<CompanyForm onSubmitSuccess={vi.fn()} onCancel={vi.fn()} />);

    const name = await screen.findByLabelText(/company name/i);
    expect(name).toHaveAttribute("readonly");

    fireEvent.change(name, { target: { value: "Another Co" } });
    fireEvent.focus(name);
    fireEvent.click(name);
    fireEvent.click(screen.getByTitle(/view directory companies/i));

    expect(name).toHaveValue("Acme Inc");
    expect(screen.queryByText(/directory companies/i)).not.toBeInTheDocument();
  });

  it("blocks changing a locked company size from the keyboard or mouse", async () => {
    respondWith(partlyFilled);

    render(<CompanyForm onSubmitSuccess={vi.fn()} onCancel={vi.fn()} />);

    const size = await screen.findByLabelText(/company size/i);
    const mouseDown = fireEvent.mouseDown(size);
    const keyDown = fireEvent.keyDown(size, { key: "ArrowDown" });

    expect(mouseDown).toBe(false); // the default action was cancelled
    expect(keyDown).toBe(false);
  });

  it("shows no partial-lock notice and no read-only fields when nothing is locked", async () => {
    respondWith({ ...partlyFilled, lockedFields: [] });

    render(<CompanyForm onSubmitSuccess={vi.fn()} onCancel={vi.fn()} />);

    await waitFor(() => expect(h.get).toHaveBeenCalled());
    await screen.findByRole("button", { name: /complete profile/i });
    expect(screen.queryByText(PARTIAL_NOTICE)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/official company email/i)).not.toHaveAttribute("readonly");
  });

  it("treats a missing or invalid lock list as nothing locked", async () => {
    respondWith({ ...partlyFilled, lockedFields: "nope" });

    render(<CompanyForm onSubmitSuccess={vi.fn()} onCancel={vi.fn()} />);

    await screen.findByRole("button", { name: /complete profile/i });
    expect(screen.queryByText(PARTIAL_NOTICE)).not.toBeInTheDocument();
  });

  it("does not show the partial notice on a fully locked company", async () => {
    respondWith({ ...filledCompany, lockedFields: ["officialEmail"] });

    render(<CompanyForm onSubmitSuccess={vi.fn()} onCancel={vi.fn()} />);

    expect(await screen.findByText(NOTICE)).toBeInTheDocument();
    expect(screen.queryByText(PARTIAL_NOTICE)).not.toBeInTheDocument();
  });
});

describe("CompanyForm - headquartersLocation validation", () => {
  const INVALID_HQ_MSG =
    "Please enter a valid headquarters location containing at least one alphabetic character.";

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  const fillRequiredFieldsExceptHq = async () => {
    await screen.findByRole("button", { name: /complete profile/i });
    fireEvent.change(screen.getByLabelText(/company name/i), {
      target: { value: "Acme Inc" },
    });
    fireEvent.change(screen.getByLabelText(/official company email/i), {
      target: { value: "hr@acme.com" },
    });
    fireEvent.change(screen.getByLabelText(/company contact number/i), {
      target: { value: "9876543210" },
    });
    fireEvent.change(screen.getByLabelText(/company size/i), {
      target: { value: "51-200" },
    });
    fireEvent.change(screen.getByLabelText(/full company address/i), {
      target: { value: "MG Road, Bengaluru 560001" },
    });
  };

  it.each([
    "Bangalore",
    "Bengaluru",
    "Bangalore 560001",
    "Sector 18, Noida",
    "Plot 12, Phase-2",
    "12/A, MG Road",
    "New Delhi",
  ])("accepts valid headquarters location '%s' and saves company info", async (validLocation) => {
    h.get.mockRejectedValue(new Error("not found"));
    h.save.mockResolvedValue({ success: true, data: {} });
    const onSubmitSuccess = vi.fn();

    render(<CompanyForm onSubmitSuccess={onSubmitSuccess} onCancel={vi.fn()} />);
    await fillRequiredFieldsExceptHq();

    const hqInput = screen.getByLabelText(/headquarters location/i);
    fireEvent.change(hqInput, { target: { value: validLocation } });
    fireEvent.blur(hqInput);
    fireEvent.click(screen.getByRole("button", { name: /complete profile/i }));

    await waitFor(() => expect(h.save).toHaveBeenCalledTimes(1));
    expect(h.save.mock.calls[0][0].headquartersLocation).toBe(validLocation);
    expect(h.save.mock.calls[0][0].location).toBe(validLocation);
    expect(onSubmitSuccess).toHaveBeenCalledTimes(1);
  });

  it.each(["123456", "000000", "123-456"])(
    "rejects numbers-only/non-alphabetic value '%s' and prevents saving",
    async (invalidLocation) => {
      h.get.mockRejectedValue(new Error("not found"));
      const onSubmitSuccess = vi.fn();

      render(<CompanyForm onSubmitSuccess={onSubmitSuccess} onCancel={vi.fn()} />);
      await fillRequiredFieldsExceptHq();

      const hqInput = screen.getByLabelText(/headquarters location/i);
      fireEvent.change(hqInput, { target: { value: invalidLocation } });
      fireEvent.blur(hqInput);

      expect(await screen.findByText(INVALID_HQ_MSG)).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: /complete profile/i }));
      await waitFor(() => expect(h.save).not.toHaveBeenCalled());
      expect(onSubmitSuccess).not.toHaveBeenCalled();
    }
  );

  it.each(["", "   "])(
    "rejects empty or whitespace-only input '%s' and prevents saving",
    async (blankLocation) => {
      h.get.mockRejectedValue(new Error("not found"));
      const onSubmitSuccess = vi.fn();

      render(<CompanyForm onSubmitSuccess={onSubmitSuccess} onCancel={vi.fn()} />);
      await fillRequiredFieldsExceptHq();

      const hqInput = screen.getByLabelText(/headquarters location/i);
      fireEvent.change(hqInput, { target: { value: blankLocation } });
      fireEvent.blur(hqInput);

      expect(
        await screen.findByText("Headquarters Location is required")
      ).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: /complete profile/i }));
      await waitFor(() => expect(h.save).not.toHaveBeenCalled());
      expect(onSubmitSuccess).not.toHaveBeenCalled();
    }
  );
});
