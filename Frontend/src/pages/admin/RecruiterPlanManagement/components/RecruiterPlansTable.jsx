import { memo } from "react";
import CommonPagination from "../../../../components/admin/common/CommonPagination";

const FILTER_LABELS = {
  All: "All Recruiters",
  Default: "Default Plan",
  ActiveCustom: "Active Custom Plans",
  ExpiredCustom: "Expired Custom Plans",
  Disabled: "Disabled Free Jobs",
  PaidServices: "Purchased Paid Services",
};

const renderPlanTypeBadge = (planType) => {
  if (planType === "Custom") {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200/70 text-[#005DF6] text-[11px] font-medium">
        Custom
      </span>
    );
  }
  if (planType === "Disabled") {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200/70 text-rose-700 text-[11px] font-medium">
        Disabled
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200/80 text-slate-600 text-[11px] font-medium">
      Default
    </span>
  );
};

const renderCustomStatusBadge = (planType, customStatusText) => {
  if (planType !== "Custom") {
    return <span className="text-[11px] font-normal text-slate-400">NA</span>;
  }
  if (customStatusText === "Active") {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/70 text-emerald-700 text-[11px] font-medium">
        Active
      </span>
    );
  }
  if (customStatusText === "Expired") {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200/70 text-amber-700 text-[11px] font-medium">
        Expired
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200/70 text-rose-700 text-[11px] font-medium">
      Inactive
    </span>
  );
};

const getUsageBarColor = (pct) => {
  if (pct >= 100) return "bg-rose-500";
  if (pct >= 80) return "bg-amber-500";
  return "bg-[#005DF6]";
};

