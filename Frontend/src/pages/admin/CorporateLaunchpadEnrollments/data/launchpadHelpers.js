import { AVATAR_COLORS } from "./launchpadEnrollmentsData";

import { resolveStudentDisplayId } from "../../StudentAccounts/utils/studentAccountUtils";

export const DEFAULT_TOTAL_FEE = 120000;
export const DEFAULT_PORTAL_FEE = 1000;

export const formatINR = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN")}`;

export const formatDisplayDate = (value) => {
  if (!value || value === "—") return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const formatWorkModeLocation = (item) => {
  const workLoc = item.application?.careerPreferences?.preferredWorkLocation;
  const city = item.candidate?.personal?.city;
  const state = item.candidate?.personal?.state;
  const modeMap = {
    ONSITE: "On-site",
    REMOTE: "Remote",
    HYBRID: "Hybrid",
    OPEN_TO_ALL: "Open to All",
  };
  const modeLabel = modeMap[workLoc] || workLoc || "";
  const place = [city, state].filter(Boolean).join(", ");
  if (modeLabel && place) return `${modeLabel} — ${place}`;
  return modeLabel || place || "—";
};

export const computeTimeCycleDisplay = (approvedDate, currentStatus) => {
  if (currentStatus === "Payment Completed") {
    return {
      label: "Completed",
      style: { color: "#059669", background: "#ECFDF5", borderColor: "#A7F3D0" },
    };
  }
  if (currentStatus === "Onboarded") {
    return {
      label: "Onboarded",
      style: { color: "#1D4ED8", background: "#EFF6FF", borderColor: "#BFDBFE" },
    };
  }
  if (currentStatus === "Rejected") {
    return {
      label: "—",
      style: { color: "#94A3B8", background: "#F8FAFC", borderColor: "#E2E8F0" },
    };
  }

  if (currentStatus !== "Approved/Payment Due" && currentStatus !== "Payment Due") {
    return {
      label: "—",
      style: { color: "#94A3B8", background: "#F8FAFC", borderColor: "#E2E8F0" },
    };
  }

  if (!approvedDate || approvedDate === "—") {
    return {
      label: "60 days left",
      style: { color: "#15803D", background: "#DCFCE7", borderColor: "#86EFAC" },
    };
  }

  try {
    const MONTHS = {
      Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5,
      Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11,
    };
    const parts = String(approvedDate).trim().split(" ");
    let appDate;
    if (parts.length === 3 && MONTHS[parts[1]] !== undefined) {
      appDate = new Date(Number(parts[2]), MONTHS[parts[1]], Number(parts[0]));
    } else {
      appDate = new Date(approvedDate);
    }

    if (!appDate || Number.isNaN(appDate.getTime())) {
      return {
        label: "60 days left",
        style: { color: "#15803D", background: "#DCFCE7", borderColor: "#86EFAC" },
      };
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    appDate.setHours(0, 0, 0, 0);
    const daysPassed = Math.floor((today - appDate) / (1000 * 60 * 60 * 24));
    const remaining = 60 - daysPassed;

    if (remaining <= 0) {
      return {
        label: `${remaining} days left`,
        style: { color: "#DC2626", background: "#FEF2F2", borderColor: "#FECACA" },
      };
    }
    if (remaining <= 10) {
      return {
        label: `${remaining} days left`,
        style: { color: "#EA580C", background: "#FFF7ED", borderColor: "#FED7AA" },
      };
    }
    return {
      label: `${remaining} days left`,
      style: { color: "#15803D", background: "#DCFCE7", borderColor: "#86EFAC" },
    };
  } catch {
    return {
      label: "60 days left",
      style: { color: "#15803D", background: "#DCFCE7", borderColor: "#86EFAC" },
    };
  }
};

export const isVerifiedPayment = (payment) => {
  if (!payment) return false;
  if (payment.isOffline === false) return true;
  const v = String(payment.verification || "Verified — Receipt confirmed")
    .trim()
    .toLowerCase();
  return v.startsWith("verified");
};

export const mapBackendToStudent = (item, idx = 0) => {
  const firstName = item.firstName || item.candidate?.firstName || "Candidate";
  const lastName = item.lastName || item.candidate?.lastName || "";
  const fullName = `${firstName} ${lastName}`.trim();
  const initials = `${firstName[0] || ""}${lastName[0] || ""}`.toUpperCase() || "C";
  const email = item.email || item.candidate?.email || item.user?.email || "—";
  const phone = item.candidate?.personal?.contactNumber || item.phone || "—";
  // The profile the candidate chose when registering. Older enrollments that never
  // saved one fall back to the career preference they filled in, else a dash.
  const jobRole =
    item.selectedProfile ||
    item.jobRole ||
    item.application?.careerPreferences?.preferredJobRole ||
    item.candidate?.preferences?.preferredJobRole ||
    "—";

  const rawStatus = String(item.status || "PENDING").toUpperCase();
  const reviewStatus = item.application?.reviewStatus;
  let currentStatus = "Not Approved";
  if (rawStatus === "REJECTED" || (rawStatus === "PENDING" && reviewStatus === "REJECTED")) {
    currentStatus = "Rejected";
  } else if (rawStatus === "ONBOARDED") {
    currentStatus = "Onboarded";
  } else if (rawStatus === "COMPLETED") {
    currentStatus = "Payment Completed";
  } else if (rawStatus === "ONGOING" || rawStatus === "PAYMENT_DUE") {
    currentStatus = "Approved/Payment Due";
  } else if (rawStatus === "PENDING") {
    currentStatus = "Not Approved";
  }

  const createdAt = item.createdAt ? new Date(item.createdAt) : new Date();
  const registrationDate = formatDisplayDate(createdAt);
  const uniqueId = item.enrollmentId || `HLCP${String(idx + 1).padStart(5, "0")}`;
  const studentId = resolveStudentDisplayId(item);

  const totalFee = Number(item.totalFee) > 0 ? Number(item.totalFee) : DEFAULT_TOTAL_FEE;
  const rawPayments = Array.isArray(item.payments) ? item.payments : [];
  const normalizedPayments = rawPayments.map((p, pIdx) => {
    const isOffline = p.isOffline !== false;
    return {
      id: p._id || p.id || `${uniqueId}-pay-${pIdx}`,
      date: p.date || p.createdAt || createdAt.toISOString(),
      amount: Number(p.amount) || 0,
      mode: p.mode || p.method || (isOffline ? "Offline" : "Portal Online"),
      account: p.account || (isOffline ? "Company Bank Account" : "Portal Gateway"),
      verification: p.verification || "Verified — Receipt confirmed",
      reference: p.reference || "—",
      remarks: p.remarks || "",
      recordedBy: p.recordedBy || "Admin",
      isOffline,
    };
  });

  const paymentsList =
    normalizedPayments.length > 0
      ? normalizedPayments
      : [
          {
            id: `${uniqueId}-portal`,
            date: createdAt.toISOString(),
            amount: DEFAULT_PORTAL_FEE,
            mode: "Portal Online",
            account: "Portal Gateway",
            verification: "Verified — Receipt confirmed",
            reference: item.portalTxnId || uniqueId,
            remarks: "Initial registration fee paid on portal",
            recordedBy: "Portal System",
            isOffline: false,
          },
        ];

  const portalPaid =
    item.portalPaid !== undefined
      ? Number(item.portalPaid)
      : paymentsList
          .filter((p) => !p.isOffline)
          .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const computedSum = paymentsList
    .filter((p) => isVerifiedPayment(p))
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const totalPaid =
    item.totalPaid !== undefined
      ? Number(item.totalPaid)
      : normalizedPayments.length > 0
      ? computedSum
      : currentStatus === "Payment Completed" || currentStatus === "Onboarded"
      ? totalFee
      : portalPaid;

  const offlinePaid =
    item.offlinePaid !== undefined
      ? Number(item.offlinePaid)
      : Math.max(0, totalPaid - portalPaid);
  const remainingDue =
    item.remainingDue !== undefined
      ? Number(item.remainingDue)
      : Math.max(0, totalFee - totalPaid);

  const offlineEntries = paymentsList.filter(
    (p) => p.isOffline && isVerifiedPayment(p)
  );
  const lastOfflinePayment =
    item.lastOfflinePayment !== undefined
      ? item.lastOfflinePayment
      : offlineEntries.length > 0
      ? offlineEntries[offlineEntries.length - 1]
      : null;

  const latestPaymentMode =
    item.latestPaymentMode ||
    (lastOfflinePayment ? lastOfflinePayment.mode : paymentsList[0]?.mode || "Portal Online");

  const highestEdu = item.candidate?.academics?.highestEducation || {};
  const branchParts = [highestEdu.course, highestEdu.specialization].filter(Boolean).join(" ");
  const branchQualification = branchParts
    ? `${branchParts}${highestEdu.passingYear ? ` (${highestEdu.passingYear})` : ""}`
    : highestEdu.college || "—";

  const candidateType =
    item.candidate?.personal?.candidateType ||
    item.candidateType ||
    (item.candidate?.experience?.isExperienced ? "Experienced" : "Fresher");

  return {
    id: item._id || item.enrollmentId || idx + 1,
    sNo: idx + 1,
    uniqueId,
    enrollmentId: item.enrollmentId || uniqueId,
    studentId,
    applicationId:
      item.application?._id?.toString?.() ||
      (typeof item.applicationId === "object"
        ? item.applicationId?.toString?.()
        : item.applicationId) ||
      null,
    name: fullName,
    fullName,
    avatar: initials,
    avatarColor: AVATAR_COLORS[idx % AVATAR_COLORS.length],
    email,
    phone,
    jobRole,
    candidateType,
    branchQualification,
    workModeLocation: formatWorkModeLocation(item),
    registrationDate,
    registrationDateIso: createdAt.toISOString().slice(0, 10),
    approvedDate: formatDisplayDate(item.startDate),
    paymentCompleteDate: formatDisplayDate(item.completedAt),
    currentStatus,
    rejectionReason: item.rejectionReason || "",
    portalTxnId: item.portalTxnId || paymentsList.find((p) => !p.isOffline)?.reference || uniqueId,
    fee: totalFee,
    totalFee,
    portalPaid,
    offlinePaid,
    totalPaid,
    remainingDue,
    lastOfflinePayment,
    latestPaymentMode,
    paidAmount: formatINR(totalPaid),
    totalAmount: formatINR(totalFee),
    program: "Corporate Launchpad",
    college: highestEdu.college || "University",
    degree: highestEdu.course || "Degree",
    payments: paymentsList,
    candidate: item.candidate || null,
    application: item.application || null,
    rawBackendData: item,
  };
};
