

import { Check, FileText, Mail, X } from "lucide-react";

const SupportRequestSuccess = ({
  onClose,
  ticket = {
    ticketId: "TKT-9210",
    category: "Job Posting Issue",
    subject: "Unable to post job opening",
    submittedOn: "May 24, 2026 | 10:30 AM",
    email: "piyush@example.com",
  },
}) => {
  const recipientEmail = String(ticket?.email || "").trim();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      {/* Modal */}
      <div
        className="relative max-h-[92vh] w-full max-w-[480px] overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby="support-success-title"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close support request confirmation"
          className="absolute right-4 top-4 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#6B7280] transition hover:bg-[#F3F4F6] hover:text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0069DC] focus:ring-offset-2"
        >
          <X size={18} strokeWidth={2} />
        </button>

        {/* Compact Success Icon */}
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#c8ffdd] ring-4 ring-[#ecfdf3]">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-[#20bd5b]">
            <Check
              size={22}
              strokeWidth={3}
              aria-hidden="true"
              className="text-[#20bd5b]"
            />
          </div>
        </div>

        {/* Heading */}
        <div className="text-center">
          <h1
            id="support-success-title"
            className="font-inter text-lg font-bold tracking-tight text-[#111827] sm:text-xl"
          >
            Support Request Submitted!
          </h1>

          <p className="mx-auto mt-1.5 max-w-[380px] text-xs leading-5 text-[#6B7280] sm:text-[13px]">
            Your support request has been successfully submitted. Our team will
            review it and get back to you shortly.
          </p>
        </div>

        {/* Request Summary */}
        <div className="mt-4 rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-2xs">
          {/* Summary Header */}
          <div className="mb-3 flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#eef5ff]">
              <FileText
                size={16}
                strokeWidth={2.3}
                aria-hidden="true"
                className="text-[#0069dc]"
              />
            </div>

            <h2 className="font-inter text-sm font-bold text-[#111827]">
              Request Summary
            </h2>
          </div>

          {/* Details */}
          <div className="divide-y divide-[#F3F4F6]">
            <SummaryRow label="Ticket ID" value={ticket.ticketId} />
            <SummaryRow label="Issue Category" value={ticket.category} />
            <SummaryRow label="Subject" value={ticket.subject} />
            <SummaryRow label="Submitted On" value={ticket.submittedOn} />
          </div>
        </div>

        {/* Email Notification */}
        <div className="mt-3.5 flex items-start gap-3 rounded-xl border border-[#DBEAFE] bg-[#EFF6FF] p-3.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white shadow-2xs">
            <Mail
              size={18}
              strokeWidth={2}
              aria-hidden="true"
              className="text-[#1269d3]"
            />
          </div>

          <div className="min-w-0 text-xs leading-5 text-[#4B5563]">
            {recipientEmail ? (
              <>
                <p>
                  We&apos;ve sent a confirmation email to{" "}
                  <span className="break-all font-semibold text-[#005dcc]">
                    {recipientEmail}
                  </span>
                  .
                </p>
              </>
            ) : (
              <p>
                We&apos;ve sent a confirmation email to your registered email
                address.
              </p>
            )}
            <p className="mt-0.5">
              You can track the status of your request in your support tickets.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

/* Reusable Summary Row */
const SummaryRow = ({ label, value }) => {
  return (
    <div className="flex items-start justify-between gap-4 py-2 first:pt-0 last:pb-0">
      <span className="shrink-0 text-[10px] font-medium text-[#6B7280] sm:text-xs lg:text-[14px]">
        {label}
      </span>

      <span className="min-w-0 break-words text-right text-[10px] font-medium text-[#222938] sm:text-xs lg:text-[14px]">
        {value}
      </span>
    </div>
  );
};

export default SupportRequestSuccess;

