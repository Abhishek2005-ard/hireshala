import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { AdminFilterTabs, AdminPageHeader } from "../../../components/admin/common";

const SECURITY_LOG_TABS = [
  { id: "student", label: "Student" },
  { id: "recruiter", label: "Recruiter" },
  { id: "sub_admin", label: "Sub Admin" },
  { id: "manager_portal", label: "Manager Portal" },
  { id: "premium_hr_manager_portal", label: "Premium HR Manager Portal" },
];

export default function SecurityLogs() {
  const [activeTab, setActiveTab] = useState(SECURITY_LOG_TABS[0].id);

  const currentTab =
    SECURITY_LOG_TABS.find((tab) => tab.id === activeTab) || SECURITY_LOG_TABS[0];

  return (
    <div className="w-full min-h-screen pb-12 font-['Inter',sans-serif]">
      <div className="max-w-7xl mx-auto space-y-5">
        <AdminPageHeader
          icon={ShieldCheck}
          title="Security Logs"
          subtitle="Monitor authentication events, admin actions, and platform security activity."
        />

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs space-y-5">
          <div className="border-b border-slate-200/80 pb-3">
            <AdminFilterTabs
              tabs={SECURITY_LOG_TABS}
              activeTab={activeTab}
              onTabChange={setActiveTab}
            />
          </div>

          <div className="py-10 px-4 text-center">
            <div className="mx-auto w-12 h-12 rounded-xl bg-blue-50 text-[#005DF6] flex items-center justify-center border border-blue-100/80 mb-3">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h2 className="text-base font-semibold text-slate-800">
              {currentTab.label} Security Logs
            </h2>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              Security logs for {currentTab.label} will appear here once configured.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
