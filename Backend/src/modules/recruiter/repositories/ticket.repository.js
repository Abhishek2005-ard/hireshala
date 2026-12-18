 import crypto from "node:crypto";
import mongoose from "mongoose";
import Ticket from "../models/ticket.model.js";
import { escapeSearchTerm } from "../../../utils/regex.util.js";

/**
 * Generate next ticket number
 */
const generateTicketNumber = () => {
  const timestamp = Date.now()
    .toString()
    .slice(-6);

  const random = crypto.randomInt(100, 999);

  return `TKT-${timestamp}-${random}`;
};

/**
 * Escape regex special characters
 */
const escapeRegex = (value) => escapeSearchTerm(value);

/**
 * Validate ticket number format
 */
const isValidTicketNumber = (ticketNumber) => {
  return /^TKT-\d{6}-\d{3}$/.test(ticketNumber);
};

/**
 * Create recruiter ticket
 */
export const createTicket = async (data, retry = 0) => {
  try {
    const ticketNumber = generateTicketNumber();

    return await Ticket.create({
      ...data,

      ticketNumber,

      activityLogs: [
        {
          action: "TICKET_CREATED",
          performedBy: data.recruiterId,
          performedByRole: "RECRUITER",
        },
      ],
    });

  } catch (error) {

    if (error.code === 11000 && retry < 3) {
      return createTicket(data, retry + 1);
    }

    throw error;
  }
};


/**
 * Find all tickets of a recruiter
 */
export const findTicketsByRecruiterId = async (
  recruiterId,
  {
    search,
    status,
    page = 1,
    limit = 10,
  }
) => {

  const currentPage = Math.max(Number(page) || 1, 1);
  const currentLimit = Math.min(Math.max(Number(limit) || 10, 1), 100);

  const skip = (currentPage - 1) * currentLimit;


  let query = Ticket.find()
    .where("recruiterId")
    .equals(recruiterId);


  if (status) {

    const allowedStatuses = [
      "OPEN",
      "PENDING",
      "RESOLVED",
      "CLOSED",
    ];


    if (allowedStatuses.includes(status)) {
      query = query
        .where("status")
        .equals(status);
    }
  }


  if (search) {

    const safeSearch = escapeRegex(
      String(search).trim()
    );


    query = query.or([
      {
        ticketNumber: {
          $regex: safeSearch,
          $options: "i",
        },
      },
      {
        subject: {
          $regex: safeSearch,
          $options: "i",
        },
      },
      {
        category: {
          $regex: safeSearch,
          $options: "i",
        },
      },
    ]);
  }


  const tickets = await query
    .sort({
      createdAt: -1,
    })
    .skip(skip)
    .limit(currentLimit);



  let countQuery = Ticket.find()
    .where("recruiterId")
    .equals(recruiterId);


  if (status) {

    const allowedStatuses = [
      "OPEN",
      "PENDING",
      "RESOLVED",
      "CLOSED",
    ];


    if (allowedStatuses.includes(status)) {
      countQuery = countQuery
        .where("status")
        .equals(status);
    }
  }


  const total = await countQuery.countDocuments();


  return {

    tickets,

    pagination: {
      total,
      page: currentPage,
      limit: currentLimit,
      totalPages: Math.ceil(total / currentLimit),
    },

  };
};


/**
 * Find one ticket belonging to recruiter
 */
export const findTicketByNumber = async (
  ticketNumber,
  recruiterId
) => {

  const sanitizedTicketNumber = String(ticketNumber).trim();

  const sanitizedRecruiterId = String(recruiterId).trim();


  if (!isValidTicketNumber(sanitizedTicketNumber)) {
    throw new Error("Invalid ticket number");
  }


  if (!mongoose.Types.ObjectId.isValid(sanitizedRecruiterId)) {
    throw new Error("Invalid recruiter ID");
  }


  const ticket = await Ticket.findOne()
    .where("ticketNumber")
    .equals(sanitizedTicketNumber)
    .where("recruiterId")
    .equals(sanitizedRecruiterId);


  return ticket;
};


/**
 * Get ticket stats for recruiter communication log dashboard
 */
export const getTicketStatsByRecruiterId = async (
  recruiterId
) => {

  const total = await Ticket.countDocuments({
    recruiterId,
  });


  const open = await Ticket.countDocuments({
    recruiterId,
    status: "OPEN",
  });


  const resolved = await Ticket.countDocuments({
    recruiterId,
    status: "RESOLVED",
  });


  const pending = await Ticket.countDocuments({
    recruiterId,
    status: "PENDING",
  });


  return {
    total,
    open,
    resolved,
    pending,
  };
};