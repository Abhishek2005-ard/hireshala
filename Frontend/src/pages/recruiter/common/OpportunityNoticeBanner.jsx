import { ArrowRight } from "lucide-react";
import BannerCloseButton from "./BannerCloseButton";
import { getOpportunityNoticeKey, useDismissedBanners } from "./dismissedBanners";

/**
 * Shared alert banner displaying admin moderation notices (deleted or rejected posts)
 * along with the admin-provided reason for each opportunity.
 */
const OpportunityNoticeBanner = ({
  items = [],
  testId,
  singularHeading,
  pluralHeading,
  badgeLabel,
  description,
  icon: Icon,
  reasonField = "deletionReason",
  fallbackReason = "Updated by administrator.",
  onViewItem,
}) => {
  const { dismissedKeys, dismiss } = useDismissedBanners();

  if (!Array.isArray(items) || items.length === 0) return null;

  const keyOptions = { testId, reasonField, fallbackReason };
  const visibleItems = items.filter(
    (item) => !dismissedKeys.has(getOpportunityNoticeKey(item, keyOptions))
  );

  if (visibleItems.length === 0) return null;

  const handleClose = () => {
    dismiss(visibleItems.map((item) => getOpportunityNoticeKey(item, keyOptions)));
  };

  return (
    <section
      data-testid={testId}
      className="w-full rounded-lg border border-rose-400 bg-gradient-to-r from-rose-50/90 via-rose-50/45 to-white px-4 py-4 sm:px-5 shadow-xs space-y-3"
    >
      <div className="flex items-start gap-3.5">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-rose-100/80 text-rose-600 ring-1 ring-inset ring-rose-300">
          {Icon && <Icon className="size-4" strokeWidth={2} />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-900 leading-5">
              {visibleItems.length === 1
                ? singularHeading
                : pluralHeading(visibleItems.length)}
            </h2>
            <span className="inline-flex items-center rounded-full border border-rose-300 bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-rose-700">
              {badgeLabel}
            </span>
          </div>
          <p className="text-xs text-slate-600 mt-0.5">
            {description}
          </p>
        </div>
        <BannerCloseButton
          onClick={handleClose}
          className="text-slate-400 hover:bg-rose-100/60 hover:text-slate-700"
        />
      </div>

      <ul className="space-y-2 pl-0 sm:pl-[50px]">
        {visibleItems.map((item) => {
          const itemId = item.id || item._id;
          const title = item.jobTitle || item.title || "Untitled Opportunity";
          const typeLabel =
            item.isInternship || item.type === "Internship" ? "Internship" : "Job";
          const reason =
            item[reasonField] ||
            item.rawJob?.[reasonField] ||
            item.rawItem?.[reasonField] ||
            fallbackReason;

          return (
            <li
              key={itemId || title}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-lg border border-rose-300 bg-white/95 px-4 py-2.5 shadow-2xs"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="size-1.5 rounded-full bg-rose-500 shrink-0" />
                  <span className="text-[13px] font-semibold text-slate-900 truncate">
                    {title}
                  </span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                    {typeLabel}
                  </span>
                </div>
                <p className="mt-1 pl-3.5 text-xs text-slate-600">
                  <span className="font-medium text-slate-400">Reason:</span> {reason}
                </p>
              </div>
              {onViewItem && (
                <button
                  type="button"
                  onClick={() => onViewItem(item)}
                  className="group inline-flex items-center gap-1.5 self-start sm:self-center shrink-0 rounded-md border border-rose-300 bg-rose-50/70 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100/80 transition-colors cursor-pointer"
                >
                  <span>View Post</span>
                  <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default OpportunityNoticeBanner;
