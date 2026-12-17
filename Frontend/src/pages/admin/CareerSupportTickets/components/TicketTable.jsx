import { memo } from "react";
import CommonPagination from "../../../../components/admin/common/CommonPagination";
import ExportButton from "../../../../components/admin/common/ExportButton";

const TicketTable = ({
  tickets = [],
  totalItems = 0,
  currentPage = 1,
  rowsPerPage = 10,
  onPageChange,
  onRowsPerPageChange,
  onSelectTicket,
  onExport,
  emptyMessage = "No career support tickets found matching your filters.",
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / rowsPerPage));

  return (
    <div className="font-['Inter',sans-serif]">
      {/* Table Header Bar with Export */}
      <div className="flex items-center justify-between pb-3 pt-1 border-b border-[#F1F5F9] mb-3">
        <h3 className="text-sm font-semibold text-[#0F172A]">
          Tickets List ({totalItems})
        </h3>
        {onExport && (
          <ExportButton
            onClick={onExport}
            label="Export Tickets"
          />
        )}
      </div>

      {/* Table Scrollable Container */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[1700px]">
          <thead>
            <tr className="border-b border-[#F1F5F9] text-[11px] font-semibold text-[#64748B] uppercase tracking-wider select-none">
              <th className="py-3 px-3.5 w-14">S.NO.</th>
              <th className="py-3 px-3.5">TICKET ID</th>
              <th className="py-3 px-3.5">STUDENT NAME</th>
              <th className="py-3 px-3.5">STUDENT ID</th>
              <th className="py-3 px-3.5">MOBILE NO.</th>
              <th className="py-3 px-3.5">EMAIL ID</th>
              <th className="py-3 px-3.5">AVAILABILITY</th>
              <th className="py-3 px-3.5">SUBJECT</th>
              <th className="py-3 px-3.5">LOOKING FOR</th>
              <th className="py-3 px-3.5">PASSING YEAR</th>
              <th className="py-3 px-3.5">CURRENT STATE</th>
              <th className="py-3 px-3.5">CURRENT CITY</th>
              <th className="py-3 px-3.5">BIRTHPLACE STATE</th>
              <th className="py-3 px-3.5">COLLEGE STATE</th>
              <th className="py-3 px-3.5">DEGREE</th>
              <th className="py-3 px-3.5">LOOKING FOR ROLE / PROFILE</th>
              <th className="py-3 px-3.5">STATUS</th>
              <th className="py-3 px-3.5">ACTION</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F8FAFC]">
            {tickets.length === 0 ? (
              <tr>
                <td colSpan={18} className="py-12 text-center text-xs text-[#94A3B8]">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              tickets.map((item, index) => {
                const sNoDisplay =
                  String((currentPage - 1) * rowsPerPage + index + 1).padStart(2, "0");

                const isClosed = item.status === "Closed";

                return (
                  <tr
                    key={item.id || item.uniqueId || index}
                    onClick={() => onSelectTicket(item)}
                    className="hover:bg-slate-50/60 transition-colors cursor-pointer"
                  >
                    {/* S.NO */}
                    <td className="py-3.5 px-3.5 text-xs text-[#64748B] font-normal">
                      {sNoDisplay}
                    </td>

                    {/* Ticket ID */}
                    <td className="py-3.5 px-3.5 text-xs font-semibold text-[#2563EB] whitespace-nowrap">
                      {item.ticketId || "—"}
                    </td>

                    {/* Student Name */}
                    <td className="py-3.5 px-3.5 text-xs font-bold text-[#0F172A] whitespace-nowrap">
                      {item.studentName}
                    </td>

                    {/* Student ID */}
                    <td className="py-3.5 px-3.5 text-xs text-[#64748B] font-normal whitespace-nowrap">
                      {item.studentId || "—"}
                    </td>

                    {/* Mobile No */}
                    <td className="py-3.5 px-3.5 text-xs text-[#64748B] font-normal whitespace-nowrap">
                      {item.mobile}
                    </td>

                    {/* Email ID */}
                    <td className="py-3.5 px-3.5 text-xs text-[#64748B] font-normal">
                      <span className="truncate block max-w-[170px]" title={item.email}>
                        {item.email}
                      </span>
                    </td>

                    {/* Availability */}
                    <td className="py-3.5 px-3.5 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]/60">
                        {item.availability}
                      </span>
                    </td>

                    {/* Subject */}
                    <td className="py-3.5 px-3.5 text-xs text-[#334155] font-normal">
                      <span className="truncate block max-w-[200px]" title={item.subject}>
                        {item.subject}
                      </span>
                    </td>

                    {/* Looking For */}
                    <td className="py-3.5 px-3.5 text-xs text-[#334155] font-normal whitespace-nowrap">
                      {item.lookingFor}
                    </td>

                    {/* Passing Year */}
                    <td className="py-3.5 px-3.5 text-xs text-[#64748B] font-normal whitespace-nowrap">
                      {item.passingYear}
                    </td>

                    {/* Current State */}
                    <td className="py-3.5 px-3.5 text-xs text-[#334155] font-normal whitespace-nowrap">
                      {item.currentState}
                    </td>

                    {/* Current City */}
                    <td className="py-3.5 px-3.5 text-xs text-[#334155] font-normal whitespace-nowrap">
                      {item.currentCity}
                    </td>

                    {/* Birthplace State */}
                    <td className="py-3.5 px-3.5 text-xs text-[#334155] font-normal whitespace-nowrap">
                      {item.birthplaceState || "—"}
                    </td>

                    {/* College State */}
                    <td className="py-3.5 px-3.5 text-xs text-[#334155] font-normal whitespace-nowrap">
                      {item.collegeState || "—"}
                    </td>

                    {/* Degree */}
                    <td className="py-3.5 px-3.5 text-xs text-[#334155] font-normal whitespace-nowrap">
                      {item.degree}
                    </td>

                    {/* Looking For Role / Profile */}
                    <td className="py-3.5 px-3.5 text-xs text-[#334155] font-normal whitespace-nowrap">
                      {item.lookingForRole || "—"}
                    </td>

                    {/* Status Badge */}
                    <td className="py-3.5 px-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                          isClosed
                            ? "bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]"
                            : "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>

                    {/* Action */}
                    <td className="py-3.5 px-3.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectTicket(item);
                        }}
                        className="px-3.5 py-1 rounded-md border border-[#BFDBFE] text-[#2563EB] hover:bg-blue-50 text-xs font-semibold transition cursor-pointer"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Common Pagination */}
      <CommonPagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalItems}
        rowsPerPage={rowsPerPage}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
        pageSizeOptions={[5, 10, 25, 50, 100]}
      />
    </div>
  );
};

export default memo(TicketTable);
