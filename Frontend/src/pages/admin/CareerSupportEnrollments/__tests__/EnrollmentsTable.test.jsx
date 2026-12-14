import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import EnrollmentsTable from "../components/EnrollmentsTable";

// NOTE: these mock paths must match the import paths used inside EnrollmentsTable.jsx
// (relative to THIS test file). If you move this test into a __tests__ folder,
// add one more "../" to both paths.
vi.mock("../../../../components/admin/common/ViewButton", () => ({
  default: ({ onClick, label }) => (
    <button data-testid="view-btn" onClick={onClick}>
      {label}
    </button>
  ),
}));

vi.mock("../../../../components/admin/common/CommonPagination", () => ({
  default: ({
    currentPage,
    totalPages,
    totalItems,
    rowsPerPage,
    onPageChange,
    onRowsPerPageChange,
  }) => (
    <div data-testid="pagination">
      <span data-testid="pg-current">{currentPage}</span>
      <span data-testid="pg-total-pages">{totalPages}</span>
      <span data-testid="pg-total-items">{totalItems}</span>
      <span data-testid="pg-rows">{rowsPerPage}</span>
      <button data-testid="pg-next" onClick={() => onPageChange?.(currentPage + 1)}>
        next
      </button>
      <button data-testid="pg-rows-change" onClick={() => onRowsPerPageChange?.(10)}>
        rows
      </button>
    </div>
  ),
}));

const makeRows = () => [
  {
    id: 1,
    uniqueId: "UID-001",
    enrollmentId: "UID-001",
    studentId: "STU-001",
    name: "Alice",
    email: "alice@example.com",
    mobile: "9000000001",
    subscriptionPlan: "Pro",
    enrollmentDate: "2025-01-01",
    expiryDate: "2026-01-01",
    status: "Active",
  },
  {
    id: 2,
    uniqueId: "UID-002",
    enrollmentId: "UID-002",
    studentId: "STU-002",
    name: "Bob",
    email: "bob@example.com",
    mobile: "9000000002",
    subscriptionPlan: "Basic",
    enrollmentDate: "2024-01-01",
    expiryDate: "2025-01-01",
    status: "Expired",
  },
];

