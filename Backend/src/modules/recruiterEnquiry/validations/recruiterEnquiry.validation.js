import { z } from "zod";
import ApiError from "../../../utils/apiError.util.js";


/* -------------------------------------------------------------------------- */
/*                               Create Schema                                */
/* -------------------------------------------------------------------------- */
export const createRecruiterEnquirySchema = z
  .object({
  recruiterFullName: z
    .string()
    .trim()
    .min(3, "Recruiter full name must be at least 3 characters")
    .max(100, "Recruiter full name cannot exceed 100 characters"),

  designation: z
    .string()
    .trim()
    .min(2, "Designation must be at least 2 characters")
    .max(100, "Designation cannot exceed 100 characters"),

  companyName: z
    .string()
    .trim()
    .min(2, "Company name must be at least 2 characters")
    .max(150, "Company name cannot exceed 150 characters"),

  contactNumber: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Invalid contact number"),

  officialEmail: z
    .string()
    .trim()
    .max(254, "Official email cannot exceed 254 characters")
    .email("Invalid official email")
    .transform((value) => value.toLowerCase()),
}).strict();
/* -------------------------------------------------------------------------- */
/*                            Validation Middleware                           */
/* -------------------------------------------------------------------------- */

const parseRequestPart = (schema, key) => (req, res, next) => {
  const result = schema.safeParse(req[key]);

  if (!result.success) {
    const errors = result.error.issues.map((issue) => issue.message);

    return next(new ApiError(400, "Validation failed", errors));
  }

  switch (key) {
    case "body":
      req.validatedBody = result.data;
      break;

    case "params":
      req.validatedParams = result.data;
      break;

    case "query":
      req.validatedQuery = result.data;
      break;

    default:
      req[key] = result.data;
  }

  next();
};

/* -------------------------------------------------------------------------- */
/*                               Export Middleware                            */
/* -------------------------------------------------------------------------- */

export const validateCreateRecruiterEnquiry = parseRequestPart(
  createRecruiterEnquirySchema,
  "body",
);




