import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import PrivateApi from "../../../utils/privateApi";
import { listSubAdmins } from "../../../services/admin/sub-admin.service";
import AdminHeader from "./AdminHeader";
import { tokenStorage } from "../../../utils/helper/tokenStorage";

vi.mock("../../../utils/privateApi", () => ({
  default: { get: vi.fn() },
}));

vi.mock("../../../services/admin/sub-admin.service", () => ({
  listSubAdmins: vi.fn(),
}));

describe("AdminHeader profile name", () => {
  beforeEach(() => {
    cleanup();
    localStorage.clear();
    tokenStorage.clearVerifiedUser();
    vi.clearAllMocks();
  });

  it("loads and stores the full name when the login response omitted it", async () => {
    tokenStorage.setVerifiedUser({ email: "onkar@example.com", role: "subadmin" });
    PrivateApi.get.mockResolvedValue({
      data: {
        data: {
          user: { firstName: "Onkar", lastName: "Pawar" },
        },
      },
    });

    render(
      <MemoryRouter>
        <AdminHeader />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByText("Sub Admin"));

    await waitFor(() => {
      expect(screen.getByText("Onkar Pawar")).toBeInTheDocument();
    });
    expect(PrivateApi.get).toHaveBeenCalledWith("/auth/me", {
      skipToast: true,
    });
    expect(JSON.parse(localStorage.getItem("user")).fullName).toBe(
      "Onkar Pawar"
    );
  });

  it("uses the matching created sub-admin account when auth/me omits the name", async () => {
    tokenStorage.setVerifiedUser({ email: "pawar@gmail.com", role: "subadmin" });
    PrivateApi.get.mockResolvedValue({
      data: { data: { email: "pawar@gmail.com" } },
    });
    listSubAdmins.mockResolvedValue({
      success: true,
      data: {
        data: {
          subAdmins: [
            {
              fullName: "Pawar Onkar",
              email: "pawar@gmail.com",
            },
          ],
        },
      },
    });

    render(
      <MemoryRouter>
        <AdminHeader />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByText("Sub Admin"));

    await waitFor(() => {
      expect(screen.getByText("Pawar Onkar")).toBeInTheDocument();
    });
    expect(listSubAdmins).toHaveBeenCalledWith({
      search: "pawar@gmail.com",
      page: 1,
      limit: 100,
    });
  });
});
