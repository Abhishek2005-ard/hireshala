import { memo } from "react";
import { ExternalLink } from "lucide-react";
import CommonPagination from "../../../../components/admin/common/CommonPagination";
import ExportButton from "../../../../components/admin/common/ExportButton";
import { formatRecruiterId } from "../../../../utils/helper/adminMapperUtils";
import { safeExternalUrl } from "../../../../utils/security/safeExternalUrl";

const VacancyTable = ({
  vacancies = [],
  totalItems = 0,
  currentPage = 1,
  rowsPerPage = 10,
  onPageChange,
  onRowsPerPageChange,
  onSelectVacancy,
  onExportReport,
  isLoading = false,
  loadError = "",
  onRetry,
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / rowsPerPage));

  // Category Badge helper
  const renderCategoryBadge = (category) => {
    switch (category) {
      case "Job":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]/60 whitespace-nowrap">
            Job
          </span>
        );
      case "Premium Opportunity":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-[#F5F3FF] text-[#7C3AED] border border-[#DDD6FE]/60 whitespace-nowrap">
            Premium Opportunity
          </span>
        );
      case "Internship":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]/60 whitespace-nowrap">
            Internship
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700 whitespace-nowrap">
            {category}
          </span>
        );
    }
  };

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl shadow-2xs overflow-hidden font-['Inter',sans-serif]">
      {/* Top Header */}
      <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#F1F5F9]">
        <div>
          <h2 className="text-sm font-semibold text-[#0F172A]">
            Total Vacancies List
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            {totalItems} matching active records
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-[#94A3B8] hidden sm:inline">Active vacancies only</span>
          {onExportReport && (
            <ExportButton
              onClick={onExportReport}
              label="Export Report"
            />
          )}
        </div>
      </div>

      {/* Table Scrollable Container */}
      <div className="overflow-x-auto min-h-[380px]">
        <table className="w-full text-left border-collapse min-w-[1850px]">
          <thead>
            <tr className="border-b border-[#F1F5F9] bg-[#F8FAFC]/50 text-[11px] font-semibold text-[#64748B] uppercase tracking-wider select-none">
              <th className="py-3 px-3.5 w-14">S. No.</th>
              <th className="py-3 px-3.5">Job ID</th>
              <th className="py-3 px-3.5">Company Name</th>
              <th className="py-3 px-3.5">Company Type</th>
              <th className="py-3 px-3.5">Recruiter Name</th>
              <th className="py-3 px-3.5">Recruiter ID</th>
              <th className="py-3 px-3.5">Profile</th>
              <th className="py-3 px-3.5">Freshers / Experienced</th>
              <th className="py-3 px-3.5">Min. Experience</th>
              <th className="py-3 px-3.5">CTC (LPA)</th>
              <th className="py-3 px-3.5">Category</th>
              <th className="py-3 px-3.5 text-center">Number of Openings</th>
              <th className="py-3 px-3.5 text-center">Total Applications</th>
              <th className="py-3 px-3.5">Posted Date</th>
              <th className="py-3 px-3.5">Closing Date</th>
              <th className="py-3 px-3.5">Location</th>
              <th className="py-3 px-3.5">Work Mode</th>
              <th className="py-3 px-3.5">Job URL</th>
              <th className="py-3 px-3.5">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F8FAFC]">
            {loadError ? (
              <tr>
                <td colSpan={19} className="py-12 text-center text-xs text-red-600">
                  <span>{loadError}</span>
                  {onRetry && (
                    <button
                      type="button"
                      onClick={onRetry}
                      className="ml-2 font-semibold text-[#2563EB] underline cursor-pointer"
                    >
                      Retry
                    </button>
                  )}
                </td>
              </tr>
            ) : isLoading ? (
              <tr>
                <td colSpan={19} className="py-12 text-center text-xs text-[#64748B]">
                  Loading active vacancies...
                </td>
              </tr>
            ) : vacancies.length === 0 ? (
              <tr>
                <td colSpan={19} className="py-12 text-center text-xs text-[#94A3B8]">
                  No vacancies found matching your filters.
                </td>
              </tr>
            ) : (
              vacancies.map((item, index) => {
                const sNoDisplay =
                  (currentPage - 1) * rowsPerPage + index + 1;

                return (
                  <tr
                    key={item.id || item.jobId || index}
                    onClick={() => onSelectVacancy(item)}
                    className="hover:bg-slate-50/70 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-3.5 text-xs text-[#64748B] font-normal">
                      {sNoDisplay}
                    </td>
                    <td className="py-3.5 px-3.5 text-xs font-semibold text-[#2563EB] whitespace-nowrap hover:underline">
                      {item.jobId}
                    </td>
                    <td className="py-3.5 px-3.5 text-xs font-bold text-[#0F172A] whitespace-nowrap">
                      {item.companyName}
                    </td>
                    <td className="py-3.5 px-3.5 text-xs text-[#475569] font-normal whitespace-nowrap">
                      {item.companyType}
                    </td>
                    <td className="py-3.5 px-3.5 text-xs font-medium text-[#0F172A] whitespace-nowrap">
                      {item.recruiterName}
                    </td>
                    <td className="py-3.5 px-3.5 text-xs text-[#64748B] font-normal whitespace-nowrap">
                      {formatRecruiterId(item.recruiterId, { managed: item.category === "Premium Opportunity" })}
                    </td>
                    <td className="py-3.5 px-3.5 text-xs text-[#334155] font-medium whitespace-nowrap">
                      {item.profile}
                    </td>
                    <td className="py-3.5 px-3.5 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded text-[11px] font-medium bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0]/70">
                        {item.freshersOrExperienced}
                      </span>
                    </td>
                    <td className="py-3.5 px-3.5 text-xs text-[#475569] font-normal whitespace-nowrap">
                      {item.minExperience}
                    </td>
                    <td className="py-3.5 px-3.5 text-xs text-[#334155] font-medium whitespace-nowrap">
                      {item.ctc}
                    </td>
                    <td className="py-3.5 px-3.5 whitespace-nowrap">
                      {renderCategoryBadge(item.category)}
                    </td>
                    <td className="py-3.5 px-3.5 text-xs text-[#334155] font-semibold text-center whitespace-nowrap">
                      {item.numberOfOpenings}
                    </td>
                    <td className="py-3.5 px-3.5 text-xs text-[#334155] font-normal text-center whitespace-nowrap">
                      {item.totalApplications}
                    </td>
                    <td className="py-3.5 px-3.5 text-xs text-[#64748B] font-normal whitespace-nowrap">
                      {item.postedDate}
                    </td>
                    <td className="py-3.5 px-3.5 text-xs text-[#64748B] font-normal whitespace-nowrap">
                      {item.closingDate}
                    </td>
                    <td className="py-3.5 px-3.5 text-xs text-[#334155] font-normal whitespace-nowrap">
                      {item.location}
                    </td>
                    <td className="py-3.5 px-3.5 text-xs text-[#334155] font-normal whitespace-nowrap">
                      {item.workMode}
                    </td>
                    <td className="py-3.5 px-3.5 whitespace-nowrap">
                      {(() => {
                        const fallbackJobUrl =
                          item.opportunityKind === "INTERNSHIP"
                            ? `/internships/${item.id}`
                            : `/jobs/${item.jobId || item.id}`;
                        const href = item.jobUrl
                          ? safeExternalUrl(item.jobUrl)
                          : fallbackJobUrl;
                        return href ? (
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] hover:underline"
                          >
                            <span>View Job</span>
                            <ExternalLink className="w-3 h-3 stroke-[2.2]" />
                          </a>
                        ) : (
                          <span
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-xs font-medium text-slate-400"
                          >
                            Invalid URL
                          </span>
                        );
                      })()}
                    </td>
                    <td className="py-3.5 px-3.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectVacancy(item);
                        }}
                        className="px-3 py-1 rounded-md border border-[#E2E8F0] hover:border-slate-300 hover:bg-slate-50 text-xs font-medium text-[#334155] transition shadow-2xs cursor-pointer"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <CommonPagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalItems}
        rowsPerPage={rowsPerPage}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
        pageSizeOptions={[10, 25, 50, 100, 500, 1000]}
        itemLabel="vacancies"
      />
    </div>
  );
};

export default memo(VacancyTable);
