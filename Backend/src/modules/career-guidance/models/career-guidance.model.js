import mongoose from "mongoose";

export const BOOKING_STATUSES = Object.freeze({
  PENDING: "PENDING",
  ON_HOLD: "ON_HOLD",
  COMPLETED: "COMPLETED",
});

export const PAYMENT_STATUSES = Object.freeze({
  PENDING: "PENDING",
  SUCCESS: "SUCCESS",
  FAILED: "FAILED",
});

const careerGuidanceSchema = new mongoose.Schema(
  {   
     candidateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Candidate",
      required: true,
      unique: true,
      index: true,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
    },

    mobileNumber: {
      type: String,
      required: true,
      trim: true,
    },

    emailAddress: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    goalsAndChallenges: {
      type: String,
      required: true,
      maxlength: 500,
    },

    paymentStatus: {
      type: String,
      enum: Object.values(PAYMENT_STATUSES),
      default: PAYMENT_STATUSES.PENDING,
    },

    // Razorpay Details
    razorpayOrderId: {
      type: String,
      default: null,
    },

    razorpayPaymentId: {
      type: String,
      default: null,
    },

    paymentDate: {
      type: Date,
      default: null,
    },

    bookingStatus: {
      type: String,
      enum: Object.values(BOOKING_STATUSES),
      default: BOOKING_STATUSES.PENDING,
    },

    bookingDate: {
      type: String,
      default: null,
    },

    scheduledTime: {
      type: String,
      default: null,
    },

    callingDate: {
      type: Date,
      default: null,
    },

    planName: {
      type: String,
      default: "3 Months",
    },

    planId: {
      type: String,
      default: null,
    },

    planPrice: {
      type: Number,
      default: 599,
    },

    planDuration: {
      type: String,
      default: "3 Months",
    },

    totalSessions: {
      type: Number,
      default: 5,
    },

    tickets: [
      {
        ticketId: { type: String, required: true },
        status: { type: String, default: "In Progress" },
        topic: { type: String, required: true },
        raisedDate: { type: String, default: null },
        availability: { type: String, default: null },
        summary: { type: String, default: "" },
        completedAt: { type: Date, default: null },
      },
    ],
  },
  {
    timestamps: true,
  }
);

careerGuidanceSchema.index({ paymentStatus: 1, createdAt: -1 });
careerGuidanceSchema.index({ bookingStatus: 1 });
careerGuidanceSchema.index({ "tickets._id": 1 });

export default mongoose.model(
  "CareerGuidance",
  careerGuidanceSchema
);