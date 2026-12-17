import Ticket from "../../../recruiter/models/ticket.model.js";
import ApiError from "../../../../utils/apiError.util.js";
import { escapeSearchTerm } from "../../../../utils/regex.util.js";

const RECRUITER_POPULATE = {
  path: "recruiterId",
  select: "firstName lastName personalEmail contactNumber designation companyName userId",
  populate: { path: "userId", select: "email" },
};

export const getTicketsService = async ({ search, status, category, page = 1, limit = 10 }) => {
  const query = {};

  const escaped = escapeSearchTerm(search);
  if (escaped) {
    query.$or = [
      { ticketNumber: { $regex: escaped, $options: "i" } },
      { subject: { $regex: escaped, $options: "i" } },
      { description: { $regex: escaped, $options: "i" } },
    ];
  }

  if (status) {
    query.status = status.toUpperCase();
  }

  if (category) {
    query.category = category.toUpperCase();
  }

  const skip = (Number(page) - 1) * Number(limit);

  const [tickets, totalRecords] = await Promise.all([
    Ticket.find(query)
      .populate(RECRUITER_POPULATE)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .lean(),
    Ticket.countDocuments(query),
  ]);

  const totalPages = Math.ceil(totalRecords / Number(limit)) || 1;

  return {
    tickets,
    pagination: {
      currentPage: Number(page),
      limit: Number(limit),
      totalRecords,
      totalPages,
    },
  };
};

export const getTicketByIdService = async (id) => {
  const ticket = await Ticket.findById(id)
    .populate(RECRUITER_POPULATE)
    .lean();

  if (!ticket) {
    throw new ApiError(404, "Ticket not found");
  }

  return ticket;
};

export const replyToTicketService = async (id, { message, adminId }) => {
  if (!message || !message.trim()) {
    throw new ApiError(400, "Reply message cannot be empty");
  }

  const ticket = await Ticket.findById(id);
  if (!ticket) {
    throw new ApiError(404, "Ticket not found");
  }

  const replyEntry = {
    sender: adminId,
    senderRole: "ADMIN",
    message: message.trim(),
    createdAt: new Date(),
  };

  const activityLog = {
    action: "ADMIN_REPLIED",
    performedBy: adminId,
    performedByRole: "ADMIN",
    createdAt: new Date(),
  };

  ticket.replies = ticket.replies || [];
  ticket.replies.push(replyEntry);
  ticket.activityLogs = ticket.activityLogs || [];
  ticket.activityLogs.push(activityLog);
  ticket.lastUpdatedBy = "ADMIN";

  await ticket.save();

  return ticket;
};

export const updateTicketStatusService = async (id, { status, adminId }) => {
  const normalizedStatus = status ? status.trim().toUpperCase() : null;
  const allowedStatuses = ["OPEN", "PENDING", "RESOLVED", "CLOSED"];

  if (!normalizedStatus || !allowedStatuses.includes(normalizedStatus)) {
    throw new ApiError(400, `Invalid status. Must be one of: ${allowedStatuses.join(", ")}`);
  }

  const ticket = await Ticket.findById(id);
  if (!ticket) {
    throw new ApiError(404, "Ticket not found");
  }

  ticket.status = normalizedStatus;
  ticket.lastUpdatedBy = "ADMIN";
  ticket.activityLogs = ticket.activityLogs || [];
  ticket.activityLogs.push({
    action: `STATUS_CHANGED_TO_${normalizedStatus}`,
    performedBy: adminId,
    performedByRole: "ADMIN",
    createdAt: new Date(),
  });

  await ticket.save();

  return ticket;
};

export const getSupportStatsService = async () => {
  const breakdown = await Ticket.aggregate([
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);

  const stats = {
    total: 0,
    open: 0,
    pending: 0,
    resolved: 0,
    closed: 0,
  };

  breakdown.forEach((b) => {
    stats.total += b.count;
    const key = (b._id || "").toLowerCase();
    if (key in stats) {
      stats[key] = b.count;
    }
  });

  return stats;
};
