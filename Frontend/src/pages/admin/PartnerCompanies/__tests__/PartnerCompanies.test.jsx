import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import toast from "react-hot-toast";
import PartnerCompanies from "../PartnerCompanies";

const h = vi.hoisted(() => ({
  getDirectoryCompanies: vi.fn(),
  getNotListedCompanies: vi.fn(),
  promoteCompany: vi.fn(),
  updateCompanyDirectoryVisibility: vi.fn(),
  deleteCompany: vi.fn(),
  getWebsiteLogos: vi.fn(),
  createWebsiteLogo: vi.fn(),
  updateWebsiteLogo: vi.fn(),
  deleteWebsiteLogo: vi.fn(),
  updateWebsiteLogoVisibility: vi.fn(),
}));

vi.mock("react-hot-toast", () => ({
  default: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("../../../../services/admin/admin-company", () => ({
  getDirectoryCompanies: h.getDirectoryCompanies,
  getNotListedCompanies: h.getNotListedCompanies,
  promoteCompany: h.promoteCompany,
  updateCompanyDirectoryVisibility: h.updateCompanyDirectoryVisibility,
  deleteCompany: h.deleteCompany,
  getWebsiteLogos: h.getWebsiteLogos,
  createWebsiteLogo: h.createWebsiteLogo,
  updateWebsiteLogo: h.updateWebsiteLogo,
  deleteWebsiteLogo: h.deleteWebsiteLogo,
  updateWebsiteLogoVisibility: h.updateWebsiteLogoVisibility,
}));

vi.mock("../../../../components/admin/common", () => ({
  exportToCsv: vi.fn(),
}));

describe("PartnerCompanies list removal workflow", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    h.getWebsiteLogos.mockResolvedValue({
      success: true,
      data: { data: [] },
    });

    h.getDirectoryCompanies.mockResolvedValue({
      success: true,
      data: {
        data: {
          companies: [
            {
              _id: "507f1f77bcf86cd799439011",
              organizationName: "Verified Partner Corp",
              companyName: "Verified Partner Corp",
              website: "https://verifiedpartner.com",
              companyType: "MNC",
              totalRecruiters: 2,
              totalPost: 6,
              totalSelections: 1,
            },
          ],
        },
      },
    });

    h.getNotListedCompanies.mockResolvedValue({
      success: true,
      data: {
        data: {
          companies: [
            {
              _id: "507f1f77bcf86cd799439022",
              organizationName: "Pending Hiring Labs",
              companyName: "Pending Hiring Labs",
              recruiterName: "Asha Rao",
              website: "https://pendinglabs.io",
              totalRecruiters: 1,
              totalPost: 6,
            },
          ],
        },
      },
    });

    h.updateCompanyDirectoryVisibility.mockResolvedValue({
      success: true,
      data: { success: true },
    });
  });

  it("removes a Not Listed company from the list via directory-visibility instead of hard-deleting", async () => {
    render(<PartnerCompanies />);

    await waitFor(() => {
      expect(h.getDirectoryCompanies).toHaveBeenCalled();
    });

    fireEvent.click(screen.getByRole("button", { name: "Not List" }));

    expect(await screen.findByText("Pending Hiring Labs")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(h.updateCompanyDirectoryVisibility).toHaveBeenCalledWith(
        "507f1f77bcf86cd799439022",
        false,
      );
    });
    expect(h.deleteCompany).not.toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith("Company removed from list successfully");
  });

  it("removes a verified Company List entry from the view modal via directory-visibility", async () => {
    render(<PartnerCompanies />);

    fireEvent.click(screen.getByRole("button", { name: "Company List" }));

    expect(await screen.findByText("Verified Partner Corp")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /view/i }));
    fireEvent.click(await screen.findByRole("button", { name: /remove from list/i }));
    fireEvent.click(screen.getByRole("button", { name: /^remove$/i }));

    await waitFor(() => {
      expect(h.updateCompanyDirectoryVisibility).toHaveBeenCalledWith(
        "507f1f77bcf86cd799439011",
        false,
      );
    });
    expect(h.deleteCompany).not.toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith("Company removed from list successfully");
  });
});
