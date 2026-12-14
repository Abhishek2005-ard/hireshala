import { describe, it, expect } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import SecurityLogs from "./SecurityLogs";

describe("SecurityLogs", () => {
  it("renders all 5 portal tabs and switches active tab content", () => {
    render(<SecurityLogs />);

    const tabLabels = [
      "Student",
      "Recruiter",
      "Sub Admin",
      "Manager Portal",
      "Premium HR Manager Portal",
    ];

    tabLabels.forEach((label) => {
      expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
    });

    expect(
      screen.getByRole("heading", { name: "Student Security Logs" })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Premium HR Manager Portal" }));

    expect(
      screen.getByRole("heading", { name: "Premium HR Manager Portal Security Logs" })
    ).toBeInTheDocument();
  });
});
