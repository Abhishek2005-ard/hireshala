import { useState } from "react";
import { ExternalLink, Building2, Search, ChevronDown, Plus } from "lucide-react";
import ViewButton from "../../../../components/admin/common/ViewButton";
import CommonPagination from "../../../../components/admin/common/CommonPagination";
import ExportButton from "../../../../components/admin/common/ExportButton";
import { safeExternalUrl } from "../../../../utils/security/safeExternalUrl";

export default function CompanyDirectoryListTable({
  companies = [],
  totalCount = 0,
  searchTerm = "",
  onSearchChange,
  companyTypeFilter = "all",
  onCompanyTypeFilterChange,
  onAddCompany,
  onViewCompany,
  onExport,
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [prevResetState, setPrevResetState] = useState({ companies, searchTerm, companyTypeFilter });

  if (
    prevResetState.companies !== companies ||
    prevResetState.searchTerm !== searchTerm ||
    prevResetState.companyTypeFilter !== companyTypeFilter
  ) {
    setPrevResetState({ companies, searchTerm, companyTypeFilter });
    setCurrentPage(1);
  }

  const totalEntries = companies.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / rowsPerPage));
  const startIndex = (currentPage - 1) * rowsPerPage;
  const endIndex = Math.min(startIndex + rowsPerPage, totalEntries);
  const currentRecords = companies.slice(startIndex, endIndex);

  return (
    <div className="bg-white rounded-xl border border-slate-200/70 shadow-2xs overflow-hidden font-['Inter',sans-serif]">
      {/* CARD HEADER & TOOLBAR */}
      <div className="p-3.5 sm:p-4 border-b border-slate-100 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        {/* Title and total count */}
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm sm:text-base font-medium text-slate-700">
            Company Directory List
          </h2>
          <span className="px-2.5 py-0.5 bg-slate-50 text-slate-400 rounded-full text-[11px] font-normal border border-slate-100">
            Total: {totalCount}
          </span>
        </div>

        {/* Search, Filter & Add Button */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          {/* Search */}
          <div className="relative flex-1 sm:w-64">
            <Search
              size={14}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search company, website..."
              className="w-full h-9 pl-8 pr-3 text-[11px] font-normal bg-white border border-slate-200 rounded-lg text-slate-600 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition shadow-2xs"
            />
          </div>

          {/* Company Type Filter */}
          <div className="relative">
            <select
              value={companyTypeFilter}
              onChange={(e) => onCompanyTypeFilterChange(e.target.value)}
              className="appearance-none h-9 pl-3 pr-8 text-[11px] font-normal bg-white border border-slate-200 rounded-lg text-slate-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 cursor-pointer transition shadow-2xs"
            >
              <option value="all">All Company Types</option>
              <option value="MNC">MNC</option>
              <option value="Startup">Startup</option>
              <option value="Enterprise">Enterprise</option>
              <option value="Mid-size">Mid-size</option>
            </select>
            <ChevronDown
              size={13}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
          </div>

          {/* Export Button */}
          {onExport && (
            <ExportButton
              onClick={onExport}
              label="Export CSV"
            />
          )}

          {/* Add Company Button */}
          {onAddCompany && (
            <button
              type="button"
              onClick={onAddCompany}
              className="h-9 px-3.5 bg-[#0A58D0] hover:bg-[#0848AA] active:scale-95 text-white text-xs font-normal rounded-lg shadow-2xs transition cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5"
            >
              <Plus size={14} />
              <span>Add Company</span>
            </button>
          )}
        </div>
      </div>

      {/* TABLE */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-[11px] font-['Inter',sans-serif]">
          <thead>
            <tr className="bg-[#FAFBFD] border-b border-slate-200/70 text-[11px] font-medium text-slate-400 uppercase tracking-wider select-none">
              <th className="py-3 px-3 text-center w-12 font-medium text-slate-400 whitespace-nowrap">
                S.NO
              </th>
              <th className="py-3 px-3 font-medium text-slate-400 whitespace-nowrap">
                COMPANY NAME
              </th>
              <th className="py-3 px-3 text-center font-medium text-slate-400 whitespace-nowrap">
                COMPANY ICON
              </th>
              <th className="py-3 px-3 font-medium text-slate-400 whitespace-nowrap">
                COMPANY WEBSITE
              </th>
              <th className="py-3 px-3 font-medium text-slate-400 whitespace-nowrap">
                COMPANY TYPE
              </th>
              <th className="py-3 px-3 text-center font-medium text-slate-400 whitespace-nowrap">
                TOTAL RECRUITERS
              </th>
              <th className="py-3 px-3 text-center font-medium text-slate-400 whitespace-nowrap">
                TOTAL POST
              </th>
              <th className="py-3 px-3 text-center font-medium text-slate-400 whitespace-nowrap">
                TOTAL SELECTIONS
              </th>
              <th className="py-3 px-3 text-center whitespace-nowrap sticky right-0 bg-[#FAFBFD] border-l border-slate-200/70 text-slate-400 font-medium z-20">
                VIEW
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 font-normal text-slate-600 bg-white">
            {currentRecords.length === 0 ? (
              <tr>
                <td
                  colSpan={9}
                  className="py-10 text-center text-slate-400 font-normal"
                >
                  No companies found matching your criteria.
                </td>
              </tr>
            ) : (
              currentRecords.map((row, idx) => (
                <tr
                  key={row.id || idx}
                  className="hover:bg-blue-50/30 transition-colors group"
                >
                  {/* S.NO */}
                  <td className="py-2.5 px-3 text-center font-normal text-slate-400 whitespace-nowrap">
                    {startIndex + idx + 1}
                  </td>

                  {/* COMPANY NAME */}
                  <td className="py-2.5 px-3 font-normal text-slate-700 whitespace-nowrap">
                    {row.companyName}
                  </td>

                  {/* COMPANY ICON */}
                  <td className="py-2.5 px-3 text-center whitespace-nowrap">
                    <div className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200/90 bg-white p-1 shadow-2xs">
                      {row.companyIcon ? (
                        <img
                          src={row.companyIcon}
                          alt={row.companyName}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <Building2 size={15} className="text-slate-400" />
                      )}
                    </div>
                  </td>

                  {/* COMPANY WEBSITE */}
                  <td className="py-2.5 px-3 whitespace-nowrap font-normal">
                    {(() => {
                      const safeWebsiteUrl = safeExternalUrl(row.companyWebsite);
                      return safeWebsiteUrl ? (
                        <a
                          href={safeWebsiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:text-blue-700 hover:underline inline-flex items-center gap-1 font-normal"
                        >
                          {row.companyWebsite}
                          <ExternalLink size={11} className="opacity-70" />
                        </a>
                      ) : (
                        <span className="text-slate-500">
                          {row.companyWebsite || "—"}
                        </span>
                      );
                    })()}
                  </td>

                  {/* COMPANY TYPE */}
                  <td className="py-2.5 px-3 whitespace-nowrap font-normal text-slate-600">
                    {row.companyType}
                  </td>

                  {/* TOTAL RECRUITERS */}
                  <td className="py-2.5 px-3 text-center font-normal text-slate-600 whitespace-nowrap">
                    {row.totalRecruiters}
                  </td>

                  {/* TOTAL POST */}
                  <td className="py-2.5 px-3 text-center font-normal text-slate-600 whitespace-nowrap">
                    {row.totalPost}
                  </td>

                  {/* TOTAL SELECTIONS */}
                  <td className="py-2.5 px-3 text-center font-medium text-emerald-600 whitespace-nowrap">
                    {row.totalSelections}
                  </td>

                  {/* VIEW BUTTON (Sticky column) */}
                  <td className="py-2 px-3 text-center whitespace-nowrap sticky right-0 bg-white group-hover:bg-[#F6F9FE] border-l border-slate-100/90 shadow-[-4px_0_8px_-2px_rgba(0,0,0,0.05)] z-10 transition-colors">
                    <ViewButton
                      onClick={() => onViewCompany?.(row)}
                      label="View"
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <CommonPagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalEntries}
        rowsPerPage={rowsPerPage}
        onPageChange={setCurrentPage}
        onRowsPerPageChange={(size) => {
          setRowsPerPage(size);
          setCurrentPage(1);
        }}
      />
    </div>
  );
}
