import { useState } from "react";
import { ExternalLink } from "lucide-react";
import ViewButton from "../../../../components/admin/common/ViewButton";
import CommonPagination from "../../../../components/admin/common/CommonPagination";
import { safeExternalUrl } from "../../../../utils/security/safeExternalUrl";

export default function NotListedCompaniesTable({
  companies = [],
  onDeleteCompany,
  onAddToList,
  onViewCompany,
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [prevCompanies, setPrevCompanies] = useState(companies);

  if (prevCompanies !== companies) {
    setPrevCompanies(companies);
    setCurrentPage(1);
  }

  const totalEntries = companies.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / rowsPerPage));
  const startIndex = (currentPage - 1) * rowsPerPage;
  const endIndex = Math.min(startIndex + rowsPerPage, totalEntries);
  const currentRecords = companies.slice(startIndex, endIndex);

  return (
    <div className="bg-white rounded-xl border border-slate-200/70 shadow-2xs overflow-hidden font-['Inter',sans-serif]">
      {/* CARD HEADER */}
      <div className="p-3.5 sm:p-4 border-b border-slate-100 flex items-center justify-between">
        <h2 className="text-sm sm:text-base font-medium text-slate-700">
          Not Listed Companies (Pending Approvals)
        </h2>
        <span className="px-2.5 py-0.5 bg-amber-50 text-amber-700 rounded-full text-[11px] font-normal border border-amber-200/60">
          Pending: {companies.length}
        </span>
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
              <th className="py-3 px-3 font-medium text-slate-400 whitespace-nowrap">
                RECRUITER NAME
              </th>
              <th className="py-3 px-3 font-medium text-slate-400 whitespace-nowrap">
                WEBSITE
              </th>
              <th className="py-3 px-3 text-center font-medium text-slate-400 whitespace-nowrap">
                DELETE BUTTON
              </th>
              <th className="py-3 px-3 text-center font-medium text-slate-400 whitespace-nowrap">
                ADD TO LIST BUTTON
              </th>
              <th className="py-3 px-3 text-center whitespace-nowrap sticky right-0 bg-[#FAFBFD] border-l border-slate-200/70 text-slate-400 font-medium z-20">
                VIEW BUTTON
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 font-normal text-slate-600 bg-white">
            {currentRecords.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="py-10 text-center text-slate-400 font-normal"
                >
                  No pending companies waiting for approval.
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

                  {/* RECRUITER NAME */}
                  <td className="py-2.5 px-3 font-normal text-slate-500 whitespace-nowrap">
                    {row.recruiterName}
                  </td>

                  {/* WEBSITE */}
                  <td className="py-2.5 px-3 whitespace-nowrap font-normal">
                    {(() => {
                      const safeWebsiteUrl = safeExternalUrl(row.website);
                      return safeWebsiteUrl ? (
                        <a
                          href={safeWebsiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:text-blue-700 hover:underline inline-flex items-center gap-1 font-normal"
                        >
                          {row.website}
                          <ExternalLink size={11} className="opacity-70" />
                        </a>
                      ) : (
                        <span className="text-slate-500">
                          {row.website || "—"}
                        </span>
                      );
                    })()}
                  </td>

                  {/* DELETE BUTTON */}
                  <td className="py-2.5 px-3 text-center whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onDeleteCompany?.(row)}
                      title="Remove company from list (existing recruiters and jobs remain intact)"
                      className="px-3 py-1 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 text-[10px] font-normal border border-rose-200/60 transition cursor-pointer active:scale-95"
                    >
                      Delete
                    </button>
                  </td>

                  {/* ADD TO LIST BUTTON */}
                  <td className="py-2.5 px-3 text-center whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onAddToList?.(row)}
                      className="px-3.5 py-1 rounded-full bg-[#00875A] hover:bg-[#00724c] text-white text-[10px] font-normal shadow-2xs transition cursor-pointer active:scale-95"
                    >
                      Add to List
                    </button>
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
