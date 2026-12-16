import { useState } from "react";
import NotificationIcon from "./NotificationIcon.jsx";

const MODERATION_BADGE_MAP = {
  approved: {
    label: "Approved",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  },
  rejected: {
    label: "Rejected",
    cls: "bg-rose-50 text-rose-700 border-rose-200/80",
  },
  recheck: {
    label: "Recheck",
    cls: "bg-[#FEF3C7] text-[#92400E] border-amber-200",
    commentCls: "bg-amber-50/90 border-amber-200/80 text-amber-900",
    reasonLabel: "Improvement needed:",
  },
  deleted: {
    label: "Deleted",
    cls: "bg-rose-50 text-rose-700 border-rose-200/80",
    reasonLabel: "Deletion reason:",
  },
};

const NotificationCard = ({ notification, item, onClick }) => {
  const data = notification || item;
  const [isExpanded, setIsExpanded] = useState(false);

  if (!data) return null;

  const isUnread = Boolean(data.unread);
  const moderationBadge = Object.hasOwn(MODERATION_BADGE_MAP, data.type)
    ? MODERATION_BADGE_MAP[data.type]
    : null;

  const handleClick = () => {
    setIsExpanded((prev) => !prev);
    if (onClick) onClick(data);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`
        w-full
        text-left
        rounded-[16px]
        border
        transition-all
        duration-200
        p-4
        flex
        items-start
        justify-between
        gap-3
        cursor-pointer
        select-none
        ${
          isUnread
            ? "bg-white border-[#D6E4FF] shadow-xs hover:shadow-md"
            : "bg-[#F8FAFC] border-[#EEF1F4] opacity-85 hover:opacity-100 hover:bg-white"
        }
      `}
    >
      {/* Icon */}
      <NotificationIcon type={data.type} />

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {moderationBadge && (
            <span
              className={`shrink-0 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${moderationBadge.cls}`}
            >
              {moderationBadge.label}
            </span>
          )}
          <h3
            className={`
              font-hanken
              text-[15px]
              leading-[20px]
              tracking-[0px]
              break-words
              transition-all
              ${
                isUnread
                  ? "font-bold text-[#0F172A]"
                  : "font-normal text-[#64748B]"
              }
            `}
          >
            {data.title}
          </h3>
        </div>

        <p
          className={`
            text-[13px]
            leading-[18px]
            mt-1
            transition-all
            duration-200
            ${
              isUnread
                ? "font-medium text-[#334155]"
                : "font-normal text-[#94A3B8]"
            }
            ${isExpanded ? "break-words" : "line-clamp-3"}
          `}
        >
          {data.description}
        </p>

        {data.comment && (
          <p
            className={`mt-1.5 rounded-lg border px-2.5 py-1 text-[12px] leading-[16px] break-words ${
              moderationBadge?.commentCls ||
              "bg-rose-50/90 border-rose-200/70 text-rose-800"
            }`}
          >
            <span className="font-semibold">
              {moderationBadge?.reasonLabel || "Rejection reason:"}
            </span>{" "}
            {data.comment}
          </p>
        )}
      </div>

      {/* Time + Unread Indicator */}
      <div className="flex flex-col items-end shrink-0 ml-2">
        <span
          className={`
            text-[12px]
            transition-colors
            ${
              isUnread
                ? "font-semibold text-[#0A4CB5]"
                : "font-normal text-[#94A3B8]"
            }
          `}
        >
          {data.time}
        </span>

        {isUnread && (
          <span className="w-2.5 h-2.5 rounded-full bg-[#0A4CB5] mt-2.5 shrink-0 shadow-xs" />
        )}
      </div>
    </button>
  );
};

export default NotificationCard;