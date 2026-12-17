import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, renderHook, act } from "@testing-library/react";
import toast from "react-hot-toast";
import SubAdminManagement from "../SubAdminManagement";
import CreateSubAdminModal from "../components/CreateSubAdminModal";
import { useSubAdmins } from "../hooks/useSubAdmins";
import { clearPendingLoginRedirect } from "../../../../utils/privateApi";

// Mock react-hot-toast
vi.mock("react-hot-toast", () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

// Mock exportToCsv
vi.mock("../../../components/admin/common", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    exportToCsv: vi.fn(),
  };
});

afterEach(() => {
  clearPendingLoginRedirect();
});

describe("SubAdminManagement Component", () => {
  it("renders SubAdminManagement without crashing", () => {
    render(<SubAdminManagement />);
    expect(screen.getByText("Sub Admin Accounts")).toBeInTheDocument();
    expect(screen.getByText("Total Sub Admin Accounts")).toBeInTheDocument();
    expect(screen.getByText("Active Sub Admins")).toBeInTheDocument();
    expect(screen.getByText("Inactive Sub Admins")).toBeInTheDocument();
  });

  it("renders Export CSV button with label and icon", () => {
    render(<SubAdminManagement />);
    const exportBtn = screen.getByRole("button", { name: /Export CSV/i });
    expect(exportBtn).toBeInTheDocument();
    expect(exportBtn).toHaveTextContent("Export CSV");
  });

  it("handles Export CSV button click without error", () => {
    render(<SubAdminManagement />);
    const exportBtn = screen.getByRole("button", { name: /Export CSV/i });
    fireEvent.click(exportBtn);
    // Should not throw or crash
    expect(exportBtn).toBeInTheDocument();
  });

  it("filters sub admin list when typing in search bar", () => {
    render(<SubAdminManagement />);
    const searchInput = screen.getByPlaceholderText(/Search name, email, or role.../i);
    expect(searchInput).toBeInTheDocument();
    fireEvent.change(searchInput, { target: { value: "Rohan" } });
    expect(searchInput).toHaveValue("Rohan");
  });

  it("limits pagination pageSizeOptions to <= 100", () => {
    render(<SubAdminManagement />);
    const rowsSelect = screen.getByLabelText("Rows per page");
    const optionValues = Array.from(rowsSelect.querySelectorAll("option")).map((o) =>
      Number(o.value)
    );
    expect(optionValues).toEqual([10, 25, 50, 100]);
  });
});

