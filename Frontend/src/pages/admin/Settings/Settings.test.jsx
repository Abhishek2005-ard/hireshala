import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, beforeEach, test, expect, vi } from "vitest";
import Settings from "./Settings";

vi.mock("react-hot-toast", () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe("Admin Settings page", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  test("renders read-only fields without Edit Settings or Update Profile buttons", () => {
    render(React.createElement(Settings));

    expect(screen.queryByRole("button", { name: /edit settings/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /update profile/i })).not.toBeInTheDocument();

    expect(screen.getAllByText("Hireshala").length).toBeGreaterThan(0);
    expect(screen.getByText("support@Hireshala.com")).toBeInTheDocument();
    expect(screen.getByText("+91 98765 43210")).toBeInTheDocument();
    expect(screen.getByText("+91 98123 45678")).toBeInTheDocument();
  });

  test("allows changing and persisting Default Pagination Limit", async () => {
    render(React.createElement(Settings));

    const select = screen.getByLabelText(/default pagination limit/i);
    expect(select).toHaveValue("25 items per page");

    await userEvent.selectOptions(select, "50 items per page");
    expect(select).toHaveValue("50 items per page");
    expect(localStorage.getItem("adminDefaultPaginationLimit")).toBe("50 items per page");
  });

  test("keeps Change Password button interactive", async () => {
    render(React.createElement(Settings));

    const changePasswordBtn = screen.getByRole("button", { name: /change password/i });
    expect(changePasswordBtn).toBeInTheDocument();
    await userEvent.click(changePasswordBtn);
  });
});