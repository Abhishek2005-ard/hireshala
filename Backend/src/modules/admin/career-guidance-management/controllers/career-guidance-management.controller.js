import asyncHandler from "../../../../utils/asyncHandler.util.js";
import ApiResponse from "../../../../utils/apiResponse.util.js";
import {
  getAdminStatsService,
  getAllGuidanceRequestsService,
  getGuidanceRequestByIdService,
  updateGuidanceStatusService,
  createGuidanceRequestService,
} from "../services/career-guidance-management.service.js";
import { convertToCSV } from "../utils/career-guidance-management.utils.js";
import {
  getCareerSupportTicketsService,
  updateCareerSupportTicketStatusService,
} from "../services/career-support-tickets.service.js";
import { getCareerSupportEnrollmentsService } from "../services/career-support-enrollments.service.js";

export const getAdminStatsController = asyncHandler(async (req, res) => {
  const stats = await getAdminStatsService();
  res.json(new ApiResponse(200, stats, "Admin stats fetched successfully"));
});

export const getAllGuidanceRequestsController = asyncHandler(async (req, res) => {
  const query = req.validatedQuery || req.query;
  const result = await getAllGuidanceRequestsService(query);
  res.json(new ApiResponse(200, result, "Guidance requests fetched successfully"));
});

export const getGuidanceRequestByIdController = asyncHandler(async (req, res) => {
  const { id } = req.validatedParams;
  const request = await getGuidanceRequestByIdService(id);
  res.json(new ApiResponse(200, request, "Guidance request details fetched successfully"));
});

export const createGuidanceRequestController = asyncHandler(async (req, res) => {
  const request = await createGuidanceRequestService(req.validatedBody || req.body);
  res.status(201).json(new ApiResponse(201, request, "Guidance request created successfully"));
});

export const updateGuidanceStatusController = asyncHandler(async (req, res) => {
  const { id } = req.validatedParams;
  const { bookingStatus } = req.validatedBody;
  const updatedRequest = await updateGuidanceStatusService(id, bookingStatus);
  res.json(new ApiResponse(200, updatedRequest, "Guidance request status updated successfully"));
});

export const exportGuidanceRequestsController = asyncHandler(async (req, res) => {
  const query = { ...(req.validatedQuery || req.query), page: 1, limit: 1000000 };
  const { data } = await getAllGuidanceRequestsService(query);
  const csv = convertToCSV(data);

  res.setHeader("Content-Type", "text/csv");
  res.attachment(`career-guidance-${Date.now()}.csv`);
  return res.status(200).send(csv);
});

export const getCareerSupportEnrollmentsController = asyncHandler(async (req, res) => {
  const result = await getCareerSupportEnrollmentsService();
  res.json(new ApiResponse(200, result, "Career support enrollments fetched successfully"));
});

export const getCareerSupportTicketsController = asyncHandler(async (req, res) => {
  const result = await getCareerSupportTicketsService();
  res.json(new ApiResponse(200, result, "Career support tickets fetched successfully"));
});

export const updateCareerSupportTicketStatusController = asyncHandler(async (req, res) => {
  const { ticketId } = req.validatedParams;
  const { status } = req.validatedBody;
  const ticket = await updateCareerSupportTicketStatusService(ticketId, status);
  res.json(new ApiResponse(200, ticket, "Career support ticket updated successfully"));
});

export default {
  getAdminStatsController,
  getAllGuidanceRequestsController,
  getGuidanceRequestByIdController,
  updateGuidanceStatusController,
  exportGuidanceRequestsController,
};
