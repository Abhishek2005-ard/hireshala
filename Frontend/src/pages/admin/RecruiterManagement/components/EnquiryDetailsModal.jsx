import {
  X,
  Building2,
  CalendarDays,
  User,
} from "lucide-react";
import { safeExternalUrl } from "../../../../utils/security/safeExternalUrl";



const EnquiryDetailsModal = ({
  recruiter,
  isOpen,
  onClose,
  onStatusChange,
}) => {
  if (!isOpen || !recruiter) return null;

  const {
    recruiter: recruiterName,
    name,
    email,
    status,
    accountType,
    company,
    companyName,
    createdDate,
    accountCreated,
    enquiryDate,
    industry,
    companySize,
    website,
    location,
  } = recruiter;

  const displayName = recruiterName || name || "-";
  const displayCompany = company || companyName || "-";
  const displayCreatedDate =
    createdDate || accountCreated || "-";

  const details = [
    {
      label: "Name",
      value: displayName,
    },
    {
      label: "Email",
      value: email || "-",
    },
    {
      label: "Account Created",
      value: displayCreatedDate,
    },
    {
      label: "Status",
      value: status || "-",
    },
    {
      label: "Enquiry Date",
      value: enquiryDate || "-",
    },
    {
      label: "Account Type",
      value: accountType || "-",
    },
    {
      label: "Company Name",
      value: displayCompany,
    },
    {
      label: "Industry",
      value: industry || "-",
    },
    {
      label: "Company Size",
      value: companySize || "-",
    },
    {
      label: "Website",
      value: website || "-",
      isLink: Boolean(website),
    },
    {
      label: "Location",
      value: location || "-",
    },
  ];

  const STATUS_OPTIONS = [
    {
      value: "Pending",
      label: "Pending",
      className:
        "border-[#FFE1B5] bg-[#FFF7ED] text-[#FF8A1F]",
    },
    {
      value: "Active",
      label: "Active",
      className:
        "border-[#B7E4C7] bg-[#DCFCE7] text-[#15803D]",
    },
    {
      value: "Hold",
      label: "Hold",
      className:
        "border-[#FF9B9B] bg-[#FFE0E0] text-[#EF4444]",
    },
  ];

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/60 p-4">
      <div className="relative max-h-[90vh] w-full max-w-[700px] overflow-y-auto rounded-[24px] border border-[#E5E7EB] bg-white shadow-2xl">

        {/* ================= HEADER ================= */}

        <div className="sticky top-0 z-10 bg-white px-5 pt-5 sm:px-8 sm:pt-8">
          <div className="flex items-center justify-between">
            <h2 className="font-inter text-[20px] font-bold text-[#182230] sm:text-[24px]">
              Enquiry Details
            </h2>

            <button
              type="button"
              onClick={onClose}
              className="flex h-11 w-11 items-center justify-center cursor-pointer rounded-[12px] border border-[#DCE3ED] text-[#64748B] transition hover:bg-[#F8FAFC]"
              aria-label="Close"
            >
              <X size={22} strokeWidth={1.8} />
            </button>
          </div>

          <div className="mt-5 border-b border-[#DCE3ED]" />
        </div>

        {/* ================= CONTENT ================= */}

        <div className="px-5 pb-6 pt-4 sm:px-8 sm:pb-7">

          {/* ================= PROFILE ================= */}

          <div className="rounded-[18px] border border-[#DCE3ED] bg-[#F8FAFC] p-4 sm:p-5">
            <div className="flex items-center gap-4">

              {/* Avatar */}

              <div className="flex h-[70px] w-[70px] shrink-0 items-center justify-center rounded-[20px] bg-[#16449C]">
                <User
                  size={40}
                  strokeWidth={2}
                  className="text-white"
                />
              </div>

              {/* Name + Status */}

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="font-inter text-[18px] font-bold text-[#182230]">
                    {displayName}
                  </h3>

                  <span
                    className={`rounded-full border px-3 py-1  font-inter text-[12px] font-medium ${
                      status?.toLowerCase() === "active"
                        ? "border-[#6EE7B7] bg-[#ECFDF5] text-[#16A34A]"
                        : status?.toLowerCase() === "hold"
                          ? "border-[#FCA5A5] bg-[#FEF2F2] text-[#EF4444]"
                          : "border-[#FED7AA] bg-[#FFF7ED] text-[#F97316]"
                    }`}
                  >
                    {status || "Pending"}
                  </span>
                </div>

                <p className="mt-1 truncate font-inter text-[16px] text-[#7A8699] sm:text-[18px]">
                  {email || "-"}
                </p>
              </div>
            </div>
          </div>

          {/* ================= SUMMARY ================= */}

          <div className="mt-5 grid overflow-hidden rounded-[14px] border border-[#DCE3ED] sm:grid-cols-3">

            {/* Company */}

            <div className="border-b border-[#DCE3ED] p-4 sm:border-b-0 sm:border-r">
              <div className="flex items-center gap-3">
                <Building2
                  size={25}
                  strokeWidth={1.8}
                  className="text-[#687991]"
                />

                <span className="font-inter text-[16px] text-[#64748B]">
                  Company Name
                </span>
              </div>

              <p className="mt-3 pl-0 font-inter text-[16px] font-medium text-[#182230] sm:pl-10">
                {displayCompany}
              </p>
            </div>

            {/* Account Type */}

            <div className="border-b border-[#DCE3ED] p-4 sm:border-b-0 sm:border-r">
              <div className="flex items-center gap-3">
                <User
                  size={25}
                  strokeWidth={1.8}
                  className="text-[#687991]"
                />

                <span className="font-inter text-[16px] text-[#64748B]">
                  Account Type
                </span>
              </div>

              <p className="mt-3 pl-0 font-inter text-[16px] font-medium text-[#182230] sm:pl-10">
                {accountType || "-"}
              </p>
            </div>

            {/* Created */}

            <div className="p-4">
              <div className="flex items-center gap-3">
                <CalendarDays
                  size={25}
                  strokeWidth={1.8}
                  className="text-[#687991]"
                />

                <span className="font-inter text-[16px] text-[#64748B]">
                  Account Created
                </span>
              </div>

              <p className="mt-3 pl-0 font-inter text-[16px] font-medium text-[#182230] sm:pl-10">
                {displayCreatedDate}
              </p>
            </div>
          </div>

          {/* ================= DETAILS ================= */}

          <div className="mt-6">
            {details.map((item) => (
              <div
                key={item.label}
                className="grid min-h-[45px] grid-cols-[38%_62%] items-center border-b border-[#DCE3ED]"
              >
                <span className="font-inter text-[12px] text-[#667893] sm:text-[15px]">
                  {item.label}
                </span>

                {item.isLink ? (
                  (() => {
                    const safeHref = safeExternalUrl(item.value);
                    return safeHref ? (
                      <a
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="truncate font-inter text-[12px] font-medium text-[#0563D8] hover:underline sm:text-[15px]"
                      >
                        {item.value}
                      </a>
                    ) : (
                      <span className="truncate font-inter text-[12px] font-medium text-[#182230] sm:text-[15px]">
                        {item.value || "—"}
                      </span>
                    );
                  })()
                ) : (
                  <span
                    className={`truncate font-inter text-[12px] font-medium text-[#182230] sm:text-[15px] ${
                      item.label === "Status"
                        ? "font-semibold"
                        : ""
                    }`}
                  >
                    {item.value}
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* ================= STATUS BUTTONS ================= */}

          <div className="mt-6 grid grid-cols-3 gap-3">
          {STATUS_OPTIONS.map((option) => (
  <button
    key={option.value}
    type="button"
    onClick={() =>
      onStatusChange?.(
        option.value,
        recruiter
      )
    }
    className={`h-[55px] flex-1 rounded-[14px] cursor-pointer border text-[14px] font-medium transition hover:opacity-80 ${option.className}`}
  >
    {option.label}
  </button>
))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EnquiryDetailsModal;