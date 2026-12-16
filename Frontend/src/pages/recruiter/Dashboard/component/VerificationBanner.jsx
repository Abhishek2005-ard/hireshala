import { useEffect, useState, memo } from "react";
import { ShieldCheck, ShieldAlert, Clock, BadgeCheck } from "lucide-react";
import { recruiterProfile } from "../../../../services/recuriter/recruiter-profile";
import BannerCloseButton from "../../common/BannerCloseButton";
import { useDismissedBanners } from "../../common/dismissedBanners";

/**
 * Visual config for each verification state. Any value the backend does not
 * recognise (including legacy data) is shown as "under review", which is the
 * state that blocks publishing until an admin approves the recruiter.
 */
const VERIFICATION_VIEWS = {
  approved: {
    title: "Profile Verified",
    message:
      "Your recruiter profile has been verified by the Hireshala team. All recruiter features are unlocked.",
    Icon: ShieldCheck,
    badge: "Verified",
    container: "bg-emerald-50/60 border-emerald-200/80",
    iconBox: "bg-emerald-100 text-emerald-700 border-emerald-200/80",
    titleClass: "text-emerald-900",
    text: "text-emerald-700/90",
    badgeClass: "bg-emerald-600 text-white",
  },
  under_review: {
    title: "Profile Verification Under Review",
    message:
      "Your recruiter profile is currently being reviewed by the Hireshala team. This usually takes up to 24 hours. Full recruiter features will unlock automatically after approval. Please make sure your profile is 100% filled in correctly. Approval will not be granted otherwise.",
    Icon: Clock,
    badge: null,
    container: "bg-amber-50/50 border-amber-200/70",
    iconBox: "bg-amber-100 text-amber-700 border-amber-200/80",
    titleClass: "text-amber-900",
    text: "text-amber-700/90",
    badgeClass: "",
  },
  on_hold: {
    title: "Profile Verification On Hold",
    message:
      "Your recruiter profile verification is on hold. The Hireshala team will contact you if more information is needed.",
    Icon: Clock,
    badge: "On hold",
    container: "bg-slate-50 border-slate-200",
    iconBox: "bg-slate-100 text-slate-600 border-slate-200",
    titleClass: "text-slate-800",
    text: "text-slate-600",
    badgeClass: "bg-slate-600 text-white",
  },
  rejected: {
    title: "Profile Verification Rejected",
    message:
      "Your recruiter profile could not be verified. Please contact the Hireshala team for details.",
    Icon: ShieldAlert,
    badge: "Rejected",
    container: "bg-red-50/60 border-red-200/80",
    iconBox: "bg-red-100 text-red-700 border-red-200/80",
    titleClass: "text-red-900",
    text: "text-red-700/90",
    badgeClass: "bg-red-600 text-white",
  },
};

const resolveVerificationStatusKey = (accountStatus) => {
  const key = String(accountStatus || "").toLowerCase();
  // Own-property lookup so inherited keys such as "constructor" never match.
  return Object.hasOwn(VERIFICATION_VIEWS, key) ? key : "under_review";
};

const VerificationBanner = () => {
  // null until the real status is known, so a wrong state is never flashed.
  const [accountStatus, setAccountStatus] = useState(null);
  const { dismissedKeys, dismiss } = useDismissedBanners();

  useEffect(() => {
    let isActive = true;

    const load = async () => {
      const res = await recruiterProfile();
      if (!isActive || !res?.success) return;
      const profile = res.data?.data?.recruiter || res.data?.data || {};
      setAccountStatus(profile.accountStatus || "under_review");
    };
    void load();

    return () => {
      isActive = false;
    };
  }, []);

  if (accountStatus === null) return null;

  const statusKey = resolveVerificationStatusKey(accountStatus);
  const dismissKey = `verification-banner:${statusKey}`;
  if (dismissedKeys.has(dismissKey)) return null;

  const view = VERIFICATION_VIEWS[statusKey];
  const { Icon } = view;

  return (
    <div
      className={`${view.container} border rounded-xl p-4 flex items-start sm:items-center gap-3.5 shadow-2xs`}
      data-testid="verification-banner"
    >
      <div
        className={`w-10 h-10 rounded-lg ${view.iconBox} flex items-center justify-center shrink-0 border`}
      >
        <Icon size={20} strokeWidth={2} />
      </div>

      <div className="flex flex-col min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className={`${view.titleClass} font-semibold text-sm sm:text-base tracking-tight`}>
            {view.title}
          </h3>
          {view.badge ? (
            <span
              className={`${view.badgeClass} inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold`}
            >
              {accountStatus === "approved" ? <BadgeCheck size={12} /> : null}
              {view.badge}
            </span>
          ) : null}
        </div>
        <p className={`${view.text} text-xs sm:text-[13px] mt-0.5`}>{view.message}</p>
      </div>

      <BannerCloseButton onClick={() => dismiss(dismissKey)} />
    </div>
  );
};

export default memo(VerificationBanner);
