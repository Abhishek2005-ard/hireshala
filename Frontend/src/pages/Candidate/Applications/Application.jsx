import { useEffect, useState, useMemo, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import SearchBar from "../../../components/Common_ui/SearchBar/SearchBar";
import TrackerHeader from "./components/TrackerHeader";
import NoteBanner from "./components/NoteBanner";
import ApplicationTabs from "./components/ApplicationTabs";
import HireshalaServices from "./components/HireShalaServices";
import { getCandidateApplications } from "../../../services/candidate/applicationServices";
import { getPublicJobs } from "../../../services/jobs/publicJobService";
import { getPublicInternships } from "../../../services/internship/publicInternshipService";
import { subscribeLiveSync } from "../../../utils/opportunityEvents";
import {
  applyOpportunityStatusToRecord,
  getApplicationOpportunityId,
  getApplicationSnapshot,
  isApplicationOpportunityDeleted,
  rememberApplicationSnapshot,
} from "./utils/applicationStatus";
import {
  formatPackageStr,
  extractLogoUrl,
  extractCompanyName,
  formatLocationStr,
} from "../../../utils/helper/detailsDataHelper";
import { isManagedOpportunity } from "../../../utils/helper/opportunityFormatter";

const formatAppliedDate = (item) => {
  const rawDate = item?.createdAt || item?.appliedAt;
  return rawDate ? new Date(rawDate).toLocaleDateString() : "Recently";
};

// ================================
// Utility Function:
// Converts raw application data into
// UI-friendly application objects.
// ================================
const formatAppRecord = (item, idx, oppMap = new Map()) => {
  const isJob =
    item?.applicationType === "JOB" ||
    Boolean(item?.jobId);

  // Get the related opportunity reference
  const oppRef =
    item?.jobId ||
    item?.internshipId ||
    {};

  const oppObj =
    typeof oppRef === "object" && oppRef !== null ? oppRef : {};

  // Extract Opportunity ID
  const oppId =
    typeof oppRef === "string"
      ? oppRef
      : oppRef?._id;

  // Find full opportunity details
  // from jobs/internships map
  const fullOpp =
    (oppId && oppMap.get(String(oppId))) ||
    oppObj;

  // Merge opportunity references
  // with full opportunity details
  const targetOpp = {
    ...oppObj,
    ...fullOpp,
  };

  const isManaged = Boolean(
    item?.isManaged === true ||
      item?.applicationType === "MANAGED_HIRING" ||
      isManagedOpportunity(targetOpp) ||
      isManagedOpportunity(oppObj) ||
      isManagedOpportunity(item)
  );

  // Extract display data for UI
  const logo = extractLogoUrl(targetOpp, item);
  const compName = extractCompanyName(targetOpp, item);
  const sal = formatPackageStr(
    targetOpp?.package,
    targetOpp?.stipend,
    targetOpp?.internshipType
  );
  const loc =
    formatLocationStr(targetOpp?.location) ||
    "India";

  const appKey = item?._id ? String(item._id) : "";
  const cached = appKey ? getApplicationSnapshot(appKey) : null;
  const deletedOpportunity = isApplicationOpportunityDeleted(item);
  const liveTitle = targetOpp?.title || item?.jobTitle || item?.opportunityTitle || "";
  const resolvedTitle = liveTitle || cached?.title || "";
  const resolvedCompanyName = targetOpp?.title ? compName : (cached?.companyName || compName);
  const resolvedLogo = logo || cached?.logo || "";
  const resolvedLocation = (targetOpp?.location ? loc : cached?.location) || loc;
  const resolvedSalary = (targetOpp?.package || targetOpp?.stipend ? sal : cached?.salary) || sal;
  const resolvedEmploymentType =
    targetOpp?.employmentType ||
    targetOpp?.internshipType ||
    cached?.employmentType ||
    (isJob ? "Full-Time" : "Internship");
  const resolvedOppId = oppId ? String(oppId) : (cached?.opportunityId || "");

  if (appKey && liveTitle) {
    rememberApplicationSnapshot(appKey, {
      title: liveTitle,
      companyName: resolvedCompanyName,
      logo: resolvedLogo,
      location: resolvedLocation,
      salary: resolvedSalary,
      employmentType: resolvedEmploymentType,
      opportunityId: resolvedOppId,
    });
  }

  // Return formatted object
  // which ApplicationTabs can display
  return {
    id: item?._id || idx + 1,
    _id: item?._id,
    logo: resolvedLogo,
    companyName: resolvedCompanyName,
    jobTitle: resolvedTitle || undefined,
    location: resolvedLocation,
    salary: resolvedSalary,
    employmentType: resolvedEmploymentType,
    appliedDate: formatAppliedDate(item),
    status: item?.status?.toLowerCase() || "pending",
    opportunityId: resolvedOppId,
    opportunityStatus: targetOpp?.status || (deletedOpportunity ? "DELETED" : ""),
    type: isJob ? "job" : "internship",
    isManaged,
    applicationType: item?.applicationType,
    rawApplication: item,
    companyId: targetOpp?.companyId || item?.companyId,
  };
};

const extractApplicationsList = (res) =>
  res?.data?.data?.applications ||
  res?.data?.applications ||
  (Array.isArray(res?.data?.data) ? res.data.data : []);

const fetchAllCandidateApplications = async () => {
  const firstRes = await getCandidateApplications({ page: 1, limit: 100 });
  if (!firstRes?.success) return firstRes;

  const firstApps = extractApplicationsList(firstRes);
  const payload = firstRes?.data?.data || firstRes?.data || {};
  const totalPages = Number(payload?.pagination?.totalPages) || 1;
  if (totalPages <= 1) return firstRes;

  const remainingPages = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, i) =>
      getCandidateApplications({ page: i + 2, limit: 100 })
    )
  );

  const allApps = [...firstApps];
  for (const pageRes of remainingPages) {
    if (!pageRes?.success) return pageRes;
    allApps.push(...extractApplicationsList(pageRes));
  }

  return {
    ...firstRes,
    data: {
      ...firstRes.data,
      data: {
        ...(typeof payload === "object" && !Array.isArray(payload) ? payload : {}),
        applications: allApps,
      },
    },
  };
};