describe("EnrollmentsTable", () => {
  let onView, onSort, onPageChange, onRowsPerPageChange;

  beforeEach(() => {
    onView = vi.fn();
    onSort = vi.fn();
    onPageChange = vi.fn();
    onRowsPerPageChange = vi.fn();
  });

  const renderTable = (props = {}) =>
    render(
      <EnrollmentsTable
        enrollments={makeRows()}
        onView={onView}
        onSort={onSort}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
        totalItems={2}
        {...props}
      />
    );

  describe("rendering", () => {
    it("renders all column headers", () => {
      renderTable();
      [
        "S.No.",
        "Enrollment ID",
        "Name",
        "Student ID",
        "Email ID",
        "Mobile No.",
        "Subscription Plan",
        "Enrollment Date",
        "Expiry Date",
        "Status",
        "Action",
      ].forEach((h) => expect(screen.getByText(h)).toBeInTheDocument());
    });

    it("renders row data", () => {
      renderTable();
      expect(screen.getByText("UID-001")).toBeInTheDocument();
      expect(screen.getByText("Alice")).toBeInTheDocument();
      expect(screen.getByText("alice@example.com")).toBeInTheDocument();
      expect(screen.getByText("9000000001")).toBeInTheDocument();
      expect(screen.getByText("Pro")).toBeInTheDocument();
      expect(screen.getAllByText("2025-01-01")).toHaveLength(2);
      expect(screen.getByText("2026-01-01")).toBeInTheDocument();
      expect(screen.getByText("Bob")).toBeInTheDocument();
    });

    it("shows Active and Expired status badges", () => {
      renderTable();
      expect(screen.getByText("Active")).toBeInTheDocument();
      expect(screen.getByText("Expired")).toBeInTheDocument();
    });

    it("treats any non-Expired status as Active", () => {
      const rows = [{ ...makeRows()[0], status: "Pending" }];
      renderTable({ enrollments: rows, totalItems: 1 });
      expect(screen.getByText("Active")).toBeInTheDocument();
      expect(screen.queryByText("Expired")).not.toBeInTheDocument();
    });

    it("renders with default props without crashing", () => {
      render(<EnrollmentsTable />);
      expect(
        screen.getByText("No enrollments found matching your criteria.")
      ).toBeInTheDocument();
      expect(screen.getByTestId("pagination")).toBeInTheDocument();
    });

    it("keeps Enrollment ID blank and formats 24-hex uniqueId as HS Student ID", () => {
      renderTable({
        enrollments: [
          {
            ...makeRows()[0],
            enrollmentId: undefined,
            studentId: undefined,
            uniqueId: "6b02d76841d84df9563e91ac",
          },
        ],
        totalItems: 1,
      });

      const cells = within(screen.getAllByRole("row")[1]).getAllByRole("cell");
      expect(cells[1]).toHaveTextContent("");
      expect(cells[2]).toHaveTextContent("Alice");
      expect(cells[3]).toHaveTextContent("HS3E91AC");
    });

    it("falls back to uniqueId-index key when row has no id", () => {
      const rows = [{ ...makeRows()[0], id: undefined }];
      renderTable({ enrollments: rows, totalItems: 1 });
      expect(screen.getByText("UID-001")).toBeInTheDocument();
    });
  });

  describe("empty state", () => {
    it("shows the default empty message", () => {
      renderTable({ enrollments: [], totalItems: 0 });
      expect(
        screen.getByText("No enrollments found matching your criteria.")
      ).toBeInTheDocument();
      expect(screen.queryByTestId("view-btn")).not.toBeInTheDocument();
    });

    it("shows a custom empty message", () => {
      renderTable({ enrollments: [], totalItems: 0, emptyMessage: "Nothing here" });
      expect(screen.getByText("Nothing here")).toBeInTheDocument();
    });
  });

  describe("serial numbers", () => {
    it("starts at 1 on the first page", () => {
      renderTable();
      const rows = screen.getAllByRole("row");
      // rows[0] is header
      expect(within(rows[1]).getAllByRole("cell")[0]).toHaveTextContent("1");
      expect(within(rows[2]).getAllByRole("cell")[0]).toHaveTextContent("2");
    });

    it("offsets serial numbers on later pages", () => {
      renderTable({ currentPage: 3, rowsPerPage: 5, totalItems: 20 });
      const rows = screen.getAllByRole("row");
      expect(within(rows[1]).getAllByRole("cell")[0]).toHaveTextContent("11");
      expect(within(rows[2]).getAllByRole("cell")[0]).toHaveTextContent("12");
    });
  });

  describe("sorting", () => {
    it.each([
      ["S.No.", "sNo"],
      ["Enrollment ID", "enrollmentId"],
      ["Name", "name"],
      ["Student ID", "studentId"],
      ["Email ID", "email"],
      ["Mobile No.", "mobile"],
      ["Subscription Plan", "subscriptionPlan"],
      ["Enrollment Date", "enrollmentDate"],
      ["Expiry Date", "expiryDate"],
    ])("clicking the %s header calls onSort('%s')", (label, key) => {
      renderTable();
      fireEvent.click(screen.getByText(label));
      expect(onSort).toHaveBeenCalledTimes(1);
      expect(onSort).toHaveBeenCalledWith(key);
    });

    it("does not throw when onSort is missing and S.No. header is clicked", () => {
      renderTable({ onSort: undefined });
      expect(() => fireEvent.click(screen.getByText("S.No."))).not.toThrow();
    });

    it("Status and Action headers are not sortable", () => {
      renderTable();
      fireEvent.click(screen.getByText("Status"));
      fireEvent.click(screen.getByText("Action"));
      expect(onSort).not.toHaveBeenCalled();
    });
  });

  describe("view action", () => {
    it("calls onView with the correct row", () => {
      renderTable();
      const buttons = screen.getAllByTestId("view-btn");
      expect(buttons).toHaveLength(2);

      fireEvent.click(buttons[0]);
      expect(onView).toHaveBeenCalledWith(expect.objectContaining({ id: 1, name: "Alice" }));

      fireEvent.click(buttons[1]);
      expect(onView).toHaveBeenLastCalledWith(expect.objectContaining({ id: 2, name: "Bob" }));
    });

    it("renders the View label", () => {
      renderTable();
      expect(screen.getAllByText("View")).toHaveLength(2);
    });
  });

  describe("pagination", () => {
    it("passes the correct props to CommonPagination", () => {
      renderTable({ currentPage: 2, rowsPerPage: 5, totalItems: 12 });
      expect(screen.getByTestId("pg-current")).toHaveTextContent("2");
      expect(screen.getByTestId("pg-total-pages")).toHaveTextContent("3"); // ceil(12/5)
      expect(screen.getByTestId("pg-total-items")).toHaveTextContent("12");
      expect(screen.getByTestId("pg-rows")).toHaveTextContent("5");
    });

    it("totalPages is at least 1 when there are no items", () => {
      renderTable({ enrollments: [], totalItems: 0 });
      expect(screen.getByTestId("pg-total-pages")).toHaveTextContent("1");
    });

    it("respects a custom rowsPerPage when computing totalPages", () => {
      renderTable({ totalItems: 25, rowsPerPage: 10 });
      expect(screen.getByTestId("pg-total-pages")).toHaveTextContent("3");
    });

    it("forwards onPageChange", () => {
      renderTable({ currentPage: 1, totalItems: 12 });
      fireEvent.click(screen.getByTestId("pg-next"));
      expect(onPageChange).toHaveBeenCalledWith(2);
    });

    it("forwards onRowsPerPageChange", () => {
      renderTable();
      fireEvent.click(screen.getByTestId("pg-rows-change"));
      expect(onRowsPerPageChange).toHaveBeenCalledWith(10);
    });
  });
});