import Job, { JOB_STATUS } from "../../job/models/job.model.js";
import Internship, {
  INTERNSHIP_STATUS,
} from "../../internship/models/internship.model.js";
import Application from "../../application/models/application.model.js";

/**
 * Get recruiter dashboard statistics
 *
 * Total Listings      = All jobs + all internships
 * Active Jobs         = Published jobs
 * Active Internships  = Published + active internships
 */
export const getRecruiterDashboardStats = async (recruiterId) => {
  const [
    totalJobs,
    totalInternships,
    activeJobs,
    activeInternships,
    recruiterJobIds,
    recruiterInternshipIds,
  ] = await Promise.all([
    // Total jobs posted by recruiter
    Job.countDocuments({
      recruiterId,
      deletedByRole: { $ne: "RECRUITER" },
    }),

    // Total internships posted by recruiter
    Internship.countDocuments({
      recruiterId,
      deletedByRole: { $ne: "RECRUITER" },
    }),

    // Active jobs
    Job.countDocuments({
      recruiterId,
      status: JOB_STATUS.PUBLISHED,
    }),

    // Active internships
    Internship.countDocuments({
      recruiterId,
      status: INTERNSHIP_STATUS.PUBLISHED,
      isActive: true,
    }),

    Job.find({ recruiterId, deletedByRole: { $ne: "RECRUITER" } }).distinct("_id"),
    Internship.find({ recruiterId, deletedByRole: { $ne: "RECRUITER" } }).distinct("_id"),
  ]);

  const ownershipFilter = {
    $or: [
      { jobId: { $in: recruiterJobIds } },
      { internshipId: { $in: recruiterInternshipIds } },
    ],
  };

  const [
    totalApplications,
    shortlisted,
    selected,
    underReview,
  ] = await Promise.all([
    Application.countDocuments(ownershipFilter),
    Application.countDocuments({
      ...ownershipFilter,
      status: "SHORTLISTED",
    }),
    Application.countDocuments({
      ...ownershipFilter,
      status: {
        $in: [
          "SELECTED",
          "ACCEPTED",
          "JOINING_PENDING",
          "OFFER_ACCEPTED",
          "JOINED",
        ],
      },
    }),
    Application.countDocuments({
      ...ownershipFilter,
      status: "UNDER_REVIEW",
    }),
  ]);

  return {
    totalListings: totalJobs + totalInternships,
    activeJobs,
    activeInternships,
    totalApplications,
    shortlisted,
    selected,
    underReview,
  };
};