describe("CreateSubAdminModal validation & fields", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("hides Mobile Number input and does not pass mobile on save", async () => {
    const onSave = vi.fn().mockResolvedValue(true);
    const onClose = vi.fn();

    render(
      <CreateSubAdminModal
        isOpen
        mode="create"
        roles={[{ id: "r1", name: "Manager" }]}
        onClose={onClose}
        onSave={onSave}
      />
    );

    expect(screen.queryByPlaceholderText(/Enter mobile number/i)).toBeNull();

    fireEvent.change(screen.getByPlaceholderText("Enter full name"), {
      target: { value: "Rohan Sharma" },
    });
    fireEvent.change(screen.getByPlaceholderText("Enter email address"), {
      target: { value: "rohan@example.com" },
    });
    fireEvent.change(screen.getAllByRole("combobox")[0], {
      target: { value: "r1" },
    });
    fireEvent.change(screen.getByPlaceholderText("Minimum 8 characters"), {
      target: { value: "Password@123" },
    });
    fireEvent.change(screen.getByPlaceholderText("Re-enter password"), {
      target: { value: "Password@123" },
    });

    // Pick today's date via ExpiryDatePicker
    fireEvent.click(screen.getByText("dd/mm/yyyy"));
    fireEvent.click(
      screen.getByRole("button", { name: String(new Date().getDate()) })
    );

    // Tick Dashboard permission
    fireEvent.click(screen.getByLabelText(/Dashboard/i));

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
    });

    expect(onSave).toHaveBeenCalledTimes(1);
    expect("mobile" in onSave.mock.calls[0][0]).toBe(false);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("enforces fullName 2..120, password 8..128, and >=1 supported permission on create", () => {
    const onSave = vi.fn();
    render(
      <CreateSubAdminModal
        isOpen
        mode="create"
        roles={[{ id: "r1", name: "Manager" }]}
        onClose={vi.fn()}
        onSave={onSave}
      />
    );

    fireEvent.change(screen.getByPlaceholderText("Enter full name"), {
      target: { value: "A" },
    });
    fireEvent.change(screen.getByPlaceholderText("Enter email address"), {
      target: { value: "rohan@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("Minimum 8 characters"), {
      target: { value: "a".repeat(129) },
    });

    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

    expect(
      screen.getByText("Full name must be between 2 and 120 characters")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Password must be between 8 and 128 characters")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Please select at least one supported module permission")
    ).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();

    fireEvent.change(screen.getByPlaceholderText("Enter full name"), {
      target: { value: "A".repeat(121) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
    expect(
      screen.getByText("Full name must be between 2 and 120 characters")
    ).toBeInTheDocument();
  });

  it("enforces password <= 128 on edit only when a new password is entered", async () => {
    const onSave = vi.fn().mockResolvedValue(true);
    render(
      <CreateSubAdminModal
        isOpen
        mode="edit"
        initialData={{
          id: "sub-1",
          name: "Rohan Sharma",
          email: "rohan@example.com",
          roleId: "r1",
          role: "Manager",
          date: "2030-05-20",
          isActive: true,
          status: "Active",
          permissions: {},
          rawPermissions: [],
        }}
        roles={[{ id: "r1", name: "Manager" }]}
        onClose={vi.fn()}
        onSave={onSave}
      />
    );

    fireEvent.change(screen.getByPlaceholderText("Leave blank to keep current"), {
      target: { value: "a".repeat(129) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));
    expect(
      screen.getByText("Password must be between 8 and 128 characters")
    ).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();

    fireEvent.change(screen.getByPlaceholderText("Leave blank to keep current"), {
      target: { value: "" },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));
    });
    expect(onSave).toHaveBeenCalledTimes(1);
  });
});

describe("useSubAdmins clamping & saveSubAdmin error handling", () => {
  it("clamps rowsPerPage to 100 and catches invalid expiryDate in saveSubAdmin", async () => {
    const { result } = renderHook(() => useSubAdmins());

    act(() => {
      result.current.handleRowsPerPageChange(500);
    });
    expect(result.current.rowsPerPage).toBe(100);

    let ok;
    await act(async () => {
      ok = await result.current.saveSubAdmin(
        {
          fullName: "Rohan Sharma",
          email: "rohan@example.com",
          roleId: "r1",
          expiryDate: "not-a-date",
          accountStatus: "Active",
          permissions: { dashboard: { page: true, view: true, edit: false } },
        },
        "create"
      );
    });

    expect(ok).toBe(false);
    expect(toast.error).toHaveBeenCalledWith("Invalid expiry date.");
  });

  it("validates required empty fields, invalid email format, and mismatched passwords", () => {
    const onSave = vi.fn();
    render(
      <CreateSubAdminModal
        isOpen
        mode="create"
        roles={[{ id: "r1", name: "Manager" }]}
        onClose={vi.fn()}
        onSave={onSave}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
    expect(screen.getByText("Full name is required")).toBeInTheDocument();
    expect(screen.getByText("Email ID is required")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("Enter email address"), {
      target: { value: "invalid-email" },
    });
    fireEvent.change(screen.getByPlaceholderText("Minimum 8 characters"), {
      target: { value: "Password@123" },
    });
    fireEvent.change(screen.getByPlaceholderText("Re-enter password"), {
      target: { value: "Mismatch@123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

    expect(screen.getByText("Please enter a valid email address")).toBeInTheDocument();
    expect(screen.getByText("Passwords do not match")).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("toggles Export CSV Access switch and passes canExportCsv on save", async () => {
    const onSave = vi.fn().mockResolvedValue(true);
    render(
      <CreateSubAdminModal
        isOpen
        mode="create"
        roles={[{ id: "r1", name: "Manager" }]}
        onClose={vi.fn()}
        onSave={onSave}
      />
    );

    const toggle = screen.getByRole("switch", { name: "Allow Export CSV" });
    expect(toggle).toHaveAttribute("aria-checked", "false");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-checked", "true");

    fireEvent.change(screen.getByPlaceholderText("Enter full name"), {
      target: { value: "Rohan Sharma" },
    });
    fireEvent.change(screen.getByPlaceholderText("Enter email address"), {
      target: { value: "rohan@example.com" },
    });
    fireEvent.change(screen.getAllByRole("combobox")[0], {
      target: { value: "r1" },
    });
    fireEvent.change(screen.getByPlaceholderText("Minimum 8 characters"), {
      target: { value: "Password@123" },
    });
    fireEvent.change(screen.getByPlaceholderText("Re-enter password"), {
      target: { value: "Password@123" },
    });
    fireEvent.click(screen.getByText("dd/mm/yyyy"));
    fireEvent.click(
      screen.getByRole("button", { name: String(new Date().getDate()) })
    );
    fireEvent.click(screen.getByLabelText(/Dashboard/i));

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
    });

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0][0].canExportCsv).toBe(true);
  });

  it("accepts today's date and future dates in ExpiryDatePicker and rejects past dates", async () => {
    const pad = (n) => String(n).padStart(2, "0");
    const now = new Date();
    const todayIso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const futureMonth = new Date(now.getFullYear(), now.getMonth() + 1, 15);
    const futureIso = `${futureMonth.getFullYear()}-${pad(futureMonth.getMonth() + 1)}-15`;

    const onSave = vi.fn().mockResolvedValue(true);
    const { container } = render(
      <CreateSubAdminModal
        isOpen
        mode="create"
        roles={[{ id: "r1", name: "Manager" }]}
        onClose={vi.fn()}
        onSave={onSave}
      />
    );

    fireEvent.change(screen.getByPlaceholderText("Enter full name"), {
      target: { value: "Rohan Sharma" },
    });
    fireEvent.change(screen.getByPlaceholderText("Enter email address"), {
      target: { value: "rohan@example.com" },
    });
    fireEvent.change(screen.getAllByRole("combobox")[0], {
      target: { value: "r1" },
    });
    fireEvent.change(screen.getByPlaceholderText("Minimum 8 characters"), {
      target: { value: "Password@123" },
    });
    fireEvent.change(screen.getByPlaceholderText("Re-enter password"), {
      target: { value: "Password@123" },
    });
    fireEvent.click(screen.getByLabelText(/Dashboard/i));

    // Open calendar: previous month's dates must be disabled and not selectable
    fireEvent.click(screen.getByText("dd/mm/yyyy"));
    const calendarPopup = container.querySelector(".w-\\[280px\\]");
    const navButtons = calendarPopup.querySelectorAll("button");
    const prevMonthBtn = navButtons[0];
    const nextMonthBtn = navButtons[1];

    fireEvent.click(prevMonthBtn);
    const pastDayBtn = screen.getByRole("button", { name: "15" });
    expect(pastDayBtn).toBeDisabled();
    fireEvent.click(pastDayBtn);
    expect(screen.getByText("dd/mm/yyyy")).toBeInTheDocument();

    // Return to current month and select today's date
    fireEvent.click(nextMonthBtn);
    const todayBtn = screen.getByRole("button", { name: String(now.getDate()) });
    expect(todayBtn).toBeEnabled();
    fireEvent.click(todayBtn);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
    });
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0][0].expiryDate).toBe(todayIso);

    // Selecting a future date in the next month also works
    fireEvent.click(screen.getByRole("button", { name: /\d{2}\/\d{2}\/\d{4}/ }));
    const popupAgain = container.querySelector(".w-\\[280px\\]");
    fireEvent.click(popupAgain.querySelectorAll("button")[1]);
    fireEvent.click(screen.getByRole("button", { name: "15" }));

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
    });
    expect(onSave).toHaveBeenCalledTimes(2);
    expect(onSave.mock.calls[1][0].expiryDate).toBe(futureIso);
  });

  it("displays validation error and prevents submission when a past or invalid expiry date is present on create", async () => {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    const yesterdayIso = `${yesterday.getFullYear()}-${pad(yesterday.getMonth() + 1)}-${pad(yesterday.getDate())}`;

    const onSave = vi.fn().mockResolvedValue(true);
    const { rerender } = render(
      <CreateSubAdminModal
        key="past"
        isOpen
        mode="create"
        initialData={{ date: yesterdayIso }}
        roles={[{ id: "r1", name: "Manager" }]}
        onClose={vi.fn()}
        onSave={onSave}
      />
    );

    fireEvent.change(screen.getByPlaceholderText("Enter full name"), {
      target: { value: "Rohan Sharma" },
    });
    fireEvent.change(screen.getByPlaceholderText("Enter email address"), {
      target: { value: "rohan@example.com" },
    });
    fireEvent.change(screen.getAllByRole("combobox")[0], {
      target: { value: "r1" },
    });
    fireEvent.change(screen.getByPlaceholderText("Minimum 8 characters"), {
      target: { value: "Password@123" },
    });
    fireEvent.change(screen.getByPlaceholderText("Re-enter password"), {
      target: { value: "Password@123" },
    });
    fireEvent.click(screen.getByLabelText(/Dashboard/i));

    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
    expect(
      screen.getByText("Expiry date cannot be earlier than the current date.")
    ).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();

    rerender(
      <CreateSubAdminModal
        key="invalid"
        isOpen
        mode="create"
        initialData={{ date: "2026-02-30" }}
        roles={[{ id: "r1", name: "Manager" }]}
        onClose={vi.fn()}
        onSave={onSave}
      />
    );

    fireEvent.change(screen.getByPlaceholderText("Enter full name"), {
      target: { value: "Rohan Sharma" },
    });
    fireEvent.change(screen.getByPlaceholderText("Enter email address"), {
      target: { value: "rohan@example.com" },
    });
    fireEvent.change(screen.getAllByRole("combobox")[0], {
      target: { value: "r1" },
    });
    fireEvent.change(screen.getByPlaceholderText("Minimum 8 characters"), {
      target: { value: "Password@123" },
    });
    fireEvent.change(screen.getByPlaceholderText("Re-enter password"), {
      target: { value: "Password@123" },
    });
    fireEvent.click(screen.getByLabelText(/Dashboard/i));

    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
    expect(screen.getByText("Invalid expiry date.")).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });
});
