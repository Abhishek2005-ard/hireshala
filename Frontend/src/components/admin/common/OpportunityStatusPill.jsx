/**
 * Shared status pill rendered inside Admin ViewJobModal and ViewInternshipModal.
 */
export default function OpportunityStatusPill({ status }) {
  const s = String(status || '').trim().toLowerCase();

  if (s === 'live' || s === 'approved') {
    return (
      <span className="px-3 py-0.5 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#166534]">
        Live
      </span>
    );
  }
  if (s === 'rejected' || s === 'delete' || s === 'deleted') {
    return (
      <span className="px-3 py-0.5 rounded-full text-xs font-semibold bg-[#FEE2E2] text-[#991B1B]">
        {s === 'deleted' ? 'Deleted' : 'Rejected'}
      </span>
    );
  }
  if (s === 'on hold' || s === 'expired') {
    return (
      <span className="px-3 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
        {s === 'expired' ? 'Expired' : 'On Hold'}
      </span>
    );
  }
  return (
    <span className="px-3 py-0.5 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#92400E]">
      {status || 'Under Review'}
    </span>
  );
}

/**
 * Shared Paid/Free Post Type badge used in Admin Jobs and Internships tables.
 */
export function OpportunityPostTypeBadge({ postType }) {
  if (postType === 'Paid') {
    return (
      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-normal bg-purple-50 text-purple-700 border border-purple-200/60">
        Paid
      </span>
    );
  }
  return (
    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-normal bg-blue-50 text-blue-700 border border-blue-200/60">
      Free
    </span>
  );
}
