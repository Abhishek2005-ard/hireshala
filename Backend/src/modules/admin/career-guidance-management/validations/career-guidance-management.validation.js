import { z } from "zod";
import mongoose from "mongoose";
import ApiError from "../../../../utils/apiError.util.js";
import { BOOKING_STATUSES } from "../../../career-guidance/models/career-guidance.model.js";
import { strictIntQuery } from "../../../../utils/validation.util.js";

const emptyStringToUndefined = (value) => {
  if (typeof value === "string" && value.trim() === "") return undefined;
  return value;
};

const optionalText = (fieldName, max = 100) => z.preprocess(
  emptyStringToUndefined,
  z.string().trim().min(1, `${fieldName} cannot be empty`).max(max, `${fieldName} cannot exceed ${max} characters`).optional()
);

const normalizeEnum = (value) => {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed === "" ? undefined : trimmed.replace(/[\s-]+/g, "_").toUpperCase();
  }
  return value;
};

const objectIdSchema = z.string().refine((value) => mongoose.Types.ObjectId.isValid(value), {
  message: "Invalid ObjectId",
});

const guidanceQuerySchema = z.object({
  page: strictIntQuery("Page", { defaultValue: 1, min: 1, max: 100000 }),
  limit: strictIntQuery("Limit", { defaultValue: 10, min: 1, max: 100 }),
  search: optionalText("Search", 100),
  status: z.preprocess(normalizeEnum, z.enum(Object.values(BOOKING_STATUSES)).optional()),
  startDate: optionalText("startDate", 30),
  endDate: optionalText("endDate", 30),
}).strict();

const guidanceIdSchema = z.object({
  id: objectIdSchema,
});

const updateGuidanceStatusSchema = z.object({
  bookingStatus: z.preprocess(normalizeEnum, z.enum(Object.values(BOOKING_STATUSES))),
});

const ticketParamsSchema = z.object({
  ticketId: objectIdSchema,
});

// The admin screen's two states for a ticket.
const ticketStatusBodySchema = z.object({
  status: z.enum(["Pending", "Closed"], { message: "Status must be Pending or Closed" }),
});

const parseRequestPart = (schema, key) => (req, res, next) => {
  const result = schema.safeParse(req[key]);

  if (!result.success) {
    const errors = result.error.issues.map((issue) => issue.message);
    return next(new ApiError(400, "Validation failed", errors));
  }

  if (key === "query") req.validatedQuery = result.data;
  else if (key === "params") req.validatedParams = result.data;
  else if (key === "body") req.validatedBody = result.data;
  else req[key] = result.data;

  next();
};

export const validateGuidanceQuery = parseRequestPart(guidanceQuerySchema, "query");
export const validateGuidanceParams = parseRequestPart(guidanceIdSchema, "params");
export const validateGuidanceBody = parseRequestPart(updateGuidanceStatusSchema, "body");
export const validateTicketParams = parseRequestPart(ticketParamsSchema, "params");
export const validateTicketStatusBody = parseRequestPart(ticketStatusBodySchema, "body");
