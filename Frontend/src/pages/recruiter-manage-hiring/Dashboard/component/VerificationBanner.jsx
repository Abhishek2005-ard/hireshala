import { memo } from "react";
import { ShieldCheck } from "lucide-react";
import BannerCloseButton from "../../../recruiter/common/BannerCloseButton";
import { useDismissedBanners } from "../../../recruiter/common/dismissedBanners";

const MANAGED_VERIFICATION_DISMISS_KEY = "verification-banner:under_review";

const VerificationBanner = () => {
  const { dismissedKeys, dismiss } = useDismissedBanners();

  if (dismissedKeys.has(MANAGED_VERIFICATION_DISMISS_KEY)) {
    return null;
  }

  return (
    <div className="bg-amber-50/50 border border-amber-200/70 rounded-xl p-4 flex items-start justify-between gap-4 shadow-2xs">
      {/* Left: Icon + Text Content */}
      <div className="flex items-center gap-3.5 flex-1 min-w-0">
        <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 border border-amber-200/80">
          <ShieldCheck size={20} strokeWidth={2} />
        </div>

        <div className="flex flex-col min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <h3 className="text-amber-900 font-semibold text-sm sm:text-base tracking-tight">
              Profile Verification Under Review
            </h3>
          </div>

          <p className="text-amber-700/90 text-xs sm:text-[13px] mt-0.5">
            Your recruiter profile is currently being reviewed by the Hireshala team. This usually takes up to 24 hours. Full recruiter features will unlock automatically after approval. Please make sure your profile is 100% filled in correctly. Approval will not be granted otherwise.
          </p>
        </div>
      </div>

      <BannerCloseButton
        onClick={() => dismiss(MANAGED_VERIFICATION_DISMISS_KEY)}
        className="text-amber-700/60 hover:bg-amber-100/70 hover:text-amber-900"
      />
    </div>
  );
};

export default memo(VerificationBanner);
