import { beforeEach, describe, it, expect } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import VerificationPending from "../VerificationPending";

describe("VerificationPending banner", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders nothing by default", () => {
    const { container } = render(<VerificationPending />);
    expect(container.firstChild).toBeNull();
  });

  it("renders nothing when the count is 0", () => {
    const { container } = render(<VerificationPending underReviewCount={0} />);
    expect(container.firstChild).toBeNull();
  });

  it("uses the singular form for one listing", () => {
    render(<VerificationPending underReviewCount={1} />);
    expect(screen.getByText("Your Jobs Are Under Review")).toBeDefined();
    expect(screen.getByText(/1 opportunity awaiting review/)).toBeDefined();
  });

  it("shows the real count for several listings", () => {
    render(<VerificationPending underReviewCount={3} />);
    expect(screen.getByText(/3 opportunities awaiting review/)).toBeDefined();
  });

  it("stays hidden across remounts after clicking close", () => {
    localStorage.setItem("user", JSON.stringify({ _id: "rec-under-review" }));
    const first = render(<VerificationPending underReviewCount={2} />);
    expect(screen.getByText("Your Jobs Are Under Review")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /Close banner/i }));
    expect(screen.queryByText("Your Jobs Are Under Review")).toBeNull();
    first.unmount();

    const { container } = render(<VerificationPending underReviewCount={2} />);
    expect(container.firstChild).toBeNull();
  });
});
