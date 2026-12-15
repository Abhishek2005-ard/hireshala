import apiClient from "../../utils/privateApi";

/**
 * Create Razorpay order for the Premium Internship Program.
 * The backend determines the configured program fee. The profile and candidate
 * type the student chose are sent along only so the admin can see them.
 */
export const createInternshipProgramPaymentOrder = async ({ profile, candidateType } = {}) => {
  return apiClient.post(
    "/premium/internship-program/payment/order",
    {
      profile: profile || undefined,
      candidateType: candidateType || undefined,
    }
  );
};

/**
 * Verify Razorpay payment for the Premium Internship Program.
 */
export const verifyInternshipProgramPayment = async ({
  razorpay_order_id,
  razorpay_payment_id,
  razorpay_signature,
}) => {
  if (
    !razorpay_order_id ||
    !razorpay_payment_id ||
    !razorpay_signature
  ) {
    throw new Error("Incomplete Razorpay payment information.");
  }

  return apiClient.post(
    "/premium/internship-program/payment/verify",
    {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    }
  );
};

export const getInternshipProgramStatus = async () => {
  return apiClient.get("/premium/internship-program/status");
};
