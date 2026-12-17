import PremiumEnquiry from "../../../premium/models/premiumEnquiry.model.js";
import LaunchpadHelpEnquiry from "../../../premium/models/launchpadHelpEnquiry.model.js";
import PremiumApplication from "../../../premium/models/premiumApplication.model.js";
import User from "../../../auth/models/user.model.js";

const findStudentIdsByEmails = async (emails = []) => {
  const normalizedEmails = [...new Set(emails
    .filter(Boolean)
    .map((email) => String(email).trim().toLowerCase()))];
  if (!normalizedEmails.length) return [];

  return User.find({ email: { $in: normalizedEmails } })
    .select("email studentId")
    .lean();
};

const populatePremiumApplicationCandidate = (query) =>
  query.populate({
    path: "candidateId",
    select: "firstName lastName userId",
    populate: {
      path: "userId",
      select: "email",
    },
  });

const findPremiumApplications = async ({
  page,
  limit,
  reviewStatus,
}) => {
  const filter = {
    applicationStatus: "SUBMITTED",
    ...(reviewStatus ? { reviewStatus } : {}),
  };

  const [applications, total] = await Promise.all([
    populatePremiumApplicationCandidate(
      PremiumApplication.find(filter)
        .sort({ submittedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
    ).lean(),
    PremiumApplication.countDocuments(filter),
  ]);

  return { applications, total };
};

const findPremiumApplicationById = async (applicationId) =>
  populatePremiumApplicationCandidate(
    PremiumApplication.findOne({
      _id: applicationId,
      applicationStatus: "SUBMITTED",
    })
  ).lean();

const updatePremiumApplicationReviewStatus = async (
  applicationId,
  reviewStatus
) =>
  PremiumApplication.findOneAndUpdate(
    {
      _id: applicationId,
      applicationStatus: "SUBMITTED",
    },
    {
      $set: { reviewStatus },
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  ).lean();

const getEnquiryStats = async (program) => {
  const [stats] = await PremiumEnquiry.aggregate([
    {
      $match: {
        program,
      },
    },
    {
      $group: {
        _id: null,
        totalEnquiries: { $sum: 1 },
        pendingEnquiries: {
          $sum: {
            $cond: [{ $eq: ["$status", "PENDING"] }, 1, 0],
          },
        },
        resolvedEnquiries: {
          $sum: {
            $cond: [
              { $in: ["$status", ["RESOLVED", "CLOSED"]] },
              1,
              0,
            ],
          },
        },
      },
    },
  ]);

  return (
    stats || {
      totalEnquiries: 0,
      pendingEnquiries: 0,
      resolvedEnquiries: 0,
    }
  );
};

const findEnquiries = async (program, { page = 1, limit = 10, search, status, fromDate, toDate } = {}) => {
  const skip = (page - 1) * limit;

  const filter = {
    program,
  };

  if (status && status !== "All") {
    filter.status = status.toUpperCase();
  }

  if (search?.trim()) {
    const escaped = search.trim().replace(/[-[\]{}()*+?.,\\^$|#\s]/g, String.raw`\$&`);
    filter.$or = [
      { enquiryId: { $regex: escaped, $options: "i" } },
      { fullName: { $regex: escaped, $options: "i" } },
      { email: { $regex: escaped, $options: "i" } },
      { whatsappNumber: { $regex: escaped, $options: "i" } },
      { supportSubject: { $regex: escaped, $options: "i" } },
      { querySummary: { $regex: escaped, $options: "i" } },
    ];
  }

  if (fromDate || toDate) {
    filter.createdAt = {};
    if (fromDate) filter.createdAt.$gte = new Date(fromDate);
    if (toDate) {
      const endOfDay = new Date(toDate);
      endOfDay.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = endOfDay;
    }
  }

  const [enquiries, total] = await Promise.all([
    PremiumEnquiry.find(filter)
      .select(
        "enquiryId fullName email whatsappNumber supportSubject querySummary messageDescription status createdAt"
      )
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    PremiumEnquiry.countDocuments(filter),
  ]);

  return {
    enquiries,
    total,
  };
};

const findEnquiryById = async (program, enquiryId) => {
  return PremiumEnquiry.findOne({
    enquiryId,
    program,
  }).lean();
};

const updateEnquiryStatus = async (
  program,
  enquiryId,
  status
) => {
  return PremiumEnquiry.findOneAndUpdate(
    {
      enquiryId,
      program,
    },
    {
      $set: {
        status,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  ).lean();
};

const findAllEnquiriesForExport = async (program) => {
  return PremiumEnquiry.find({
    program,
  })
    .select(
      "enquiryId fullName email whatsappNumber supportSubject querySummary messageDescription status createdAt"
    )
    .sort({ createdAt: -1 })
    .lean();
};

/* Corporate Launchpad "Help & Enquiry" form submissions (their own collection). */

const LAUNCHPAD_HELP_FIELDS = "fullName email mobileNumber topic question status createdAt";

const findLaunchpadHelpEnquiries = async ({ limit = 100 } = {}) =>
  LaunchpadHelpEnquiry.find()
    .select(LAUNCHPAD_HELP_FIELDS)
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

const countLaunchpadHelpEnquiries = async () => LaunchpadHelpEnquiry.countDocuments();

const getLaunchpadHelpEnquiryStats = async () => {
  const [stats] = await LaunchpadHelpEnquiry.aggregate([
    {
      $group: {
        _id: null,
        totalEnquiries: { $sum: 1 },
        pendingEnquiries: {
          $sum: { $cond: [{ $in: ["$status", ["NEW", "IN_PROGRESS"]] }, 1, 0] },
        },
        resolvedEnquiries: {
          $sum: { $cond: [{ $in: ["$status", ["RESOLVED", "CLOSED"]] }, 1, 0] },
        },
      },
    },
  ]);
  return stats || { totalEnquiries: 0, pendingEnquiries: 0, resolvedEnquiries: 0 };
};

const findLaunchpadHelpEnquiryById = async (id) =>
  LaunchpadHelpEnquiry.findById(id).select(LAUNCHPAD_HELP_FIELDS).lean();

const updateLaunchpadHelpEnquiryStatus = async (id, status) =>
  LaunchpadHelpEnquiry.findByIdAndUpdate(
    id,
    { $set: { status } },
    { returnDocument: "after", runValidators: true }
  )
    .select(LAUNCHPAD_HELP_FIELDS)
    .lean();

export default {
  findStudentIdsByEmails,
  findPremiumApplications,
  findPremiumApplicationById,
  updatePremiumApplicationReviewStatus,
  getEnquiryStats,
  findEnquiries,
  findEnquiryById,
  updateEnquiryStatus,
  findAllEnquiriesForExport,
  findLaunchpadHelpEnquiries,
  countLaunchpadHelpEnquiries,
  getLaunchpadHelpEnquiryStats,
  findLaunchpadHelpEnquiryById,
  updateLaunchpadHelpEnquiryStatus,
};