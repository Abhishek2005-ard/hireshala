import mongoose from "mongoose";
import Payment, { PAYMENT_MODULES, PAYMENT_STATUSES } from "../../../payment/models/payment.model.js";
import User from "../../../auth/models/user.model.js";
import Candidate from "../../../candidate/models/candidate.model.js";
import Recruiter from "../../../recruiter/models/recruiter.model.js";
import CareerGuidance from "../../../career-guidance/models/career-guidance.model.js";
import LaunchpadEnrollment from "../../enrollment-management/models/launchpad-enrollment.model.js";
import Job from "../../../job/models/job.model.js";
import Internship from "../../../internship/models/internship.model.js";
import {
  normalizeOnlinePayment,
  normalizeOfflineLaunchpadEntry,
} from "../utils/payment-management.utils.js";

const toIdStrings = (values) =>
  [...new Set(values.filter(Boolean).map((v) => String(v)))];

const indexById = (docs, key = "_id") => {
  const map = new Map();
  for (const doc of docs) {
    if (doc?.[key]) map.set(String(doc[key]), doc);
  }
  return map;
};

const enrichPaymentCollections = async (onlinePayments = [], offlineEnrollments = []) => {
  const userIds = toIdStrings(onlinePayments.map((p) => p.userId));
  const candidateRefIds = toIdStrings([
    ...onlinePayments
      .filter((p) =>
        [PAYMENT_MODULES.CORPORATE_LAUNCHPAD, PAYMENT_MODULES.INTERNSHIP_PROGRAM].includes(p.moduleType)
      )
      .map((p) => p.referenceId),
    ...offlineEnrollments.map((e) => e.candidateId),
  ]);
  const careerGuidanceIds = toIdStrings(
    onlinePayments
      .filter((p) => p.moduleType === PAYMENT_MODULES.CAREER_GUIDANCE)
      .map((p) => p.referenceId)
  );
  const jobIds = toIdStrings(
    onlinePayments
      .filter((p) => p.moduleType === PAYMENT_MODULES.JOB || p.moduleType === PAYMENT_MODULES.RECRUITER_POSTING)
      .map((p) => p.referenceId)
  );
  const internshipIds = toIdStrings(
    onlinePayments
      .filter((p) => p.moduleType === PAYMENT_MODULES.INTERNSHIP || p.moduleType === PAYMENT_MODULES.RECRUITER_POSTING)
      .map((p) => p.referenceId)
  );

  const [
    candidates,
    recruitersFromUsers,
    careerGuidances,
    jobs,
    internships,
    launchpadEnrollments,
  ] = await Promise.all([
    userIds.length || candidateRefIds.length
      ? Candidate.find({
          $or: [
            ...(userIds.length ? [{ userId: { $in: userIds } }] : []),
            ...(candidateRefIds.length ? [{ _id: { $in: candidateRefIds } }] : []),
          ],
        })
          .select("_id userId firstName lastName uniqueId personal.contactNumber personal.whatsappNumber")
          .lean()
      : [],
    userIds.length
      ? Recruiter.find({ userId: { $in: userIds } })
          .select("_id userId firstName lastName companyName personalEmail companyEmail contactNumber whatsappNumber")
          .lean()
      : [],
    careerGuidanceIds.length
      ? CareerGuidance.find({ _id: { $in: careerGuidanceIds } })
          .select("_id candidateId fullName emailAddress mobileNumber planId planDuration paymentDate")
          .lean()
      : [],
    jobIds.length
      ? Job.find({ _id: { $in: jobIds } })
          .select("_id recruiterId applicationEndDate")
          .lean()
      : [],
    internshipIds.length
      ? Internship.find({ _id: { $in: internshipIds } })
          .select("_id recruiterId applicationDeadline")
          .lean()
      : [],
    onlinePayments.length && candidateRefIds.length
      ? LaunchpadEnrollment.find({ candidateId: { $in: candidateRefIds } })
          .select("_id enrollmentId candidateId completedAt")
          .lean()
      : offlineEnrollments,
  ]);

  const oppRecruiterIds = toIdStrings([
    ...jobs.map((j) => j.recruiterId),
    ...internships.map((i) => i.recruiterId),
  ]);
  const extraRecruiters = oppRecruiterIds.length
    ? await Recruiter.find({ _id: { $in: oppRecruiterIds } })
        .select("_id userId firstName lastName companyName personalEmail companyEmail contactNumber whatsappNumber")
        .lean()
    : [];

  const allUserIdsToFetch = toIdStrings([
    ...userIds,
    ...candidates.map((c) => c.userId),
    ...extraRecruiters.map((r) => r.userId),
  ]);
  const users = allUserIdsToFetch.length
    ? await User.find({ _id: { $in: allUserIdsToFetch } })
        .select("_id email uniqueId")
        .lean()
    : [];

  const lookups = {
    usersById: indexById(users),
    candidatesById: indexById(candidates),
    candidatesByUserId: indexById(candidates, "userId"),
    recruitersByUserId: indexById([...recruitersFromUsers, ...extraRecruiters], "userId"),
    recruitersById: indexById([...recruitersFromUsers, ...extraRecruiters]),
    careerGuidanceById: indexById(careerGuidances),
    launchpadByCandidateId: indexById(launchpadEnrollments, "candidateId"),
    opportunitiesById: indexById([...jobs, ...internships]),
  };

  return [
    ...onlinePayments.map((payment) => normalizeOnlinePayment(payment, lookups)),
    ...offlineEnrollments.flatMap((enrollment) =>
      (enrollment.payments || [])
        .filter((entry) => entry && entry.isOffline !== false)
        .map((entry) => normalizeOfflineLaunchpadEntry(enrollment, entry, lookups))
    ),
  ];
};

