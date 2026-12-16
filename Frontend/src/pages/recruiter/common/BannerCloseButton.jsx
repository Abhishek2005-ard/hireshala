import { X } from "lucide-react";

/**
 * Shared accessible close button for dismissible recruiter portal banners.
 */
const BannerCloseButton = ({
  onClick,
  ariaLabel = "Close banner",
  title = "Hide banner",
  className = "text-slate-400 hover:bg-black/5 hover:text-slate-700",
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={ariaLabel}
    title={title}
    className={`shrink-0 self-start rounded-lg p-1.5 transition-colors cursor-pointer ${className}`}
  >
    <X size={16} />
  </button>
);

export default BannerCloseButton;
