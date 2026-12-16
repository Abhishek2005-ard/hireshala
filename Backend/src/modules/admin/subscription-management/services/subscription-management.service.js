import Subscription from "../models/subscription.model.js";
import ApiError from "../../../../utils/apiError.util.js";
import { escapeSearchTerm } from "../../../../utils/regex.util.js";

export const getAllSubscriptionsService = async ({
  search,
  status,
  planName,
  page = 1,
  limit = 10,
}) => {
  const query = {};

  const escaped = escapeSearchTerm(search);
  if (escaped) {
    query.$or = [
      { userName: { $regex: escaped, $options: "i" } },
      { userEmail: { $regex: escaped, $options: "i" } },
      { userMobile: { $regex: escaped, $options: "i" } },
      { uniqueId: { $regex: escaped, $options: "i" } },
      { planName: { $regex: escaped, $options: "i" } },
    ];
  }

  if (status && status !== "All") {
    query.status = status.toUpperCase();
  }

  if (planName && planName !== "All") {
    query.planName = planName;
  }

  const skip = (Number(page) - 1) * Number(limit);

  const [subscriptions, totalRecords] = await Promise.all([
    Subscription.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .lean(),
    Subscription.countDocuments(query),
  ]);

  const totalPages = Math.ceil(totalRecords / Number(limit)) || 1;

  return {
    subscriptions,
    pagination: {
      currentPage: Number(page),
      limit: Number(limit),
      totalRecords,
      totalPages,
    },
  };
};

export const getSubscriptionByIdService = async (id) => {
  const subscription = await Subscription.findById(id).lean();
  if (!subscription) {
    throw new ApiError(404, "Subscription not found");
  }
  return subscription;
};

export const createSubscriptionService = async (data) => {
  if (!data.expiryDate && data.planDuration) {
    const now = new Date(data.startDate || Date.now());
    if (data.planDuration.includes("1 Year") || data.planDuration.includes("12 Month")) {
      now.setFullYear(now.getFullYear() + 1);
    } else if (data.planDuration.includes("6 Month")) {
      now.setMonth(now.getMonth() + 6);
    } else if (data.planDuration.includes("3 Month")) {
      now.setMonth(now.getMonth() + 3);
    } else {
      now.setMonth(now.getMonth() + 1);
    }
    data.expiryDate = now;
  } else if (!data.expiryDate) {
    const now = new Date();
    now.setMonth(now.getMonth() + 1);
    data.expiryDate = now;
  }

  return await Subscription.create(data);
};

export const updateSubscriptionService = async (id, data) => {
  const allowedFields = [
    "userName", "userEmail", "userMobile", "planName", "planDuration",
    "price", "currency", "startDate", "expiryDate", "status",
    "assignedMentor", "goals", "college", "branch", "degree", "yearOfPassing",
  ];
  const sanitized = {};
  for (const field of allowedFields) {
    if (data[field] !== undefined) {
      sanitized[field] = data[field];
    }
  }

  const subscription = await Subscription.findByIdAndUpdate(
    id,
    { $set: sanitized },
    { new: true, runValidators: true }
  );

  if (!subscription) {
    throw new ApiError(404, "Subscription not found");
  }

  return subscription;
};

export const deleteSubscriptionService = async (id) => {
  const subscription = await Subscription.findByIdAndDelete(id);
  if (!subscription) {
    throw new ApiError(404, "Subscription not found");
  }
  return subscription;
};

export const getSubscriptionStatsService = async () => {
  const [total, active, expired, cancelled] = await Promise.all([
    Subscription.countDocuments(),
    Subscription.countDocuments({ status: "ACTIVE" }),
    Subscription.countDocuments({ status: "EXPIRED" }),
    Subscription.countDocuments({ status: "CANCELLED" }),
  ]);

  return {
    total,
    active,
    expired,
    cancelled,
  };
};