/**
 * Fetches online Payment documents plus Corporate Launchpad offline installment entries,
 * batch-resolving linked User, Candidate, Recruiter, CareerGuidance, Enrollment, and Opportunity records.
 */
export const loadAllEnrichedPayments = async () => {
  const [onlinePayments, offlineEnrollments] = await Promise.all([
    Payment.find({}).sort({ paymentDate: -1, createdAt: -1 }).lean(),
    LaunchpadEnrollment.find({ "payments.0": { $exists: true } })
      .select("_id enrollmentId candidateId completedAt createdAt payments")
      .lean(),
  ]);

  const normalized = await enrichPaymentCollections(onlinePayments, offlineEnrollments);
  normalized.sort((a, b) => (b.paidAtMs || 0) - (a.paidAtMs || 0));
  return normalized;
};

/**
 * Fetches a single payment record by Payment ObjectId or synthetic Launchpad offline ID ("lp_<enrollId>_<entryId>").
 */
export const findEnrichedPaymentById = async (id) => {
  const idStr = String(id || "").trim();
  const offlineMatch = /^lp_([0-9a-fA-F]{24})_([0-9a-fA-F]{24})$/.exec(idStr);

  if (offlineMatch) {
    const [, enrollmentId, entryId] = offlineMatch;
    const enrollment = await LaunchpadEnrollment.findById(enrollmentId)
      .select("_id enrollmentId candidateId completedAt createdAt payments")
      .lean();
    if (!enrollment) return null;

    const matchedEntry = (enrollment.payments || []).find(
      (entry) => entry && entry.isOffline !== false && String(entry._id) === entryId
    );
    if (!matchedEntry) return null;

    const enriched = await enrichPaymentCollections([], [{ ...enrollment, payments: [matchedEntry] }]);
    return enriched[0] || null;
  }

  if (!mongoose.Types.ObjectId.isValid(idStr)) {
    return null;
  }

  const payment = await Payment.findById(idStr).lean();
  if (!payment) return null;

  const enriched = await enrichPaymentCollections([payment], []);
  return enriched[0] || null;
};

export { PAYMENT_MODULES, PAYMENT_STATUSES };
