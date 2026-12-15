import { useEffect, useState } from "react";
import { statsCards as initialStatsCards } from "../data/applicationData";
import { getApplicationSummary } from "../../../../services/candidate/applicationServices";

const StatsCards = () => {
  const [stats, setStats] = useState({
    totalApplications: null,
    jobApplications: null,
    internshipApplications: null,
    managedHiringApplications: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;
    const fetchSummary = async () => {
      try {
        const res = await getApplicationSummary();
        if (!isMounted) return;
        if (res?.success && res?.data?.data) {
          const summaryData = res.data.data;
          setError(null);
          setStats({
            totalApplications: summaryData.totalApplications ?? 0,
            jobApplications: summaryData.jobApplications ?? 0,
            internshipApplications: summaryData.internshipApplications ?? 0,
            managedHiringApplications:
              summaryData.managedHiringApplications ??
              summaryData.managedApplications ??
              summaryData.premiumApplications ??
              0,
          });
        } else {
          setError(res?.message || "Unable to load application counts.");
        }
      } catch (error) {
        if (isMounted) setError(error?.message || "Unable to load application counts.");
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    void fetchSummary();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 2xl:flex 2xl:w-auto 2xl:items-center 2xl:gap-3.5">
      {initialStatsCards.map((card) => {
        const Icon = card.icon;
        let displayValue = card.value;
        if (!loading) {
          if (card.id === "applications" && stats.totalApplications !== null) {
            displayValue = stats.totalApplications;
          } else if (card.id === "job-applications" && stats.jobApplications !== null) {
            displayValue = stats.jobApplications;
          } else if (card.id === "internships" && stats.internshipApplications !== null) {
            displayValue = stats.internshipApplications;
          } else if (
            (card.id === "Premium Opportunities" || card.id === "managed-hiring") &&
            stats.managedHiringApplications !== null
          ) {
            displayValue = stats.managedHiringApplications;
          }
        }

        return (
          <div
            key={card.id}
            className="flex w-full min-w-0 items-center gap-3 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-[0_2px_8px_rgba(0,0,0,0.03)] 2xl:w-[210px] 2xl:rounded-xl 2xl:p-3"
          >
            {/* ICON CONTAINER */}
            <div
              className="flex size-11 shrink-0 items-center justify-center rounded-xl sm:size-12"
              style={{ backgroundColor: card.iconBg }}
            >
              <Icon
                size={22}
                color={card.iconColor}
                strokeWidth={2.2}
              />
            </div>
            {/* CARD TEXT CONTENT */}
            <div className="flex min-w-0 flex-1 flex-col justify-center font-hanken">
              {/* Label */}
              <span className="block truncate text-[11px] font-bold uppercase tracking-wide text-slate-800">
                {card.label}
              </span>
              {/* Value */}
              <span className="mt-0.5 block text-lg font-bold leading-none text-slate-900 sm:text-xl">
                {loading ? "..." : error ? "—" : displayValue}
              </span>
              {/* Description */}
              <span className="mt-1 block truncate text-[11px] leading-tight text-slate-500">
                {card.description}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
export default StatsCards;