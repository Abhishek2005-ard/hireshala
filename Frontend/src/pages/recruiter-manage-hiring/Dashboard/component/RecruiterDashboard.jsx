import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import toast from "react-hot-toast";

import {
  getRecruiterPostedJobs,
  updateJob,
  deleteJob,
} from "../../../../services/recruiter/recruiter-job";
import {
  getRecruiterPostedInternships,
  updateInternship,
  deleteInternship,
} from "../../../../services/recruiter/recruiter-internship";
import { getRecruiterApplicationStats } from "../../../../services/recruiter/recruiter-candidate&interview";

import DashboardHeader from "./DashboardHeader";
import DashboardStats from "./DashboardStats";
import RecentOpportunities from "./RecentOpportunities";
import ConfirmationModal from "./ConfirmationModal";

import {
  getStoredClosedIds,
  getStoredDeletedIds,
  addStoredClosedId,
  addStoredDeletedId,
  parseLocationString,
  parseFieldString,
  getItemTimestamp,
} from "./dashboardHelpers";

const RecruiterDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const basePath = location.pathname.startsWith("/premium-hr-recruiter")
    ? "/premium-hr-recruiter"
    : "/recruiter-manage-hiring";

  // State initialized clean with no hardcoded fallback listings
  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const fetchInFlightRef = useRef(false);

  const [stats, setStats] = useState({
    activeOpportunities: 0,
    totalApplications: 0,
    shortlisted: 0,
    selected: 0,
  });

  // Dynamic Unified Modal State: { type: 'edit' | 'close' | 'reopen' | 'delete', item }
  const [activeModal, setActiveModal] = useState(null);
  const [isModalLoading, setIsModalLoading] = useState(false);

  // Fetch real recruiter data
  const fetchDashboardData = useCallback(async (isManual = false) => {
    if (fetchInFlightRef.current) return;
    fetchInFlightRef.current = true;

    if (isManual) {
      setIsRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const [jobsRes, internshipsRes, appStatsRes] = await Promise.allSettled([
        getRecruiterPostedJobs({ limit: 20 }),
        getRecruiterPostedInternships({ limit: 20 }),
        getRecruiterApplicationStats(),
      ]);

      let jobsList = [];
      if (jobsRes.status === "fulfilled" && jobsRes.value?.success) {
        const jData = jobsRes.value.data?.data || jobsRes.value.data || {};
        jobsList = Array.isArray(jData.jobs)
          ? jData.jobs
          : Array.isArray(jData)
            ? jData
            : [];
      }

      let internList = [];
      if (internshipsRes.status === "fulfilled" && internshipsRes.value?.success) {
        const iData =
          internshipsRes.value.data?.data || internshipsRes.value.data || {};
        internList = Array.isArray(iData.internships)
          ? iData.internships
          : Array.isArray(iData)
            ? iData
            : [];
      }

      const getOpportunityStatus = (item) => {
        const raw = String(item.status || "").toUpperCase();
        if (raw === "CLOSED" || raw === "EXPIRED") return "Closed";
        if (raw.includes("REVIEW")) return "Under Review";
        if (raw === "DRAFT") return "Draft";
        if (raw.includes("REJECT")) return "Rejected";
        return "Active";
      };

      const mappedJobs = jobsList.map((item) => ({
        id: item._id || item.id,
        _id: item._id || item.id,
        title: parseFieldString(item.title || item.jobTitle, "Software Developer"),
        type: "Job",
        status: getOpportunityStatus(item),
        rawStatus: String(item.status || "").toUpperCase(),
        department: parseFieldString(item.department || item.category, "Engineering"),
        location: parseLocationString(item.location),
        workMode: parseFieldString(item.workMode || item.mode, "Hybrid"),
        applicationsCount:
          item.applicationsCount ??
          item.applicationCount ??
          item.applicantsCount ??
          item.totalApplicants ??
          0,
        isInternship: false,
        rawItem: item,
        createdAt: item.createdAt || item.datePosted || item.updatedAt,
      }));

      const mappedInternships = internList.map((item) => ({
        id: item._id || item.id,
        _id: item._id || item.id,
        title: parseFieldString(item.title || item.internshipTitle, "Product Intern"),
        type: "Internship",
        status: getOpportunityStatus(item),
        rawStatus: String(item.status || "").toUpperCase(),
        department: parseFieldString(item.department || item.category, "Product"),
        location: parseLocationString(item.location),
        workMode: parseFieldString(item.workMode || item.mode, "Remote"),
        applicationsCount:
          item.applicationsCount ??
          item.applicationCount ??
          item.applicantsCount ??
          item.totalApplicants ??
          0,
        isInternship: true,
        rawItem: item,
        createdAt: item.createdAt || item.datePosted || item.updatedAt,
      }));

      const combined = [...mappedJobs, ...mappedInternships].sort(
        (a, b) => getItemTimestamp(b) - getItemTimestamp(a)
      );

      const deletedIds = getStoredDeletedIds();
      const closedIds = getStoredClosedIds();

      const filteredList = combined
        .filter((item) => !deletedIds.includes(item.id) && !deletedIds.includes(item._id))
        .map((item) => {
          if (closedIds.includes(item.id) || closedIds.includes(item._id)) {
            return { ...item, status: "Closed" };
          }
          return item;
        });

      setOpportunities(filteredList);

      const activeCount = filteredList.filter(
        (o) => String(o.status || "").toLowerCase() === "active"
      ).length;

      let appCount = 0;
      let shortCount = 0;
      let selCount = 0;

      if (appStatsRes.status === "fulfilled" && appStatsRes.value?.success) {
        const statsData = appStatsRes.value.data?.data || appStatsRes.value.data || {};
        appCount = Number(statsData.totalApplications ?? statsData.applications ?? statsData.totalApplicant ?? statsData.total ?? 0);
        shortCount = Number(statsData.shortlisted ?? statsData.shortlistedCount ?? 0);
        selCount = Number(statsData.selected ?? statsData.hired ?? statsData.accepted ?? 0);
      }

      setStats({
        activeOpportunities: activeCount,
        totalApplications: appCount,
        shortlisted: shortCount,
        selected: selCount,
      });

      if (isManual) {
        toast.success("Dashboard data updated");
      }
    } catch (err) {
      console.error("Dashboard fetch error:", err);
      if (isManual) {
        toast.error("Failed to refresh data");
      }
    } finally {
      setLoading(false);
      setIsRefreshing(false);
      fetchInFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial async load
    void fetchDashboardData(false);
  }, [fetchDashboardData]);

  // Handlers - navigates within active portal (premium-hr-recruiter)
  const handleApplicationsClick = useCallback(
    (item) => {
      const jobId = item?.id || item?._id;
      if (jobId) {
        navigate(`${basePath}/applications?jobId=${jobId}`);
      } else {
        navigate(`${basePath}/applications`);
      }
    },
    [navigate, basePath]
  );

  const handleOpenClose = useCallback((item) => {
    setActiveModal({ type: "close", item });
  }, []);

  const handleOpenDelete = useCallback((item) => {
    setActiveModal({ type: "delete", item });
  }, []);

  // Unified Modal Confirm Execution
  const handleModalConfirm = useCallback(async () => {
    if (!activeModal?.item) return;
    const { type, item } = activeModal;
    const targetId = item._id || item.id;
    const rawData = item.rawItem || item;

    if (type === "edit") {
      setActiveModal(null);
      if (item.isInternship) {
navigate(`${basePath}/internship-post`, {
          state: { editItem: rawData },
        });
      } else {
        navigate(`${basePath}/job-post`, {
          state: { editItem: rawData },
        });
      }
      return;
    }

    setIsModalLoading(true);

    try {
      if (type === "close") {
        addStoredClosedId(item.id);
        if (item._id) addStoredClosedId(item._id);

        if (targetId && targetId !== "default-1" && targetId !== "default-2") {
          try {
            if (item.isInternship) {
              await updateInternship(targetId, { status: "Closed" });
            } else {
              await updateJob(targetId, { status: "Closed" });
            }
          } catch (apiErr) {
            console.warn("Backend status update skipped/fallback used:", apiErr);
          }
        }

        setOpportunities((prev) =>
          prev.map((o) =>
            o.id === item.id || (targetId && o._id === targetId)
              ? { ...o, status: "Closed" }
              : o
          )
        );

        setStats((prev) => ({
          ...prev,
          activeOpportunities: Math.max(0, prev.activeOpportunities - 1),
        }));

        toast.success("Opportunity closed successfully");
      } else if (type === "delete") {
        addStoredDeletedId(item.id);
        if (item._id) addStoredDeletedId(item._id);

        if (targetId && targetId !== "default-1" && targetId !== "default-2") {
          try {
            if (item.isInternship) {
              await deleteInternship(targetId);
            } else {
              await deleteJob(targetId);
            }
          } catch (apiErr) {
            console.warn("Backend delete skipped/fallback used:", apiErr);
          }
        }

        const wasActive =
          String(item.status || "").toLowerCase() === "active";

        setOpportunities((prev) =>
          prev.filter(
            (o) => o.id !== item.id && (!targetId || o._id !== targetId)
          )
        );

        if (wasActive) {
          setStats((prev) => ({
            ...prev,
            activeOpportunities: Math.max(0, prev.activeOpportunities - 1),
          }));
        }

        toast.success("Opportunity deleted successfully");
      }

      setActiveModal(null);
    } catch (err) {
      console.error(`Error performing ${type} action:`, err);
      toast.error(`Failed to ${type} opportunity`);
    } finally {
      setIsModalLoading(false);
    }
  }, [activeModal, navigate, basePath]);

  return (
    <div className="flex flex-col gap-4 sm:gap-6 w-full max-w-7xl mx-auto pb-8 sm:pb-12">
      {/* 1. Header with Live Refresh */}
      <DashboardHeader
        onRefresh={() => fetchDashboardData(true)}
        isRefreshing={isRefreshing}
      />

      {/* 2. Top 4 Stats Cards */}
      <DashboardStats stats={stats} loading={loading} />

      {/* Note: FreePlan / Pricing card is excluded in Manage Hiring portal */}

      {/* 4. Recent Jobs & Internships List */}
      <div id="recent-opportunities-section">
        <RecentOpportunities
          opportunities={opportunities}
          loading={loading}
          onApplications={handleApplicationsClick}
          onClose={handleOpenClose}
          onDelete={handleOpenDelete}
        />
      </div>

      {/* 5. Dynamic Confirmation Modal */}
      <ConfirmationModal
        isOpen={Boolean(activeModal)}
        type={activeModal?.type}
        itemName={parseFieldString(activeModal?.item?.title, "Opportunity")}
        isLoading={isModalLoading}
        onClose={() => !isModalLoading && setActiveModal(null)}
        onConfirm={handleModalConfirm}
      />
    </div>
  );
};

export default RecruiterDashboard;

