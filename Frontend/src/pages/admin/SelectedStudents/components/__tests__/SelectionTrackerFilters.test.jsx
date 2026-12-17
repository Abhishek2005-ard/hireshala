import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import SelectionTrackerFilters from "../SelectionTrackerFilters";
import { tokenStorage } from "../../../../../utils/helper/tokenStorage";

describe("SelectionTrackerFilters", () => {
  const props = () => ({
    activeTabTitle: "All Selections",
    recordsCount: 2,
    uniqueCount: 2,
    filters: {
      search: "",
      company: "All companies",
      location: "All locations",
      workMode: "All work modes",
      joiningStatus: "All statuses",
      dateFrom: "",
      dateTo: "",
      recruiter: "All recruiters",
    },
    filterOptions: {
      companies: ["Acme"],
      locations: ["Bhopal"],
      workModes: ["Hybrid"],
      joiningStatuses: ["Selected", "Joined"],
      recruiters: ["Priya Mehta"],
    },
    onFilterChange: vi.fn(),
    onResetFilters: vi.fn(),
    onExportFiltered: vi.fn(),
  });

  beforeEach(() => {
    vi.clearAllMocks();
    tokenStorage.setVerifiedUser({ role: "admin", canExportCsv: true });
  });

  it("renders Reset Filters immediately before Export filtered and calls onResetFilters", () => {
    const p = props();
    render(<SelectionTrackerFilters {...p} />);

    const resetBtn = screen.getByRole("button", { name: "Reset Filters" });
    const exportBtn = screen.getByRole("button", { name: "Export filtered" });
    expect(resetBtn).toBeDefined();
    expect(exportBtn).toBeDefined();
    expect(resetBtn.nextElementSibling).toBe(exportBtn);

    fireEvent.click(resetBtn);
    expect(p.onResetFilters).toHaveBeenCalledOnce();
  });

  it("renders live options and reports every filter change", () => {
    const p = props();
    render(<SelectionTrackerFilters {...p} />);

    expect(screen.getByText("2 selection records · 2 unique students")).toBeDefined();
    expect(screen.getByRole("option", { name: "Acme" })).toBeDefined();
    expect(screen.getByRole("option", { name: "Hybrid" })).toBeDefined();

    fireEvent.change(screen.getByPlaceholderText(/Student, ID, mobile/), {
      target: { value: "aarav" },
    });
    fireEvent.change(screen.getByLabelText("Company"), { target: { value: "Acme" } });
    fireEvent.change(screen.getByLabelText("Location"), { target: { value: "Bhopal" } });
    fireEvent.change(screen.getByLabelText("Work mode"), { target: { value: "Hybrid" } });
    fireEvent.change(screen.getByLabelText("Joining status"), {
      target: { value: "Joined" },
    });
    fireEvent.change(screen.getByLabelText("Recruiter"), {
      target: { value: "Priya Mehta" },
    });
    fireEvent.change(screen.getByLabelText("Selection date from"), {
      target: { value: "2026-10-01" },
    });
    fireEvent.change(screen.getByLabelText("Selection date to"), {
      target: { value: "2026-10-31" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Export filtered" }));

    expect(p.onFilterChange).toHaveBeenCalledWith("search", "aarav");
    expect(p.onFilterChange).toHaveBeenCalledWith("company", "Acme");
    expect(p.onFilterChange).toHaveBeenCalledWith("location", "Bhopal");
    expect(p.onFilterChange).toHaveBeenCalledWith("workMode", "Hybrid");
    expect(p.onFilterChange).toHaveBeenCalledWith("joiningStatus", "Joined");
    expect(p.onFilterChange).toHaveBeenCalledWith("recruiter", "Priya Mehta");
    expect(p.onFilterChange).toHaveBeenCalledWith("dateFrom", "2026-10-01");
    expect(p.onFilterChange).toHaveBeenCalledWith("dateTo", "2026-10-31");
    expect(p.onExportFiltered).toHaveBeenCalledOnce();
  });

  it("opens date pickers from labels and falls back when showPicker is unavailable", () => {
    const p = props();
    render(<SelectionTrackerFilters {...p} />);

    const fromInput = screen.getByLabelText("Selection date from");
    fromInput.showPicker = vi.fn(() => {
      throw new Error("unsupported");
    });
    fireEvent.click(screen.getByText("Selection date from"));
    expect(document.activeElement).toBe(fromInput);

    const toInput = screen.getByLabelText("Selection date to");
    toInput.showPicker = vi.fn();
    fireEvent.click(screen.getByText("Selection date to"));
    expect(toInput.showPicker).toHaveBeenCalled();
  });

  it("disables export while loading", () => {
    render(<SelectionTrackerFilters {...props()} loading />);
    expect(screen.getByRole("button", { name: "Export filtered" }).disabled).toBe(true);
  });
});
