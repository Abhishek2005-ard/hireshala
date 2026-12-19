import Razorpay from "razorpay";

import env from "../../../config/env.config.js";

import CareerGuidance, { BOOKING_STATUSES, PAYMENT_STATUSES } from "../models/career-guidance.model.js";
import PricingModel, { PRICING_KEYS } from "../../admin/content-management/models/pricing-model.model.js";
import paymentSchema from '../../payment/models/payment.model.js'

// const razorpay = new Razorpay({
//   key_id: env.RAZORPAY_KEY_ID,
//   key_secret: env.RAZORPAY_KEY_SECRET,
// });

const createConsultationDetails = async (payload) => {
  return await CareerGuidance.findOneAndUpdate(
    { candidateId: payload.candidateId },
    { $set: payload },
    { new: true, upsert: true, runValidators: true }
  );
};

const getConsultationDetailsById = async (id, candidateId) => {
  return await CareerGuidance.findOne({ _id: id, candidateId });
};

const getCareerGuidancePricing = async () => {
  return await PricingModel.findOne({
    key: PRICING_KEYS.CAREER_GUIDANCE,
  }).lean();
};

const updateConsultationPlan = async (consultationId, candidateId, plan) => {
  return await CareerGuidance.findOneAndUpdate(
    { _id: consultationId, candidateId },
    { $set: plan },
    { new: true, runValidators: true },
  );
};

// const createPaymentOrder = async (options) => {
//   return await razorpay.orders.create(options);
// };

const createPaymentOrder = async (
  userId,
  amount,
  currency,
  moduleType,
  referenceId
) => {
  return await paymentSchema.create({
    userId,
    amount,
    currency,
    moduleType,
    referenceId,
    paymentStatus: "PENDING",
  });
};

const updatePaymentStatus = async (consultationId, updateData) => {
  return await CareerGuidance.findByIdAndUpdate(
    consultationId,
    updateData,
    { new: true }
  );
};

const getConsultationById = async (consultationId) => {
  return await CareerGuidance.findById(consultationId);
};

const getBookingStatus = async (consultationId, candidateId) => {
  return await CareerGuidance.findOne({ _id: consultationId, candidateId }).select(
    "fullName paymentStatus bookingStatus paymentDate razorpayOrderId razorpayPaymentId"
  );
};

const getBookingTimeline = async (consultationId, candidateId) => {
  return await CareerGuidance.findOne({ _id: consultationId, candidateId });
};

const getMyBooking = async (candidateId) => {
  return await CareerGuidance.findOne({ candidateId });
};

const addTicket = async (consultationId, ticket) => {
  return await CareerGuidance.findOneAndUpdate(
    {
      _id: consultationId,
      paymentStatus: PAYMENT_STATUSES.SUCCESS,
      tickets: { $not: { $elemMatch: { status: "In Progress" } } },
    },
    { $push: { tickets: ticket } },
    { new: true, runValidators: true },
  );
};

const updateBookingStatus = async (
  consultationId,
  bookingStatus
) => {
  return await CareerGuidance.findByIdAndUpdate(
    consultationId,
    { bookingStatus },
    { new: true }
  );
};


const getDashboardStatistics = async () => {
  const [
    totalConsultations,
    successfulPayments,
    pendingPayments,
    pending,
    onHold,
    completed,
  ] = await Promise.all([
    CareerGuidance.countDocuments(),
    CareerGuidance.countDocuments({
      paymentStatus: PAYMENT_STATUSES.SUCCESS,
    }),
    CareerGuidance.countDocuments({
      paymentStatus: PAYMENT_STATUSES.PENDING,
    }),
    CareerGuidance.countDocuments({
      bookingStatus: BOOKING_STATUSES.PENDING,
    }),
    CareerGuidance.countDocuments({
      bookingStatus: BOOKING_STATUSES.ON_HOLD,
    }),
    CareerGuidance.countDocuments({
      bookingStatus: BOOKING_STATUSES.COMPLETED,
    }),
  ]);

  return {
    totalConsultations,
    successfulPayments,
    pendingPayments,
    pending,
    onHold,
    completed,
  };
};

export default {
  createConsultationDetails,
  getConsultationDetailsById,
  getCareerGuidancePricing,
  updateConsultationPlan,
  createPaymentOrder,
  updatePaymentStatus,
  getConsultationById,
  getBookingStatus,
  getBookingTimeline,
  getMyBooking,
  addTicket,
  updateBookingStatus,
  getDashboardStatistics,
};
