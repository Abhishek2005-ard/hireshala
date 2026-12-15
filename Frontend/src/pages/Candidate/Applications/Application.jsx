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

  // Return formatted object
  // which ApplicationTabs can display
  return {
    id: item?._id || idx + 1,
    _id: item?._id,
    logo,
    companyName: compName,
    jobTitle: targetOpp?.title,
    location: loc,
    salary: sal,
    employmentType:
      targetOpp?.employmentType ||
      targetOpp?.internshipType ||
      (isJob ? "Full-Time" : "Internship"),
    appliedDate: formatAppliedDate(item),
    status: item?.status?.toLowerCase() || "pending",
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

  useEffect(() => {
    let isMounted = true;
    const requestId = ++requestIdRef.current;
    //For 3 Independet api's we use Promise.all , a general api 
    Promise.all([
      fetchAllCandidateApplications(),
      getPublicJobs({ limit: 50 }),
      getPublicInternships({ limit: 50 }),
    ])
      .then(([resApps, resJobs, resInternships]) => {
        if (!isMounted || requestId !== requestIdRef.current) return;
        const rawApps = extractApplicationsList(resApps);
        const oppMap = buildOppMap(resJobs, resInternships);

        if (!resApps?.success) {
          setApplicationsList([]);
          setError(resApps?.message || "Unable to load applications.");
          return;
        }

        setError(null);
        const formatted = Array.isArray(rawApps)
          ? rawApps.map((item, idx) => formatAppRecord(item, idx, oppMap))
          : [];
        setApplicationsList(formatted);
      })
      .catch((err) => {
        if (!isMounted || requestId !== requestIdRef.current) return;
        setApplicationsList([]);
        setError(err?.message || "Unable to load applications.");
      })
      .finally(() => {
        if (isMounted && requestId === requestIdRef.current) setIsLoading(false);
      });

    return () => {
      isMounted = false;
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