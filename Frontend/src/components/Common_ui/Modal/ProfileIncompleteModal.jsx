import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, X } from "lucide-react";

/**
 * Reusable popup shown when an authenticated student with an incomplete profile
 * attempts to initiate a purchase.
 */
export default function ProfileIncompleteModal({
  isOpen,
  onClose,
  onCompleteProfile,
}) {
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCompleteProfile = () => {
    onClose?.();
    if (typeof onCompleteProfile === "function") {
      onCompleteProfile();
      return;
    }
    void navigate("/personal-info");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-incomplete-modal-title"
      className="fixed inset-0 flex items-center justify-center p-4 animate-in fade-in duration-200"
      style={{ zIndex: 2147483647 }}
    >
      <button
        type="button"
        aria-label="Close modal"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm cursor-default border-0"
      />
      <div className="relative z-10 w-full max-w-[430px] rounded-3xl border border-slate-200 bg-white p-6 sm:p-7 shadow-2xl animate-in zoom-in-95 duration-200">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4 stroke-[2.5]" />
        </button>

        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 border border-amber-200 text-amber-600">
          <AlertCircle className="h-7 w-7" />
        </div>

        <h3
          id="profile-incomplete-modal-title"
          className="text-center text-lg sm:text-xl font-bold text-slate-900 tracking-tight"
        >
          Profile Incomplete
        </h3>

        <p className="mt-2.5 text-center text-sm leading-relaxed text-slate-600">
          Please complete your profile before proceeding with the purchase.
        </p>

        <div className="mt-6 flex flex-col-reverse sm:flex-row gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-11 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleCompleteProfile}
            className="flex-1 h-11 rounded-xl bg-[#0052CC] hover:bg-[#0041a8] text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
          >
            <span>Complete Profile</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
