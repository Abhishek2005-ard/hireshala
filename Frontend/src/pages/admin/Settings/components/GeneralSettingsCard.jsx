import {
  Settings as SettingsIcon,
  Building2,
  Tag,
  Mail,
  Phone,
  ExternalLink,
  Sliders,
  ChevronDown,
} from "lucide-react";

const PAGINATION_OPTIONS = [
  "10 items per page",
  "25 items per page",
  "50 items per page",
  "100 items per page",
];

const GeneralSettingsCard = ({ settings, onPaginationChange }) => {
  return (
    <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs p-4 sm:p-6 md:p-7">
      {/* Header */}
      <div className="flex items-start justify-between mb-4 sm:mb-6 gap-2">
        <div className="flex items-start gap-2.5 sm:gap-3.5 flex-1 min-w-0">
          <div
            className="w-[36px] h-[36px] sm:w-[48px] sm:h-[48px] rounded-[8px] bg-[#DCE9FF] flex items-center justify-center shrink-0 mt-0.5"
            style={{ borderRadius: "8px", backgroundColor: "#DCE9FF" }}
          >
            <SettingsIcon
              className="stroke-[2.2] text-[#001D54] w-[20px] h-[20px] sm:w-[25.13px] sm:h-[25px]"
              style={{ color: "#001D54" }}
            />
          </div>
          <div className="flex-1 min-w-0">
            <h2
              className="font-inter font-semibold text-[16px] sm:text-[20px] leading-[22px] sm:leading-[28px] tracking-normal text-[#001D54]"
              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 600, color: "#001D54" }}
            >
              General Settings
            </h2>
            <p
              className="font-inter font-normal text-[12px] sm:text-[16px] leading-[16px] sm:leading-[20px] tracking-normal text-[#64748B] mt-0.5"
              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 400 }}
            >
              Configure platform metadata, support details, email deliverability, and system localization.
            </p>
          </div>
        </div>


      </div>

      {/* Details List */}
      <div className="border-2 border-[#C6C6CD] rounded-xl overflow-hidden divide-y-2 divide-[#C6C6CD]">
        {/* Platform Name */}
        <div className="flex items-center justify-between p-3 sm:p-[24px] min-h-[54px] sm:min-h-[73px] bg-white hover:bg-gray-50/40 transition-colors gap-2">
          <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
            <Building2 className="shrink-0 text-[#45464D] w-4 h-4 sm:w-[20px] sm:h-[18px]" style={{ color: "#45464D" }} />
            <span
              className="font-inter font-medium text-[13px] sm:text-[16px] leading-[18px] sm:leading-[20px] tracking-[0.14px] text-[#45464D]"
              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 500, color: "#45464D" }}
            >
              Platform Name
            </span>
          </div>
          <div
            className="text-right font-inter font-semibold text-[14px] sm:text-[20px] leading-[20px] sm:leading-[28px] tracking-normal text-[#0B1C30] truncate"
            style={{ fontFamily: "'Inter', sans-serif", fontWeight: 600, color: "#0B1C30" }}
          >
            {settings?.platformName || "Hireshala"}
          </div>
        </div>

        {/* Platform Tagline */}
        <div className="flex items-center justify-between p-3 sm:p-[24px] min-h-[54px] sm:min-h-[73px] bg-white hover:bg-gray-50/40 transition-colors gap-2">
          <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
            <Tag className="shrink-0 text-[#45464D] w-4 h-4 sm:w-[20px] sm:h-[18px]" style={{ color: "#45464D" }} />
            <span
              className="font-inter font-medium text-[13px] sm:text-[16px] leading-[18px] sm:leading-[20px] tracking-[0.14px] text-[#45464D]"
              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 500, color: "#45464D" }}
            >
              Platform Tagline
            </span>
          </div>
          <div
            className="text-right font-inter italic font-normal text-[13px] sm:text-[16px] leading-[18px] sm:leading-[24px] tracking-normal text-[#45464D] truncate"
            style={{ fontFamily: "'Inter', sans-serif", fontStyle: "italic", fontWeight: 400, color: "#45464D" }}
          >
            "{settings?.platformTagline || "Recruit. Connect. Grow."}"
          </div>
        </div>

        {/* Support Email */}
        <div className="flex items-center justify-between p-3 sm:p-[24px] min-h-[54px] sm:min-h-[73px] bg-white hover:bg-gray-50/40 transition-colors gap-2">
          <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
            <Mail className="shrink-0 text-[#45464D] w-4 h-4 sm:w-[20px] sm:h-[18px]" style={{ color: "#45464D" }} />
            <span
              className="font-inter font-medium text-[13px] sm:text-[16px] leading-[18px] sm:leading-[20px] tracking-[0.14px] text-[#45464D]"
              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 500, color: "#45464D" }}
            >
              Support Email
            </span>
          </div>
          <div
            className="text-right font-inter font-normal text-[13px] sm:text-[16px] leading-[18px] sm:leading-[24px] tracking-normal text-[#0058BE] hover:underline cursor-pointer truncate"
            style={{ fontFamily: "'Inter', sans-serif", fontWeight: 400, color: "#0058BE" }}
          >
            {settings?.supportEmail || "support@Hireshala.com"}
          </div>
        </div>

        {/* Contact Number */}
        <div className="flex items-center justify-between p-3 sm:p-[24px] min-h-[54px] sm:min-h-[73px] bg-white hover:bg-gray-50/40 transition-colors gap-2">
          <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
            <Phone className="shrink-0 text-[#45464D] w-4 h-4 sm:w-[20px] sm:h-[18px]" style={{ color: "#45464D" }} />
            <span
              className="font-inter font-medium text-[13px] sm:text-[16px] leading-[18px] sm:leading-[20px] tracking-[0.14px] text-[#45464D]"
              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 500, color: "#45464D" }}
            >
              Contact Number
            </span>
          </div>
          <div
            className="text-right font-inter font-normal text-[13px] sm:text-[16px] leading-[18px] sm:leading-[24px] tracking-normal text-[#0B1C30]"
            style={{ fontFamily: "'Inter', sans-serif", fontWeight: 400, color: "#0B1C30" }}
          >
            {settings?.contactNumber || "+91 98765 43210"}
          </div>
        </div>

        {/* Official Website */}
        <div className="flex items-center justify-between p-3 sm:p-[24px] min-h-[54px] sm:min-h-[73px] bg-white hover:bg-gray-50/40 transition-colors gap-2">
          <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
            <ExternalLink className="shrink-0 text-[#45464D] w-4 h-4 sm:w-[20px] sm:h-[18px]" style={{ color: "#45464D" }} />
            <span
              className="font-inter font-medium text-[13px] sm:text-[16px] leading-[18px] sm:leading-[20px] tracking-[0.14px] text-[#45464D]"
              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 500, color: "#45464D" }}
            >
              Official Website
            </span>
          </div>
          <div
            className="text-right font-inter font-normal text-[13px] sm:text-[16px] leading-[18px] sm:leading-[24px] tracking-normal text-[#0058BE] hover:underline cursor-pointer truncate"
            style={{ fontFamily: "'Inter', sans-serif", fontWeight: 400, color: "#0058BE" }}
          >
            {settings?.officialWebsite || "www.Hireshala.com"}
          </div>
        </div>

        {/* Default Pagination Limit */}
        <div className="flex items-center justify-between p-3 sm:p-[24px] min-h-[54px] sm:min-h-[73px] bg-white hover:bg-gray-50/40 transition-colors gap-2">
          <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
            <Sliders className="shrink-0 text-[#45464D] w-4 h-4 sm:w-[20px] sm:h-[18px]" style={{ color: "#45464D" }} />
            <span
              className="font-inter font-medium text-[13px] sm:text-[16px] leading-[18px] sm:leading-[20px] tracking-[0.14px] text-[#45464D]"
              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 500, color: "#45464D" }}
            >
              Default Pagination Limit
            </span>
          </div>
          <div className="relative text-right shrink-0">
            <select
              id="default-pagination-limit-select"
              aria-label="Default Pagination Limit"
              value={settings?.defaultPaginationLimit || "25 items per page"}
              onChange={(e) => onPaginationChange?.(e.target.value)}
              className="appearance-none pl-2.5 pr-7 py-1 sm:pl-4 sm:pr-9 sm:py-1.5 bg-[#DCE9FF] hover:bg-[#CBE0FF] text-[#0058BE] border border-[#BFDBFE] rounded-[8px] font-inter font-bold text-[11px] sm:text-[14px] leading-[16px] sm:leading-[20px] tracking-[0.14px] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0058BE]/30 transition-colors"
              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, color: "#0058BE" }}
            >
              {PAGINATION_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0058BE] absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default GeneralSettingsCard;
