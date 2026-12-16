import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import PrivateApi from "../../../utils/privateApi";
import {
  getManagerNotifications,
  getManagerUnreadNotificationCount,
  markManagerNotificationAsRead,
  markAllManagerNotificationsAsRead,
  getManagerOpportunityById,
} from "../../../services/admin/managerManagementService";
import ManagedHiringPortalLayout from "../ManagerPortalLayout";
import ManagerOpportunityDetails from "../ManagerOpportunityDetails";

const mockNavigate = vi.fn();

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock("../../../utils/privateApi", () => ({
  default: {
    get: vi.fn(),
    patch: vi.fn(),
  },
}));

vi.mock("react-hot-toast", () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock("../../../components/layout/Sidebar/ManagedHiringSidebar", () => ({
  default: () => <aside data-testid="managed-hiring-sidebar" />,
}));

vi.mock("../../../components/Common_ui/Avatar/UserAvatar", () => ({
  default: ({ name }) => <span data-testid="user-avatar">{name}</span>,
}));

import toast from "react-hot-toast";

const renderLayout = () =>
  render(
    <MemoryRouter>
      <ManagedHiringPortalLayout />
    </MemoryRouter>
  );

describe("ManagerPortalLayout real notifications integration", () => {
  let dbNotifications;

  beforeEach(() => {
    cleanup();
    localStorage.clear();
    localStorage.setItem(
      "user",
      JSON.stringify({
        id: "mgr-user-1",
        managerID: "HS-MGR-01",
        fullName: "Vikram Mehta",
        email: "vikram@hireshala.com",
      })
    );
    vi.clearAllMocks();

    dbNotifications = [
      {
        _id: "notif-job-1",
        title: "New Job Opportunity Posted",
        message: 'Riya Kapoor (HS-HR-204) posted "Platform Engineer".',
        type: "OPPORTUNITY_POSTED",
        isRead: false,
        createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
        metadata: {
          opportunityId: "65a000000000000000000111",
          opportunityType: "JOB",
          title: "Platform Engineer",
          hrId: "HS-HR-204",
        },
      },
      {
        _id: "notif-intern-2",
        title: "New Internship Opportunity Posted",
        message: 'Karan Joshi (HS-HR-208) posted "Data Analyst Intern".',
        type: "OPPORTUNITY_POSTED",
        isRead: false,
        createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
        metadata: {
          opportunityId: "65a000000000000000000222",
          opportunityType: "INTERNSHIP",
          title: "Data Analyst Intern",
          hrId: "HS-HR-208",
        },
      },
      {
        _id: "notif-missing-3",
        title: "New Job Opportunity Posted",
        message: "Legacy opportunity notification without id",
        type: "OPPORTUNITY_POSTED",
        isRead: true,
        createdAt: new Date(Date.now() - 3 * 86400 * 1000).toISOString(),
        metadata: {},
      },
    ];

    PrivateApi.get.mockImplementation((url) => {
      if (url === "/notifications") {
        return Promise.resolve({
          data: { data: { notifications: dbNotifications.map((n) => ({ ...n })) } },
        });
      }
      if (url === "/notifications/unread-count") {
        const unreadCount = dbNotifications.filter((n) => !n.isRead).length;
        return Promise.resolve({
          data: { data: { unreadCount } },
        });
      }
      return Promise.resolve({ data: {} });
    });

    PrivateApi.patch.mockImplementation((url) => {
      if (url === "/notifications/read-all") {
        dbNotifications = dbNotifications.map((n) => ({ ...n, isRead: true }));
        return Promise.resolve({ data: { data: { modifiedCount: 2 } } });
      }
      const match = /^\/notifications\/([^/]+)\/read$/.exec(url);
      if (match) {
        const id = match[1];
        dbNotifications = dbNotifications.map((n) =>
          n._id === id ? { ...n, isRead: true } : n
        );
        const updated = dbNotifications.find((n) => n._id === id);
        return Promise.resolve({ data: { data: updated } });
      }
      return Promise.resolve({ data: {} });
    });
  });

  it("fetches real notifications and unread count without dummy sample text", async () => {
    renderLayout();

    const bellButton = screen.getByRole("button", { name: "View notifications" });
    await waitFor(() => {
      expect(bellButton.textContent).toContain("2");
    });

    fireEvent.click(bellButton);

    await waitFor(() => {
      expect(screen.getByText(/Platform Engineer/)).toBeInTheDocument();
    });
    expect(screen.getByText(/Data Analyst Intern/)).toBeInTheDocument();
    expect(screen.queryByText(/Ananya Sharma/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Backend Developer Intern/)).not.toBeInTheDocument();
  });

  it("marks job notification as read, navigates by opportunity ID, and persists read state across reload", async () => {
    const { unmount } = renderLayout();

    const bellButton = screen.getByRole("button", { name: "View notifications" });
    await waitFor(() => expect(bellButton.textContent).toContain("2"));

    fireEvent.click(bellButton);
    const jobItem = await screen.findByText(/Platform Engineer/);
    fireEvent.click(jobItem);

    await waitFor(() => {
      expect(PrivateApi.patch).toHaveBeenCalledWith(
        "/notifications/notif-job-1/read",
        {},
        { skipToast: true }
      );
      expect(mockNavigate).toHaveBeenCalledWith(
        "/premium-job-manager/opportunities/job/65a000000000000000000111"
      );
    });

    expect(bellButton.textContent).toContain("1");

    // Simulate full page reload by unmounting and remounting
    unmount();
    renderLayout();

    const reloadedBell = screen.getByRole("button", { name: "View notifications" });
    await waitFor(() => expect(reloadedBell.textContent).toContain("1"));

    fireEvent.click(reloadedBell);
    const reloadedJobBtn = (await screen.findByText(/Platform Engineer/)).closest("button");
    expect(reloadedJobBtn?.className).toContain("bg-white");
  });

  it("navigates internship notification to /premium-job-manager/opportunities/internship/:id and shows error if link missing", async () => {
    renderLayout();

    fireEvent.click(screen.getByRole("button", { name: "View notifications" }));
    const internshipItem = await screen.findByText(/Data Analyst Intern/);
    fireEvent.click(internshipItem);

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith(
        "/premium-job-manager/opportunities/internship/65a000000000000000000222"
      );
    });

    // Reopen drawer and click notification lacking opportunityId metadata
    fireEvent.click(screen.getByRole("button", { name: "View notifications" }));
    const missingItem = await screen.findByText(/Legacy opportunity notification/);
    fireEvent.click(missingItem);

    expect(toast.error).toHaveBeenCalledWith("Job page link is unavailable.");
  });

  it("persists mark all as read through backend API and keeps unread count at 0 after refresh", async () => {
    const { unmount } = renderLayout();

    const bellButton = screen.getByRole("button", { name: "View notifications" });
    await waitFor(() => expect(bellButton.textContent).toContain("2"));

    fireEvent.click(bellButton);
    const markAllBtn = await screen.findByRole("button", { name: "Mark all as read" });
    fireEvent.click(markAllBtn);

    await waitFor(() => {
      expect(PrivateApi.patch).toHaveBeenCalledWith(
        "/notifications/read-all",
        {},
        { skipToast: true }
      );
      expect(toast.success).toHaveBeenCalledWith("All notifications marked as read");
    });

    // Unread count badge disappears
    expect(bellButton.textContent).toBe("");

    // Simulate reload
    unmount();
    renderLayout();
    const reloadedBell = screen.getByRole("button", { name: "View notifications" });
    await waitFor(() => {
      expect(PrivateApi.get).toHaveBeenCalledWith("/notifications/unread-count", {
        skipToast: true,
      });
    });
    expect(reloadedBell.textContent).toBe("");
  });

  it("exposes manager notification API helpers cleanly", async () => {
    const list = await getManagerNotifications({ page: 1, limit: 10 });
    expect(list.notifications).toHaveLength(3);

    const count = await getManagerUnreadNotificationCount();
    expect(count).toBe(2);

    const readRes = await markManagerNotificationAsRead("notif-job-1");
    expect(readRes.isRead).toBe(true);

    const allRes = await markAllManagerNotificationsAsRead();
    expect(allRes.modifiedCount).toBe(2);
  });

  it("handles API failures gracefully without crashing", async () => {
    PrivateApi.get.mockRejectedValueOnce(new Error("List failed"));
    PrivateApi.get.mockRejectedValueOnce(new Error("Count failed"));
    PrivateApi.patch.mockRejectedValue(new Error("Write failed"));

    await expect(getManagerNotifications()).rejects.toThrow("List failed");
    await expect(getManagerUnreadNotificationCount()).rejects.toThrow("Count failed");
    await expect(markManagerNotificationAsRead("notif-job-1")).rejects.toThrow("Write failed");
    await expect(markAllManagerNotificationsAsRead()).rejects.toThrow("Write failed");

    renderLayout();

    const bellButton = screen.getByRole("button", { name: "View notifications" });
    await waitFor(() => expect(bellButton.textContent).toContain("2"));

    fireEvent.click(bellButton);
    const jobItem = await screen.findByText(/Platform Engineer/);
    fireEvent.click(jobItem);

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("Unable to update notification status.");
    });

    fireEvent.click(screen.getByRole("button", { name: "View notifications" }));
    const markAllBtn = await screen.findByRole("button", { name: "Mark all as read" });
    fireEvent.click(markAllBtn);

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("Unable to mark all notifications as read.");
    });
  });

  it("renders UNDER_REVIEW and PUBLISHED manager opportunity details without exposing Apply button", async () => {
    PrivateApi.get.mockResolvedValueOnce({
      data: {
        data: {
          _id: "65a000000000000000000111",
          opportunityType: "JOB",
          status: "UNDER_REVIEW",
          jobId: "HSPJ42",
          title: "Platform Engineer",
          workMode: "HYBRID",
          location: { city: "Pune", state: "Maharashtra", country: "India" },
          experience: "2-4 years",
          package: { minCTC: 800000, maxCTC: 1200000 },
          numberOfOpenings: 3,
          skills: ["Node.js", "MongoDB"],
          aboutTheRole: "<p>Build scalable hiring APIs.</p>",
          roleResponsibilities: ["Design backend services"],
          requirements: ["Node.js experience"],
          companyId: { organizationName: "HireShala Tech" },
          recruiterId: {
            firstName: "Riya",
            lastName: "Kapoor",
            managedHiringHrId: "HS-HR-204",
          },
        },
      },
    });

    render(
      <MemoryRouter initialEntries={["/premium-job-manager/opportunities/job/65a000000000000000000111"]}>
        <Routes>
          <Route
            path="/premium-job-manager/opportunities/:type/:id"
            element={<ManagerOpportunityDetails />}
          />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Platform Engineer")).toBeInTheDocument();
    });

    expect(PrivateApi.get).toHaveBeenCalledWith(
      "/admin/managers/opportunities/job/65a000000000000000000111",
      { skipToast: true }
    );
    expect(screen.getByText("UNDER REVIEW")).toBeInTheDocument();
    expect(screen.getByText(/Riya Kapoor \(HS-HR-204\)/)).toBeInTheDocument();
    expect(screen.getByText("Build scalable hiring APIs.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /apply/i })).not.toBeInTheDocument();

    // Also verify PUBLISHED internship & unauthorized error state
    PrivateApi.get.mockResolvedValueOnce({
      data: {
        data: {
          _id: "65a000000000000000000222",
          opportunityType: "INTERNSHIP",
          status: "PUBLISHED",
          title: "Data Analyst Intern",
          internshipDuration: "6 Months",
          stipend: 15000,
        },
      },
    });

    const publishedData = await getManagerOpportunityById(
      "internship",
      "65a000000000000000000222"
    );
    expect(publishedData.status).toBe("PUBLISHED");

    PrivateApi.get.mockRejectedValueOnce({
      response: { data: { message: "You are not authorized to view this opportunity." } },
    });

    render(
      <MemoryRouter initialEntries={["/premium-job-manager/opportunities/job/65a000000000000000000999"]}>
        <Routes>
          <Route
            path="/premium-job-manager/opportunities/:type/:id"
            element={<ManagerOpportunityDetails />}
          />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(
        screen.getByText("You are not authorized to view this opportunity.")
      ).toBeInTheDocument();
    });
    expect(screen.queryByRole("button", { name: /apply/i })).not.toBeInTheDocument();
  });
});
