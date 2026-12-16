import ApiError from "../../../utils/apiError.util.js";
import User from "../../auth/models/user.model.js";
import Candidate from "../../candidate/models/candidate.model.js";
import Application, { Status as ApplicationStatus } from "../../application/models/application.model.js";

import Job from "../../job/models/job.model.js";
import Internship from "../../internship/models/internship.model.js";
import { COMPENSATION_TYPES, OFFER_TYPES } from "../models/offer.model.js";

const INELIGIBLE_APPLICATION_STATUSES = new Set([
  ApplicationStatus.WITHDRAWN,
  ApplicationStatus.REJECTED,
  ApplicationStatus.OFFER_DECLINED,
  ApplicationStatus.NOT_JOINED,
]);

export const resolveCandidate = async (candidateId) => {
  const [directUser, profile] = await Promise.all([
    User.findById(candidateId).lean(),
    Candidate.findOne({ $or: [{ _id: candidateId }, { userId: candidateId }] }).lean(),
  ]);

  const user =
    directUser ||
    (profile?.userId ? await User.findById(profile.userId).lean() : null);

  if (!user && !profile) {
    throw new ApiError(404, "Candidate not found.");
  }

  const fullName = [profile?.firstName, profile?.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();

  const candidateUserId = user?._id || profile?.userId || candidateId;

  return {
    candidateUserId,
    candidateName: fullName || user?.email,
    // Always derive recipient email from the authoritative DB candidate account.
    candidateEmail: user?.email || null,
    candidateWhatsAppNumber:
      profile?.personal?.whatsappNumber || profile?.personal?.contactNumber || null,
    notificationRecipientId: user?._id || profile?.userId || null,
  };
};

export const resolveCandidateWhatsAppNumber = async (candidateId) => {
  const profile = await Candidate.findOne({ $or: [{ _id: candidateId }, { userId: candidateId }] })
    .select("personal.whatsappNumber personal.contactNumber")
    .lean();

  return profile?.personal?.whatsappNumber || profile?.personal?.contactNumber || null;
};

export const resolvePosting = async ({
  offerType,
  jobId,
  internshipId,
  recruiterProfileId,
  body = {},
}) => {
  if (!recruiterProfileId) {
    throw new ApiError(403, "Recruiter profile not found.");
  }

  if (jobId && internshipId) {
    throw new ApiError(400, "Conflicting jobId and internshipId cannot both be provided.");
  }

  if (offerType === OFFER_TYPES.JOB) {
    if (!jobId) {
      throw new ApiError(400, "jobId is required for job offers.");
    }

    const job = await Job.findById(jobId).lean();
    if (!job) throw new ApiError(404, "Job not found.");

    if (!job.recruiterId || String(job.recruiterId) !== String(recruiterProfileId)) {
      throw new ApiError(403, "You are not authorized to send offers for this job.");
    }

    return {
      postingId: job._id,
      companyId: job.companyId || null,
      role: job.title,
      department: job.department || body.department,
      compensation: body.compensation ?? job.package?.maxCTC ?? job.package?.minCTC,
      compensationType: body.compensationType || COMPENSATION_TYPES.LPA,
    };
  }

  if (offerType === OFFER_TYPES.INTERNSHIP) {
    if (!internshipId) {
      throw new ApiError(400, "internshipId is required for internship offers.");
    }

    const internship = await Internship.findById(internshipId).lean();
    if (!internship) throw new ApiError(404, "Internship not found.");

    if (
      !internship.recruiterId ||
      String(internship.recruiterId) !== String(recruiterProfileId)
    ) {
      throw new ApiError(403, "You are not authorized to send offers for this internship.");
    }

    return {
      postingId: internship._id,
      companyId: internship.companyId || null,
      role: internship.title,
      department: internship.department || body.department,
      compensation: body.compensation ?? internship.stipend?.max ?? internship.stipend?.min,
      compensationType: body.compensationType || COMPENSATION_TYPES.MONTHLY,
    };
  }

  throw new ApiError(400, "Invalid offer type.");
};

export const verifyCandidateApplication = async ({
  candidateUserId,
  offerType,
  jobId,
  internshipId,
}) => {
  const filter =
    offerType === OFFER_TYPES.JOB
      ? { candidateId: candidateUserId, applicationType: OFFER_TYPES.JOB, jobId }
      : { candidateId: candidateUserId, applicationType: OFFER_TYPES.INTERNSHIP, internshipId };

  const application = await Application.findOne(filter).lean();

  if (!application) {
    throw new ApiError(403, "Candidate has not applied to this posting.");
  }

  if (INELIGIBLE_APPLICATION_STATUSES.has(application.status)) {
    throw new ApiError(
      400,
      "Cannot send an offer for a withdrawn or rejected application.",
    );
  }

  return application;
};



