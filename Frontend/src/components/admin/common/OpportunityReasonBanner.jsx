import { AlertCircle, Clock, Trash2 } from 'lucide-react';

const ROSE_THEME = {
  boxClass: 'border-rose-200 bg-rose-50/90 text-rose-900',
  iconClass: 'text-rose-600',
  headingClass: 'text-rose-800',
  textClass: 'text-rose-700',
};

const AMBER_THEME = {
  boxClass: 'border-amber-200 bg-amber-50/90 text-amber-900',
  iconClass: 'text-amber-600',
  headingClass: 'text-amber-900',
  textClass: 'text-amber-800',
};

const buildReason = (testId, heading, fallback, Icon, theme) => ({
  testId,
  heading,
  fallback,
  Icon,
  ...theme,
});

const REASON_CONFIG = {
  deleted: buildReason('admin-deletion-reason-banner', 'Deletion reason', 'No deletion reason provided.', Trash2, ROSE_THEME),
  rejected: buildReason('admin-rejection-reason-banner', 'Rejection comment', 'No rejection reason provided.', AlertCircle, ROSE_THEME),
  recheck: buildReason('admin-recheck-reason-banner', 'Recheck / Improvement comment', 'No improvement comment provided.', AlertCircle, AMBER_THEME),
  expired: buildReason('admin-expired-deadline-note', 'Already expired', 'This post is already expired.', Clock, AMBER_THEME),
};

/**
 * Displays admin moderation comments (rejectionReason / recheckReason / deletionReason)
 * and expired status guidance inside Admin ViewJobModal / ViewInternshipModal.
 */
export default function OpportunityReasonBanner({
  status,
  rejectionReason = '',
  recheckReason = '',
  deletionReason = '',
  expiredDeadlineNote = '',
}) {
  const normalized = String(status || '').trim().toLowerCase();
  const config = REASON_CONFIG[normalized];
  if (!config) return null;

  const messageByStatus = {
    deleted: deletionReason,
    rejected: rejectionReason,
    recheck: recheckReason || rejectionReason,
    expired: expiredDeadlineNote,
  };
  const { Icon } = config;

  return (
    <div
      data-testid={config.testId}
      className={`rounded-xl border px-4 py-3 text-xs flex items-start gap-2.5 ${config.boxClass}`}
    >
      <Icon size={15} className={`shrink-0 mt-0.5 ${config.iconClass}`} />
      <div className="min-w-0">
        <p className={`font-semibold ${config.headingClass}`}>{config.heading}</p>
        <p className={`mt-0.5 break-words ${config.textClass}`}>
          {messageByStatus[normalized] || config.fallback}
        </p>
      </div>
    </div>
  );
}
