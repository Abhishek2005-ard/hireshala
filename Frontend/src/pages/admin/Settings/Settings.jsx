import { useState } from "react";
import toast from "react-hot-toast";
import { AdminPageHeader } from "../../../components/admin/common";

import GeneralSettingsCard from "./components/GeneralSettingsCard";
import AdminProfileCard from "./components/AdminProfileCard";

import { ChangePasswordModal } from "./components/SettingsModals";

const PAGINATION_STORAGE_KEY = "adminDefaultPaginationLimit";
const getSavedPagination = () => {
  try {
    return localStorage.getItem(PAGINATION_STORAGE_KEY) || "25 items per page";
  } catch {
    return "25 items per page";
  }
};

const Settings = () => {
  // State for General Settings
  const [generalSettings, setGeneralSettings] = useState({
    platformName: "Hireshala",
    platformTagline: "Recruit. Connect. Grow.",
    supportEmail: "support@Hireshala.com",
    contactNumber: "+91 98765 43210",
    officialWebsite: "www.Hireshala.com",
    defaultPaginationLimit: getSavedPagination(),
  });

  // State for Admin Profile
  const [adminProfile] = useState({
    name: "Hireshala",
    email: "Hireshala@Hireshala.com",
    phone: "+91 98123 45678",
    role: "SUPER ADMIN",
    lastPasswordUpdate: "Last updated 14 days ago",
  });

  // Modal active state: 'edit_general', 'update_profile', 'change_password', null
  const [activeModal, setActiveModal] = useState(null);

  const [passwordForm, setPasswordForm] = useState({
    current: "",
    newPass: "",
    confirmPass: "",
  });

  // Handlers
  const handlePaginationChange = (newLimit) => {
    setGeneralSettings((prev) => ({
      ...prev,
      defaultPaginationLimit: newLimit,
    }));
    try {
      localStorage.setItem(PAGINATION_STORAGE_KEY, newLimit);
    } catch {
      // Ignore storage errors
    }
    toast.success("Default pagination limit updated to " + newLimit);
  };

  const handleChangePassword = (e) => {
    e.preventDefault();
    if (passwordForm.newPass !== passwordForm.confirmPass) {
      toast.error("New passwords do not match!");
      return;
    }
    setActiveModal(null);
    setPasswordForm({ current: "", newPass: "", confirmPass: "" });
    toast.success("Password changed successfully!");
  };

  const handleManageSecurity = () => {
    const el = document.getElementById("admin-profile-card");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="w-full min-h-screen pb-12">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Page Header */}
        <AdminPageHeader
          variant="plain"
          title="Settings"
          subtitle="Manage your platform configuration and account settings."
        />

        {/* Card 1: General Settings */}
        <GeneralSettingsCard
          settings={generalSettings}
          onPaginationChange={handlePaginationChange}
        />

        {/* Card 3: Admin Profile */}
        <AdminProfileCard
          profile={adminProfile}
          onChangePassword={() => setActiveModal("change_password")}
        />

        {/* Card 4: Security Settings */}


        {/* Card 5: Sub-Admin Active Login Sessions */}

      </div>

      {/* Modals */}


      <ChangePasswordModal
        isOpen={activeModal === "change_password"}
        onClose={() => setActiveModal(null)}
        passwordForm={passwordForm}
        setPasswordForm={setPasswordForm}
        onSave={handleChangePassword}
      />
    </div>
  );
};

export default Settings;
