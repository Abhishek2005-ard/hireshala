import mongoose from "mongoose";

export const parseValidDurationDays = (value) => {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    typeof value === "boolean"
  ) {
    return null;
  }
  const numeric = Number(value);
  return Number.isInteger(numeric) && numeric >= 1 ? numeric : null;
};

const internshipEnrollmentSchema = new mongoose.Schema(
  {
    candidateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Candidate",
      required: [true, "Candidate ID is required"],
      unique: true,
      index: true,
    },
    status: {
      type: String,
      enum: [
        "PENDING",
        "SELECTED",
        "REFUND",
        "ONGOING",
        "RUNNING",
        "COMPLETED",
      ],
      default: "PENDING",
      index: true,
    },
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PremiumApplication",
      default: null,
    },
    timeCycle: {
      type: Number,
      default: 0, // Number of days (e.g. 25 representing "25 Days")
    },
    enrolledDurationDays: {
      type: Number,
      min: 1,
      default: null,
      validate: {
        validator: (value) =>
          value === null || parseValidDurationDays(value) !== null,
        message: "Enrolled duration days must be a whole number",
      },
    },
    internshipId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Internship",
      default: null,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

const InternshipEnrollment = mongoose.model(
  "InternshipEnrollment",
  internshipEnrollmentSchema
);

export default InternshipEnrollment;