const RecruiterPlansTable = ({
  recruiters,
  loading,
  activeFilter,
  pagination,
  rowsPerPage = 10,
  onPageChange,
  onRowsPerPageChange,
  onManageRecruiter,
}) => {
  const page = pagination?.page ?? 1;
  const limit = pagination?.limit ?? rowsPerPage;
  const totalFiltered = pagination?.total ?? recruiters.length;
  const totalAll = pagination?.totalAll ?? totalFiltered;
  const totalPages = pagination?.totalPages ?? 1;
  const startIndex = (page - 1) * limit;

  const renderTableBody = () => {
    if (loading) {
      return (
        <tr>
          <td
            colSpan={14}
            className="py-10 px-4 text-center text-xs text-slate-500"
          >
            Loading recruiter plans...
          </td>
        </tr>
      );
    }

    if (!recruiters.length) {
      return (
        <tr>
          <td
            colSpan={14}
            className="py-8 px-4 text-center text-xs text-slate-500"
          >
            No active recruiters match the selected filter or search query.
          </td>
        </tr>
      );
    }

    return recruiters.map((rec, idx) => {
      const used = Number(rec.freeJobsUsedThisMonth || 0);
      const monthlyLimit = Number(rec.monthlyLimit || 0);
      const pct =
        !rec.isQuotaDisabled && monthlyLimit > 0
          ? Math.min(100, Math.round((used / monthlyLimit) * 100))
          : 0;
      const barColor = getUsageBarColor(pct);

      return (
        <tr
          key={rec._id}
          className="hover:bg-blue-50/30 transition-colors align-middle"
        >
          <td className="py-3 px-3.5 font-normal text-slate-400">
            {startIndex + idx + 1}
          </td>
          <td className="py-3 px-3.5 font-medium text-blue-600 whitespace-nowrap">
            {rec.uniqueId}
          </td>
          <td className="py-3 px-3.5 font-medium text-slate-800 whitespace-nowrap">
            {rec.recruiterName}
          </td>
          <td className="py-3 px-3.5 font-normal text-slate-600 whitespace-nowrap">
            {rec.companyName}
          </td>
          <td className="py-3 px-3.5 text-slate-500 whitespace-nowrap">
            {rec.email}
          </td>
          <td className="py-3 px-3.5 text-slate-500 whitespace-nowrap">
            {rec.mobile}
          </td>
          <td className="py-3 px-3.5 whitespace-nowrap">
            {renderPlanTypeBadge(rec.planType)}
          </td>
          <td className="py-3 px-3.5">
            {rec.isQuotaDisabled ? (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-rose-700">0 / Disabled</span>
                  <span className="text-[10px] text-slate-500">
                    {used} used
                  </span>
                </div>
                <div className="w-full h-1.5 bg-rose-100 rounded-full overflow-hidden">
                  <div className="h-full w-full bg-rose-400/75 rounded-full" />
                </div>
                <p className="text-[10px] text-rose-600">
                  {rec.disabledNote} · Resets monthly
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-800">
                    {used} / {monthlyLimit} used
                  </span>
                  <span className="text-[10px] font-medium text-slate-500">
                    {pct}%
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${barColor} rounded-full transition-all duration-300`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-[10px] text-slate-400">
                  Resets 1st of every month
                </p>
              </div>
            )}
          </td>
          <td className="py-3 px-3.5 font-medium text-slate-700 whitespace-nowrap">
            {rec.applicationLimitText}
          </td>
          <td className="py-3 px-3.5 text-[11px] text-slate-500 whitespace-nowrap">
            {rec.customValidityText}
          </td>
          <td className="py-3 px-3.5 whitespace-nowrap">
            {renderCustomStatusBadge(rec.planType, rec.customStatusText)}
          </td>
          <td className="py-3 px-3.5 font-medium text-slate-800 whitespace-nowrap">
            {rec.totalFreeJobsPosted}
          </td>
          <td className="py-3 px-3.5 whitespace-nowrap">
            <span className="font-medium text-slate-800">
              {rec.paidJobsTotal} Total
            </span>
            <span className="text-slate-300 mx-1">/</span>
            <span className="font-medium text-emerald-600">
              {rec.paidJobsThisMonth} This Mo
            </span>
          </td>
          <td className="py-3 px-3.5 text-right whitespace-nowrap">
            <button
              type="button"
              onClick={() => onManageRecruiter(rec._id)}
              className="px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11px] font-medium shadow-2xs transition-colors cursor-pointer"
            >
              View / Manage
            </button>
          </td>
        </tr>
      );
    });
  };

  return (
    <section className="bg-white border border-slate-200/80 rounded-2xl shadow-2xs overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-white">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-sm font-semibold text-slate-900 tracking-tight">
            Active Recruiters Directory &amp; Quotas
          </h2>
          <span className="px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200/70 text-[#005DF6] text-[11px] font-medium">
            Filter: {FILTER_LABELS[activeFilter] || "All Recruiters"}
          </span>
        </div>
        <span className="text-xs font-normal text-slate-500">
          Showing {recruiters.length} of {totalFiltered} matching ({totalAll}{" "}
          total)
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[1380px]">
          <thead>
            <tr className="bg-[#FAFBFD] border-b border-slate-100 text-[11px] font-medium uppercase tracking-wider text-slate-500">
              <th className="py-3 px-3.5 whitespace-nowrap">S.No.</th>
              <th className="py-3 px-3.5 whitespace-nowrap">Unique ID</th>
              <th className="py-3 px-3.5 whitespace-nowrap">Recruiter Name</th>
              <th className="py-3 px-3.5 whitespace-nowrap">Company Name</th>
              <th className="py-3 px-3.5 whitespace-nowrap">Email ID</th>
              <th className="py-3 px-3.5 whitespace-nowrap">Mobile No</th>
              <th className="py-3 px-3.5 whitespace-nowrap">Plan Type</th>
              <th className="py-3 px-3.5 whitespace-nowrap min-w-[190px]">
                Free Job Limits (Monthly)
              </th>
              <th className="py-3 px-3.5 whitespace-nowrap">
                Application Limit
              </th>
              <th className="py-3 px-3.5 whitespace-nowrap">Custom Validity</th>
              <th className="py-3 px-3.5 whitespace-nowrap">Custom Status</th>
              <th className="py-3 px-3.5 whitespace-nowrap">
                Total Free Posted
              </th>
              <th className="py-3 px-3.5 whitespace-nowrap">
                Paid Jobs Posted
              </th>
              <th className="py-3 px-3.5 whitespace-nowrap text-right">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {renderTableBody()}
          </tbody>
        </table>
      </div>

      {!loading && totalFiltered > 0 && (
        <div className="px-4 py-3 border-t border-slate-200 bg-white">
          <CommonPagination
            currentPage={page}
            totalPages={totalPages}
            totalItems={totalFiltered}
            rowsPerPage={limit}
            onPageChange={onPageChange}
            onRowsPerPageChange={onRowsPerPageChange}
            pageSizeOptions={[10, 25, 50, 100]}
            showPageSize
          />
        </div>
      )}
    </section>
  );
};

export default memo(RecruiterPlansTable);
