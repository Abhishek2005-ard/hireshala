const STATUS_PILL_CONFIG = {
  live: { label: 'Live', badgeClass: 'bg-[#DCFCE7] text-[#166534]' },
  approved: { label: 'Live', badgeClass: 'bg-[#DCFCE7] text-[#166534]' },
  rejected: { label: 'Rejected', badgeClass: 'bg-[#FEE2E2] text-[#991B1B]' },
  delete: { label: 'Rejected', badgeClass: 'bg-[#FEE2E2] text-[#991B1B]' },
  deleted: { label: 'Deleted', badgeClass: 'bg-[#FEE2E2] text-[#991B1B]' },
  recheck: { label: 'Recheck', badgeClass: 'bg-purple-50 text-purple-700 border border-purple-200/60' },
  'on hold': { label: 'On Hold', badgeClass: 'bg-slate-100 text-slate-700' },
  expired: { label: 'Expired', badgeClass: 'bg-slate-100 text-slate-700' },
};

/**
 * Shared status pill rendered inside Admin ViewJobModal and ViewInternshipModal.
 */
export default function OpportunityStatusPill({ status }) {
  const s = String(status || '').trim().toLowerCase();
  const config = Object.hasOwn(STATUS_PILL_CONFIG, s) ? STATUS_PILL_CONFIG[s] : null;
  const label = config?.label || status || 'Under Review';
  const badgeClass = config?.badgeClass || 'bg-[#FEF3C7] text-[#92400E]';

  return (
    <span className={`px-3 py-0.5 rounded-full text-xs font-semibold ${badgeClass}`}>
      {label}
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