// ====================================
// Builds a lookup map of all Jobs and
// Internships using Opportunity ID.
// ====================================
const buildOppMap = (resJobs, resInternships) => {
  
  // Extract Jobs API data
  const rawJobs = resJobs?.data?.data?.jobs || resJobs?.data?.jobs || (Array.isArray(resJobs?.data?.data) ? resJobs.data.data : []);

  // Extract Internships API data

  const rawInternships = resInternships?.data?.data?.internships || resInternships?.data?.internships || (Array.isArray(resInternships?.data?.data) ? resInternships.data.data : []);
  // Store opportunities in Map

  const oppMap = new Map();
  [...rawJobs, ...rawInternships].forEach((opp) => {
    if (opp?._id) {
      oppMap.set(String(opp._id), opp);
    }
  });
  return oppMap;
};

const Application = () => {
  
  const [searchParams, setSearchParams] = useSearchParams();

    // Search value from URL params

  const searchValue = searchParams.get("search") || "";
  const [activeTab, setActiveTab] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [applicationsList, setApplicationsList] = useState([]);
  const requestIdRef = useRef(0);
  const trackedOppIdsRef = useRef(new Set());

  useEffect(() => {
    let isMounted = true;

    const loadApplications = async ({ silent = false } = {}) => {
      const requestId = ++requestIdRef.current;
      const isActiveRequest = () => isMounted && requestId === requestIdRef.current;
      if (!silent) {
        setIsLoading(true);
      }

      try {
        const [resApps, resJobs, resInternships] = await Promise.all([
          fetchAllCandidateApplications(),
          getPublicJobs({ limit: 50 }),
          getPublicInternships({ limit: 50 }),
        ]);
        if (!isActiveRequest()) return;

        const rawApps = extractApplicationsList(resApps);
        const oppMap = buildOppMap(resJobs, resInternships);

        if (!resApps?.success) {
          if (!silent) {
            setApplicationsList([]);
            setError(resApps?.message || "Unable to load applications.");
          }
          return;
        }

        setError(null);
        const formatted = Array.isArray(rawApps)
          ? rawApps.map((item, idx) => formatAppRecord(item, idx, oppMap))
          : [];
        trackedOppIdsRef.current = new Set(
          formatted.map((app) => getApplicationOpportunityId(app)).filter(Boolean)
        );
        setApplicationsList(formatted);
      } catch (err) {
        if (!isActiveRequest() || silent) return;
        setApplicationsList([]);
        setError(err?.message || "Unable to load applications.");
      } finally {
        if (isActiveRequest() && !silent) setIsLoading(false);
      }
    };

    void loadApplications();

    const unsubscribeSync = subscribeLiveSync({
      onRefresh: () => {
        if (isMounted) void loadApplications({ silent: true });
      },
      onOpportunityChange: ({ id: changedId, status: nextStatus } = {}) => {
        if (!isMounted || !changedId) return;
        const targetId = String(changedId);
        if (!trackedOppIdsRef.current.has(targetId)) return;

        if (nextStatus) {
          setApplicationsList((prev) =>
            prev.map((app) => applyOpportunityStatusToRecord(app, targetId, nextStatus))
          );
        }
        void loadApplications({ silent: true });
      },
    });

    return () => {
      isMounted = false;
      unsubscribeSync();
    };
  }, []);

  const handleSearchChange = (event) => {
    const nextSearchParams = new URLSearchParams(searchParams);
    const value = event.target.value;
    if (value) {
      nextSearchParams.set("search", value);
    } else {
      nextSearchParams.delete("search");
    }
    setSearchParams(nextSearchParams, { replace: true });
  };
  

  //First useMemo will render -> is we have a specific application then filters it or gives list of applications or gives empty list
  const filteredApplications = useMemo(() => {
    const query = searchValue.trim().toLowerCase();
    if (!query) {
      return applicationsList;
    }
    return applicationsList.filter((application) => {
      const searchableText = [
        application.jobTitle,
        application.companyName,
        application.location,
        application.employmentType,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(query);
    });
  }, [searchValue, applicationsList]);

  return (
    <main className="box-border min-h-screen w-full min-w-0 overflow-x-hidden bg-[#FFFFFF]">
      <div className="box-border flex min-w-0 w-full flex-col gap-6 px-6 py-6">
        {/* Mobile Search Bar (Hidden on Desktop) */}
        <div className="block lg:hidden w-full">
          <SearchBar
            value={searchValue}
            onChange={handleSearchChange}
            placeholder="Search by role, locations, company..."
          />
        </div>
        {/* Tracker Header */} <TrackerHeader activeTab={activeTab} setActiveTab={setActiveTab} />
        {/* Note Banner */} <NoteBanner />
        {/* Applications / Tabs */} <ApplicationTabs applications={filteredApplications} activeTab={activeTab} setActiveTab={setActiveTab} isLoading={isLoading} error={error} />
        <HireshalaServices />
      </div>
    </main>
  );
};

export default Application;