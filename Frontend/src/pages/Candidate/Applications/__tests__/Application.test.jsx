import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Application from "../Application";

const h = vi.hoisted(() => ({
  getCandidateApplications: vi.fn(),
  getPublicJobs: vi.fn(),
  getPublicInternships: vi.fn(),
}));

vi.mock("../../../../services/candidate/applicationServices", () => ({
  getCandidateApplications: h.getCandidateApplications,
}));

vi.mock("../../../../services/jobs/publicJobService", () => ({
  getPublicJobs: h.getPublicJobs,
}));

vi.mock("../../../../services/internship/publicInternshipService", () => ({
  getPublicInternships: h.getPublicInternships,
}));

vi.mock("../../../../components/Common_ui/SearchBar/SearchBar", () => ({
  default: () => <div data-testid="search-bar" />,
}));

vi.mock("../components/HireShalaServices", () => ({
  default: () => <div data-testid="hireshala-services" />,
}));

vi.mock("../components/NoteBanner", () => ({
  default: () => <div data-testid="note-banner" />,
}));

const sseListeners = new Map();
const origEventSource = globalThis.EventSource;

class MockEventSource {
  addEventListener(event, cb) {
    sseListeners.set(event, cb);
  }
  removeEventListener(event) {
    sseListeners.delete(event);
  }
  close() {}
}

describe("Candidate Application realtime updates", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sseListeners.clear();
    globalThis.EventSource = MockEventSource;
  });

  afterEach(() => {
    globalThis.EventSource = origEventSource;
  });

  it("updates application status in real time on SSE events and visibility change without refresh", async () => {
    h.getCandidateApplications
      .mockResolvedValueOnce({
        success: true,
        data: {
          data: {
            applications: [
              {
                _id: "app-1",
                applicationType: "JOB",
                status: "APPLIED",
                jobId: { _id: "job-1", title: "Platform Engineer", status: "PUBLISHED" },
              },
            ],
          },
        },
      })
      .mockResolvedValueOnce({
        success: true,
        data: {
          data: {
            applications: [
              {
                _id: "app-1",
                applicationType: "JOB",
                status: "APPLIED",
                jobId: { _id: "job-1", title: "Platform Engineer", status: "REJECTED" },
              },
            ],
          },
        },
      })
      .mockResolvedValueOnce({
        success: true,
        data: {
          data: {
            applications: [
              {
                _id: "app-1",
                applicationType: "JOB",
                status: "APPLIED",
                jobId: { _id: "job-1", title: "Platform Engineer", status: "PUBLISHED" },
              },
            ],
          },
        },
      });

    h.getPublicJobs.mockResolvedValue({ success: true, data: { data: { jobs: [] } } });
    h.getPublicInternships.mockResolvedValue({ success: true, data: { data: { internships: [] } } });

    render(
      <MemoryRouter>
        <Application />
      </MemoryRouter>
    );

    expect(await screen.findByText("Platform Engineer")).toBeDefined();
    expect(screen.getAllByText("Applied").length).toBeGreaterThan(0);

    // 1. Admin rejects/deletes the job -> SSE pushes update without page refresh
    act(() => {
      sseListeners.get("opportunity-removed")({
        data: JSON.stringify({ id: "job-1", opportunityType: "JOB", status: "REJECTED" }),
      });
    });

    expect((await screen.findAllByText("Job Deleted")).length).toBeGreaterThan(0);

    // 2. Admin re-approves -> returning to tab silently refetches and reverts to Applied
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });

    await waitFor(() => expect(screen.queryByText("Job Deleted")).toBeNull());
    expect(screen.getAllByText("Applied").length).toBeGreaterThan(0);
  });

  it("keeps the original job title (never changes to Deleted Job Opening) when recruiter deletes a job", async () => {
    h.getCandidateApplications
      .mockResolvedValueOnce({
        success: true,
        data: {
          data: {
            applications: [
              {
                _id: "app-rec-del",
                applicationType: "JOB",
                status: "APPLIED",
                jobId: { _id: "job-rec-1", title: "Senior Frontend Engineer", status: "PUBLISHED" },
              },
            ],
          },
        },
      })
      .mockResolvedValueOnce({
        success: true,
        data: {
          data: {
            applications: [
              {
                _id: "app-rec-del",
                applicationType: "JOB",
                status: "APPLIED",
                jobId: null,
              },
            ],
          },
        },
      });
    h.getPublicJobs.mockResolvedValue({ success: true, data: { data: { jobs: [] } } });
    h.getPublicInternships.mockResolvedValue({ success: true, data: { data: { internships: [] } } });

    render(
      <MemoryRouter>
        <Application />
      </MemoryRouter>
    );

    expect(await screen.findByText("Senior Frontend Engineer")).toBeDefined();

    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });

    expect((await screen.findAllByText("Job Deleted")).length).toBeGreaterThan(0);
    expect(screen.getByText("Senior Frontend Engineer")).toBeDefined();
    expect(screen.queryByText("Deleted Job Opening")).toBeNull();
  });
});
