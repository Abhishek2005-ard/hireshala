// Shield warning icon used for the verification status banner.
import { ShieldAlert } from "lucide-react";
import BannerCloseButton from "../common/BannerCloseButton";
import { useDismissedBanners } from "../common/dismissedBanners";

const VERIFICATION_PENDING_DISMISS_KEY = "verification-pending";

// Reusable verification status banner for recruiter pages.
const VerificationPending = ({ underReviewCount = 0 }) => {
  const { dismissedKeys, dismiss } = useDismissedBanners();

  if (underReviewCount <= 0 || dismissedKeys.has(VERIFICATION_PENDING_DISMISS_KEY)) {
    return null;
  }

  return (
    <section
      className="flex min-h-[5.5rem] w-full items-start sm:items-center gap-3.5 rounded-xl border border-amber-200/80 bg-amber-50/50 px-4 py-3.5 sm:gap-4 sm:px-6 shadow-2xs"
    >
      {/* Verification icon container */}
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-amber-200 bg-white shadow-2xs">
        <ShieldAlert className="size-5 text-amber-500" strokeWidth={1.8} />
      </div>

      {/* Verification message content */}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h2 className="text-sm font-semibold leading-5 text-amber-900 sm:text-base">
        Your Jobs Are Under Review
        </h2>
        <p className="text-xs font-normal leading-relaxed text-amber-800/80 sm:text-sm">
        New jobs and internships are reviewed by the Hireshala team before becoming visible to candidates.
{underReviewCount} {underReviewCount === 1 ? "opportunity" : "opportunities"} awaiting review
        </p>
      </div>

      <BannerCloseButton
        onClick={() => dismiss(VERIFICATION_PENDING_DISMISS_KEY)}
        className="text-amber-700/60 hover:bg-amber-100/70 hover:text-amber-900"
      />
    </section>
  );
};

export default VerificationPending;