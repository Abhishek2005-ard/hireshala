import { useEffect, useRef } from 'react';
import { X, CheckCircle2, Clock, LoaderCircle } from 'lucide-react';

export default function EnquiryModal({
  enquiry,
  onClose,
  onStatusChange,
  categoryLabel = 'Profile / Topic',
  categoryKey = 'internshipProfile',
  uniqueIdLabel = 'Unique ID',
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialogNode = dialogRef.current;
    if (enquiry && dialogNode) {
      if (!dialogNode.open) {
        dialogNode.showModal();
      }
    } else if (dialogNode?.open) {
      dialogNode.close();
    }
  }, [enquiry]);

  if (!enquiry) return null;

  const categoryValue =
    enquiry[categoryKey] ||
    enquiry.internshipProfile ||
    enquiry.topic ||
    enquiry.subject ||
    '';
  const statusTone = {
    Pending: 'bg-amber-50 text-amber-600 border-amber-200',
    'In Progress': 'bg-blue-50 text-blue-600 border-blue-200',
    Resolved: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    Closed: 'bg-slate-100 text-slate-600 border-slate-200',
  }[enquiry.status] || 'bg-slate-50 text-slate-600 border-slate-200';

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto max-h-[calc(100vh-40px)] w-full max-w-[540px] p-0 overflow-hidden rounded-2xl border-none bg-transparent shadow-2xl backdrop:bg-slate-900/30"
    >
      <button
        type="button"
        aria-label="Close dialog backdrop"
        className="fixed inset-0 -z-10 h-full w-full cursor-default bg-transparent border-none outline-none"
        onClick={onClose}
      />

      <div className="relative flex flex-col gap-4 max-h-[85vh] w-full overflow-hidden bg-white p-6 rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h2 className="text-base font-medium text-slate-800">Enquiry Details</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex flex-col gap-4 overflow-y-auto flex-1 pr-1">
          {/* User profile summary */}
          <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0A58D0] text-white shadow-sm font-medium text-lg">
              {enquiry.name ? enquiry.name.charAt(0) : 'U'}
            </div>
            <div className="flex min-w-0 flex-col gap-0.5">
              <div className="flex items-center gap-2.5">
                <span className="text-base font-medium text-slate-800">{enquiry.name}</span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-normal ${statusTone}`}
                >
                  {enquiry.status}
                </span>
              </div>
              <span className="text-xs text-slate-500 font-normal">{enquiry.email}</span>
            </div>
          </div>

          {/* Details list */}
          <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 flex flex-col gap-3 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500 font-normal">Student ID</span>
              <span className="text-slate-700 font-medium">{enquiry.studentId || '—'}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500 font-normal">{uniqueIdLabel}</span>
              <span className="text-slate-700 font-medium">{enquiry.uniqueId}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500 font-normal">Mobile No.</span>
              <span className="text-slate-700 font-medium">{enquiry.mobile || enquiry.whatsapp}</span>
            </div>
            {categoryValue && (
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500 font-normal">{categoryLabel}</span>
                <span className="text-slate-700 font-medium">{categoryValue}</span>
              </div>
            )}
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500 font-normal">Enquiry Date</span>
              <span className="text-slate-700 font-medium">{enquiry.enquiryDate}</span>
            </div>
            <div className="flex flex-col gap-1 pt-1">
              <span className="text-slate-500 font-normal">Description</span>
              <p className="text-slate-600 bg-white p-3 rounded-xl border border-slate-200/80 leading-relaxed font-normal">
                {enquiry.description || 'No description provided.'}
              </p>
            </div>
          </div>
        </div>

        {/* Status updater footer */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
          <span className="text-xs text-slate-500 font-normal">Change Status:</span>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {[
              { label: 'Pending', icon: Clock, active: 'bg-amber-500 text-white border-amber-500' },
              { label: 'In Progress', icon: LoaderCircle, active: 'bg-blue-600 text-white border-blue-600' },
              { label: 'Resolved', icon: CheckCircle2, active: 'bg-emerald-600 text-white border-emerald-600' },
              { label: 'Closed', icon: X, active: 'bg-slate-600 text-white border-slate-600' },
            ].map(({ label, icon: StatusIcon, active }) => (
              <button
                key={label}
                type="button"
                onClick={() => onStatusChange(enquiry.id, label)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-normal border transition-all cursor-pointer ${
                  enquiry.status === label ? `${active} shadow-xs` : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
                aria-pressed={enquiry.status === label}
              >
                <StatusIcon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </dialog>
  );
}
