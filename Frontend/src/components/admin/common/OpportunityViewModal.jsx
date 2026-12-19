import { X } from 'lucide-react';
import { OpportunityDetailSections } from '../../Common_ui/RichTextContent';
import OpportunityModalFooter from './OpportunityModalFooter';
import OpportunityReasonBanner from './OpportunityReasonBanner';
import OpportunityStatusPill from './OpportunityStatusPill';

function renderPostTypeBadge(postType) {
  if (postType?.toLowerCase() === 'paid') {
    return (
      <span className="px-3 py-0.5 rounded-full text-xs font-semibold bg-[#F3E8FF] text-[#7E22CE]">
        Paid
      </span>
    );
  }
  return (
    <span className="px-3 py-0.5 rounded-full text-xs font-semibold bg-[#DBEAFE] text-[#1D4ED8]">
      {postType || 'Free'}
    </span>
  );
}

/**
 * Shared modal layout for Admin ViewJobModal and ViewInternshipModal.
 */
export default function OpportunityViewModal({
  title,
  uniqueId,
  company,
  postedDate,
  status,
  postType,
  reasonProps,
  detailCards,
  detailSections,
  recruiterContact,
  isLive,
  activity,
  activityFallback = 0,
  onOpenApplications,
  footerProps,
  onClose,
}) {
  const overviewMetrics = [
    { label: 'Total applications', value: activity?.totalApplications ?? 0 },
    { label: 'Selected', value: activity?.selected ?? activityFallback },
    { label: 'Rejected', value: activity?.rejected ?? activityFallback },
    { label: 'Pending interview', value: activity?.pendingInterview ?? activityFallback },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs font-['Inter',sans-serif] animate-in fade-in duration-150">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-150">
        {/* Modal Top Header */}
        <div className="shrink-0 p-4 sm:p-5 border-b border-slate-100 flex items-start justify-between gap-3 bg-white z-10 min-w-0">
          <div className="min-w-0 flex-1">
            <h3 className="text-xl font-bold text-slate-900 tracking-tight wrap-anywhere">
              {title}
            </h3>
            <p className="text-xs text-slate-400 font-normal mt-0.5 wrap-anywhere">
              {uniqueId} · {company} · Posted {postedDate}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            title="Close"
          >
            <X size={18} strokeWidth={2.5} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden p-4 sm:p-6 space-y-4 text-xs text-slate-600">
          {/* Top Banner: Current status & Post type */}
          <div className="bg-[#EFF6FF] border border-[#BFDBFE]/70 rounded-xl px-4 py-3 flex flex-wrap items-center gap-6 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <span className="text-slate-600 font-normal">Current status:</span>
              <OpportunityStatusPill status={status} />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-600 font-normal">Post type:</span>
              {renderPostTypeBadge(postType)}
            </div>
          </div>

          <OpportunityReasonBanner status={status} {...reasonProps} />

          {/* Key Details Cards (3 columns) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 min-w-0">
            {detailCards.map(({ label, value }) => (
              <div
                key={label}
                className="bg-white border border-slate-200/90 rounded-xl p-3.5 shadow-2xs min-w-0"
              >
                <span className="text-[10px] font-medium text-slate-400 block mb-1">
                  {label}
                </span>
                <span className="text-sm font-bold text-slate-800 block wrap-anywhere">
                  {value}
                </span>
              </div>
            ))}
          </div>

          <OpportunityDetailSections details={detailSections} />

          {/* Section: Recruiter contact */}
          <div className="space-y-2 min-w-0">
            <h4 className="text-sm font-bold text-slate-900 tracking-tight">
              Recruiter contact
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 min-w-0">
              <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-3 min-w-0">
                <span className="text-[10px] font-medium text-slate-400 block mb-0.5">
                  Recruiter ID
                </span>
                <span className="text-xs font-bold text-slate-800 block font-mono wrap-anywhere">
                  {recruiterContact.id}
                </span>
              </div>
              <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-3 min-w-0">
                <span className="text-[10px] font-medium text-slate-400 block mb-0.5">
                  Mobile No.
                </span>
                <span className="text-xs font-bold text-slate-800 block wrap-anywhere">
                  {recruiterContact.mobile}
                </span>
              </div>
              <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-3 min-w-0">
                <span className="text-[10px] font-medium text-slate-400 block mb-0.5">
                  Email ID
                </span>
                <span className="text-xs font-bold text-slate-800 block wrap-anywhere">
                  {recruiterContact.email}
                </span>
              </div>
            </div>
          </div>

          {/* Section: Application overview */}
          {isLive && (
            <div className="space-y-3 pt-3 border-t border-slate-100">
              <h4 className="text-sm font-bold text-slate-900 tracking-tight">
                Application overview
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {overviewMetrics.map(({ label, value }) => (
                  <div
                    key={label}
                    className="bg-white border border-slate-200/90 rounded-xl p-3.5 sm:p-4 shadow-2xs"
                  >
                    <span className="text-xs text-slate-500 font-medium block mb-1">
                      {label}
                    </span>
                    <div className="text-xl sm:text-2xl font-medium text-slate-900">
                      {value}
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={onOpenApplications}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"
              >
                <span>View all applications</span>
                <span>→</span>
              </button>
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <OpportunityModalFooter {...footerProps} onClose={onClose} />
      </div>
    </div>
  );
}
