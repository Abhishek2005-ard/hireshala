// Shared presentation metadata for candidate application statuses.
// Status values mirror the backend enum in `application.model.js`.

const STATUS_META = {
  APPLIED: {
    label: "Applied",
    className: "bg-[#EFF6FF] text-[#1D4ED8] ring-1 ring-inset ring-[#BFDBFE]",
    dotClassName: "bg-[#3B82F6]",
  },
  UNDER_REVIEW: {
    label: "Under Review",
    className: "bg-[#FFFBEB] text-[#B45309] ring-1 ring-inset ring-[#FDE68A]",
    dotClassName: "bg-[#F59E0B]",
  },
  ONHOLD: {
    label: "On Hold",
    className: "bg-[#FFFBEB] text-[#B45309] ring-1 ring-inset ring-[#FDE68A]",
    dotClassName: "bg-[#F59E0B]",
  },
  SHORTLISTED: {
    label: "Shortlisted",
    className: "bg-[#EEF2FF] text-[#4338CA] ring-1 ring-inset ring-[#C7D2FE]",
    dotClassName: "bg-[#6366F1]",
  },
  INTERVIEW_SCHEDULED: {
    label: "Interview Scheduled",
    className: "bg-[#F5F3FF] text-[#6D28D9] ring-1 ring-inset ring-[#DDD6FE]",
    dotClassName: "bg-[#8B5CF6]",
  },
  SELECTED: {
    label: "Selected",
    className: "bg-[#ECFDF5] text-[#047857] ring-1 ring-inset ring-[#A7F3D0]",
    dotClassName: "bg-[#10B981]",
  },
  ACCEPTED: {
    label: "Selected",
    className: "bg-[#ECFDF5] text-[#047857] ring-1 ring-inset ring-[#A7F3D0]",
    dotClassName: "bg-[#10B981]",
  },
  OFFER_ACCEPTED: {
    label: "Offer Accepted",
    className: "bg-[#ECFDF5] text-[#047857] ring-1 ring-inset ring-[#A7F3D0]",
    dotClassName: "bg-[#10B981]",
  },
  JOINING_PENDING: {
    label: "Joining Pending",
    className: "bg-[#ECFDF5] text-[#047857] ring-1 ring-inset ring-[#A7F3D0]",
    dotClassName: "bg-[#10B981]",
  },
  JOINED: {
    label: "Joined",
    className: "bg-[#ECFDF5] text-[#047857] ring-1 ring-inset ring-[#A7F3D0]",
    dotClassName: "bg-[#10B981]",
  },
  REJECTED: {
    label: "Rejected",
    className: "bg-[#FEF2F2] text-[#B91C1C] ring-1 ring-inset ring-[#FECACA]",
    dotClassName: "bg-[#EF4444]",
  },
  NOT_JOINED: {
    label: "Not Joined",
    className: "bg-[#FEF2F2] text-[#B91C1C] ring-1 ring-inset ring-[#FECACA]",
    dotClassName: "bg-[#EF4444]",
  },
  WITHDRAWN: {
    label: "Withdrawn",
    className: "bg-[#F1F5F9] text-[#475569] ring-1 ring-inset ring-[#CBD5E1]",
    dotClassName: "bg-[#94A3B8]",
  },
  OFFER_DECLINED: {
    label: "Offer Declined",
    className: "bg-[#F1F5F9] text-[#475569] ring-1 ring-inset ring-[#CBD5E1]",
    dotClassName: "bg-[#94A3B8]",
  },
};

const FALLBACK_META = STATUS_META.APPLIED;

/**
 * Normalize a raw backend status into a presentable label + badge styles.
 * Works with "INTERVIEW_SCHEDULED", "interview scheduled" and undefined values.
 */
export const getApplicationStatus = (status) => {
  const normalized = String(status ?? "")
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");

  if (!normalized) return { key: "APPLIED", ...FALLBACK_META };

  const meta = STATUS_META[normalized];
  if (meta) return { key: normalized, ...meta };

  // Unknown status: show a readable label instead of the raw enum value.
  const label = String(status)
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase());

  return {
    key: normalized,
    label,
    className: FALLBACK_META.className,
    dotClassName: FALLBACK_META.dotClassName,
  };
};

export default getApplicationStatus;
