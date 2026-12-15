import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import toast from "react-hot-toast";
import PrivateApi from "../../../../utils/privateApi";
import { ADMIN_PROFILE_UPDATED_EVENT } from "../profileUtils";
import PersonalInfoCard from "./PersonalInfoCard";

vi.mock("../../../../utils/privateApi", () => ({
    default: {
        patch: vi.fn(),
        get: vi.fn(),
    },
}));

vi.mock("react-hot-toast", () => ({
    default: {
        success: vi.fn(),
        error: vi.fn(),
    },
}));

describe("PersonalInfoCard", () => {
    beforeEach(() => {
        cleanup();
        localStorage.clear();
        vi.clearAllMocks();
    });

    it("shows account details and permissions from the signed-in sub-admin", () => {
        localStorage.setItem(
            "user",
            JSON.stringify({
                fullName: "Asha Rao",
                email: "asha@example.com",
                role: { name: "Operations Admin" },
                expiryDate: "2030-05-20T00:00:00.000Z",
                isActive: true,
                canExportCsv: false,
                permissions: [
                    { module: "dashboard", actions: ["view", "edit"] },
                    { module: "settings", actions: ["view"] },
                ],
            })
        );

        render(<PersonalInfoCard />);

        expect(screen.getByText("Asha Rao")).toBeInTheDocument();
        expect(screen.getByText("asha@example.com")).toBeInTheDocument();
        expect(screen.getByText("Operations Admin")).toBeInTheDocument();
        expect(screen.getByText("20/05/2030")).toBeInTheDocument();
        expect(screen.getByText("Active")).toBeInTheDocument();
        expect(screen.getByText("Restricted")).toBeInTheDocument();
        expect(screen.getByText("Dashboard")).toBeInTheDocument();
        expect(screen.getByText(/View, Edit/)).toBeInTheDocument();
        expect(screen.getByText("Settings")).toBeInTheDocument();
    });

    it.each([
        ["subadmin", "Sub-admin"],
        ["admin", "Admin"],
        ["super-admin", "Super Admin"],
    ])("formats the signed-in %s role", (role, expectedLabel) => {
        localStorage.setItem("user", JSON.stringify({ email: "admin@example.com" }));
        localStorage.setItem("userRole", role);

        render(<PersonalInfoCard />);

        expect(screen.getByText(expectedLabel)).toBeInTheDocument();
    });

    it.each([
        [{ expiryDate: "2030-05-20", status: "Pending" }, "Pending"],
        [{ expiryDate: "2030-05-20", accountStatus: "Suspended" }, "Suspended"],
        [{ expiryDate: "2030-05-20", isActive: false }, "Inactive"],
        [{ expiryDate: "2020-05-20", isActive: true }, "Expired"],
    ])("shows the account status for the signed-in user", (user, expectedStatus) => {
        localStorage.setItem("user", JSON.stringify(user));

        render(<PersonalInfoCard />);

        expect(screen.getByText(expectedStatus)).toBeInTheDocument();
    });

    it("shows page access for object-form permissions without view or edit access", () => {
        localStorage.setItem(
            "user",
            JSON.stringify({
                permissions: {
                    dashboard: { page: true },
                },
            })
        );

        render(<PersonalInfoCard />);

        expect(screen.getByText("Dashboard")).toBeInTheDocument();
        expect(screen.getByText(/Page access/)).toBeInTheDocument();
    });

    it("does not display fabricated details when the signed-in profile omits them", () => {
        localStorage.setItem("user", JSON.stringify({ role: "admin" }));

        render(<PersonalInfoCard />);

        expect(screen.getAllByText("—")).toHaveLength(6);
        expect(screen.queryByText("Abhishek Upadhye")).not.toBeInTheDocument();
    });

    it("renders fallback values when stored profile data is malformed", () => {
        localStorage.setItem("user", "{malformed");

        render(<PersonalInfoCard />);

        expect(screen.getAllByText("—")).toHaveLength(7);
    });

    it("allows editing and saving personal full name via PATCH /auth/me", async () => {
        localStorage.setItem(
            "user",
            JSON.stringify({
                fullName: "Asha Rao",
                email: "asha@example.com",
                role: "subadmin",
            })
        );
        const onUserUpdated = vi.fn();
        const eventSpy = vi.fn();
        window.addEventListener(ADMIN_PROFILE_UPDATED_EVENT, eventSpy);

        PrivateApi.patch.mockResolvedValue({
            data: {
                data: {
                    fullName: "Asha Sharma",
                    email: "asha@example.com",
                    role: "subadmin",
                },
            },
        });

        render(<PersonalInfoCard onUserUpdated={onUserUpdated} />);

        fireEvent.click(screen.getByRole("button", { name: /Edit/i }));
        const input = screen.getByLabelText(/Full Name/i);
        expect(input).toHaveValue("Asha Rao");

        fireEvent.change(input, { target: { value: "  Asha Sharma  " } });
        fireEvent.click(screen.getByRole("button", { name: /Save/i }));

        await waitFor(() => {
            expect(PrivateApi.patch).toHaveBeenCalledWith(
                "/auth/me",
                { fullName: "Asha Sharma" },
                { skipToast: true }
            );
        });

        expect(screen.getByText("Asha Sharma")).toBeInTheDocument();
        expect(JSON.parse(localStorage.getItem("user")).fullName).toBe("Asha Sharma");
        expect(onUserUpdated).toHaveBeenCalledWith(
            expect.objectContaining({ fullName: "Asha Sharma" })
        );
        expect(eventSpy).toHaveBeenCalled();
        expect(toast.success).toHaveBeenCalledWith("Personal information updated successfully");
        window.removeEventListener(ADMIN_PROFILE_UPDATED_EVENT, eventSpy);
    });

    it("validates full name before saving and supports canceling edit", () => {
        localStorage.setItem(
            "user",
            JSON.stringify({ fullName: "Asha Rao", email: "asha@example.com" })
        );

        render(<PersonalInfoCard />);

        fireEvent.click(screen.getByRole("button", { name: /Edit/i }));
        const input = screen.getByLabelText(/Full Name/i);
        fireEvent.change(input, { target: { value: "A" } });
        fireEvent.click(screen.getByRole("button", { name: /Save/i }));

        expect(screen.getByRole("alert")).toHaveTextContent(
            "Full name must be at least 2 characters"
        );
        expect(PrivateApi.patch).not.toHaveBeenCalled();

        fireEvent.click(screen.getByRole("button", { name: /Cancel/i }));
        expect(screen.queryByLabelText(/Full Name/i)).not.toBeInTheDocument();
        expect(screen.getByText("Asha Rao")).toBeInTheDocument();
    });

    it("keeps edit mode open and reports API errors cleanly when saving fails", async () => {
        localStorage.setItem(
            "user",
            JSON.stringify({ fullName: "Asha Rao", email: "asha@example.com" })
        );
        PrivateApi.patch.mockRejectedValue({
            response: { data: { message: "Unable to save profile" } },
        });

        render(<PersonalInfoCard />);

        fireEvent.click(screen.getByRole("button", { name: /Edit/i }));
        fireEvent.change(screen.getByLabelText(/Full Name/i), {
            target: { value: "Updated Name" },
        });
        fireEvent.click(screen.getByRole("button", { name: /Save/i }));

        await waitFor(() => {
            expect(screen.getByRole("alert")).toHaveTextContent("Unable to save profile");
        });
        expect(toast.error).toHaveBeenCalledWith("Unable to save profile");
        expect(screen.getByLabelText(/Full Name/i)).toBeInTheDocument();
    });
});
