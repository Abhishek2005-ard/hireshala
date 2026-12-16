import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import DeletedOpportunitiesBanner from "../DeletedOpportunitiesBanner";
import RejectedOpportunitiesBanner from "../RejectedOpportunitiesBanner";
import ManagedVerificationBanner from "../../../recruiter-manage-hiring/Dashboard/component/VerificationBanner";
import JobDetails from "../../Jobs/JobDetails/JobDetails";

describe("Recruiter banner dismissal persistence", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("user", JSON.stringify({ _id: "recruiter-42", email: "rec@acme.test" }));
  });

  it("keeps Post Deleted by Admin dismissed across remounts and subsets, while showing newly deleted posts", () => {
    const deletedJob = {
      id: "job-del-1",
      title: "Frontend Engineer",
      isInternship: false,
      deletionReason: "Duplicate listing",
      deletedAt: "2026-12-10T10:00:00.000Z",
    };
    const deletedInternship = {
      id: "int-del-1",
      title: "QA Intern",
      isInternship: true,
      deletionReason: "Invalid stipend",
      deletedAt: "2026-12-10T11:00:00.000Z",
    };

    const first = render(
      <DeletedOpportunitiesBanner
        deletedItems={[deletedJob, deletedInternship]}
        onViewItem={vi.fn()}
      />
    );
    expect(screen.getByText("2 Posts Deleted by Admin")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Close banner/i }));
    expect(screen.queryByTestId("deleted-opportunities-banner")).toBeNull();
    first.unmount();

    // Navigating to a page showing only jobs should keep the banner hidden
    const subsetRender = render(
      <DeletedOpportunitiesBanner deletedItems={[deletedJob]} onViewItem={vi.fn()} />
    );
    expect(screen.queryByTestId("deleted-opportunities-banner")).toBeNull();
    subsetRender.unmount();

    // A brand-new deleted post should still appear without resurfacing old dismissed items
    const newDeleted = {
      id: "job-del-2",
      title: "Data Engineer",
      isInternship: false,
      deletionReason: "Policy violation",
      deletedAt: "2026-12-12T10:00:00.000Z",
    };
    render(
      <DeletedOpportunitiesBanner
        deletedItems={[deletedJob, newDeleted]}
        onViewItem={vi.fn()}
      />
    );
    expect(screen.getByText("1 Post Deleted by Admin")).toBeTruthy();
    expect(screen.getByText("Data Engineer")).toBeTruthy();
    expect(screen.queryByText("Frontend Engineer")).toBeNull();
  });

  it("keeps Post Rejected by Admin dismissed across remounts and resurfaces if rejection reason changes", () => {
    const rejectedJob = {
      id: "job-rej-1",
      title: "Product Designer",
      rejectionReason: "Missing JD",
      rejectedAt: "2026-12-11T09:00:00.000Z",
    };

    const first = render(
      <RejectedOpportunitiesBanner rejectedItems={[rejectedJob]} onViewItem={vi.fn()} />
    );
    expect(screen.getByText("1 Post Rejected by Admin")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Close banner/i }));
    expect(screen.queryByTestId("rejected-opportunities-banner")).toBeNull();
    first.unmount();

    const remount = render(
      <RejectedOpportunitiesBanner rejectedItems={[rejectedJob]} onViewItem={vi.fn()} />
    );
    expect(screen.queryByTestId("rejected-opportunities-banner")).toBeNull();
    remount.unmount();

    render(
      <RejectedOpportunitiesBanner
        rejectedItems={[
          {
            ...rejectedJob,
            rejectionReason: "Updated salary disclosure needed",
            rejectedAt: "2026-12-12T09:00:00.000Z",
          },
        ]}
        onViewItem={vi.fn()}
      />
    );
    expect(screen.getByText("1 Post Rejected by Admin")).toBeTruthy();
    expect(screen.getByText(/Updated salary disclosure needed/)).toBeTruthy();
  });

  it("keeps the managed-hiring VerificationBanner dismissed across remounts", () => {
    const first = render(<ManagedVerificationBanner />);
    expect(screen.getByText("Profile Verification Under Review")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Close banner/i }));
    expect(screen.queryByText("Profile Verification Under Review")).toBeNull();
    first.unmount();

    const { container } = render(<ManagedVerificationBanner />);
    expect(container.firstChild).toBeNull();
  });

  it("keeps the JobDetails moderation banner dismissed across remounts", () => {
    const jobDetails = {
      _id: "job-det-1",
      title: "Backend Developer",
      status: "REJECTED",
      rejectionReason: "Compensation range missing",
    };

    const first = render(
      <MemoryRouter initialEntries={["/recruiter/jobs/details"]}>
        <JobDetails jobDetails={jobDetails} />
      </MemoryRouter>
    );
    expect(screen.getByTestId("recruiter-rejection-reason-banner")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Close banner/i }));
    expect(screen.queryByTestId("recruiter-rejection-reason-banner")).toBeNull();
    first.unmount();

    render(
      <MemoryRouter initialEntries={["/recruiter/jobs/details"]}>
        <JobDetails jobDetails={jobDetails} />
      </MemoryRouter>
    );
    expect(screen.queryByTestId("recruiter-rejection-reason-banner")).toBeNull();
  });
});
