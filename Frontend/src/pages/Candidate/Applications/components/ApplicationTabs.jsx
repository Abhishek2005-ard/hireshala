import { useState } from "react";
import { applicationTabs } from "../data/applicationData";
import ApplicationList from "./ApplicationList";

const ApplicationTabs = ({
  applications = [],
  activeTab: controlledActiveTab,
  setActiveTab: controlledSetActiveTab,
  isLoading = false,
  error = null,
}) => {
  const [internalActiveTab, setInternalActiveTab] = useState("all");
  const activeTab = controlledActiveTab !== undefined ? controlledActiveTab : internalActiveTab;
  const setActiveTab = controlledSetActiveTab || setInternalActiveTab;

  const isManaged = (tabId) => {
    if (typeof tabId !== "string") return false;
    const normalized = tabId.trim().toLowerCase();
    return (
      normalized === "managed" ||
      normalized === "premium opportunities" ||
      normalized === "premium-opportunities" ||
      normalized === "managed-hiring"
    );
  };

  const isJob = (tabId) =>
    typeof tabId === "string" &&
    (tabId.toLowerCase() === "job" || tabId.toLowerCase() === "job-applications");

  const isInternship = (tabId) =>
    typeof tabId === "string" &&
    (tabId.toLowerCase() === "internship" || tabId.toLowerCase() === "internships");

  const checkTabActive = (tabId) => {
    if (tabId === activeTab) return true;
    if (isManaged(tabId) && isManaged(activeTab)) return true;
    if (isJob(tabId) && isJob(activeTab)) return true;
    if (isInternship(tabId) && isInternship(activeTab)) return true;
    return false;
  };

  const filteredApplications = (() => {
    // Step 1: filter by tab
    let byTab = applications;
    if (isManaged(activeTab)) {
      byTab = applications.filter(
        (app) =>
          app.type?.trim().toLowerCase() === "managed" ||
          app.isManaged === true ||
          app.applicationType === "MANAGED_HIRING"
      );
    } else if (isJob(activeTab)) {
      byTab = applications.filter(
        (app) =>
          app.type?.trim().toLowerCase() === "job" &&
          !app.isManaged &&
          app.applicationType !== "MANAGED_HIRING"
      );
    } else if (isInternship(activeTab)) {
      byTab = applications.filter(
        (app) =>
          app.type?.trim().toLowerCase() === "internship" &&
          !app.isManaged &&
          app.applicationType !== "MANAGED_HIRING"
      );
    }

    // Step 2: sort so "selected" cards (Accept/Decline) always appear first
    return [...byTab].sort((a, b) => {
      const aSelected =
        typeof a.status === "string" && a.status.trim().toLowerCase() === "selected";
      const bSelected =
        typeof b.status === "string" && b.status.trim().toLowerCase() === "selected";
      if (aSelected && !bSelected) return -1;
      if (!aSelected && bSelected) return 1;
      return 0;
    });
  })();

  return (
    <div className="w-full">
      {/* Applications Header */}
      <div className="flex w-full items-center justify-between gap-4 mt-1 max-sm:flex-col max-sm:items-start max-sm:gap-3">
        {/* Positions Applied */}
        <div className="flex items-center gap-2.5 whitespace-nowrap tracking-wider">
          <h2 className="text-sm font-hanken font-bold text-[#1E293B] max-sm:text-[12px]">
            POSITIONS APPLIED
          </h2>
          <span className="inline-flex items-center rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 font-hanken max-sm:text-[11px]">
            {isLoading ? "LOADING..." : error ? "UNAVAILABLE" : `${filteredApplications.length} TOTAL`}
          </span>
        </div>

        {/* Application Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 shadow-2xs max-sm:w-full max-sm:overflow-x-auto">
          {applicationTabs.map((tab) => {
            const isActive = checkTabActive(tab.id);
            return (
              <button
                type="button"
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 shrink-0 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-semibold font-hanken transition-all duration-150 cursor-pointer ${
                  isActive
                    ? "bg-[#013280] text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70"
                }`}
              >
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Application List */}
      <div className="mt-3">
        <ApplicationList
          applications={filteredApplications}
          activeTab={activeTab}
          isLoading={isLoading}
          error={error}
        />
      </div>
    </div>
  );
};

export default ApplicationTabs;