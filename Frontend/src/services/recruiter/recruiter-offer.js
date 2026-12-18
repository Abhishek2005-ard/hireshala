import PrivateApi from "../../utils/privateApi";
import ApiResponseMessage from "../../utils/helper/apiResponseMessage";

export async function getRecruiterOffers(params = {}) {
  try {
    const response = await PrivateApi.get("/offers", { params });
    return ApiResponseMessage.success(response.data);
  } catch (error) {
    return ApiResponseMessage.err(error);
  }
}

export async function getRecruiterOfferStats() {
  try {
    const response = await PrivateApi.get("/offers/stats");
    return ApiResponseMessage.success(response.data);
  } catch (error) {
    return ApiResponseMessage.err(error);
  }
}

/**
 * Get recruiter offer detail
 * GET /api/v1/offers/{offerId}
 */
export async function getRecruiterOfferDetails(offerId) {
  try {
    const response = await PrivateApi.get(`/offers/${offerId}`);
    return ApiResponseMessage.success(response.data);
  } catch (error) {
    return ApiResponseMessage.err(error);
  }
}

/**
 * Create and optionally send an offer for a candidate
 * POST /api/v1/offers/candidates/{candidateId}/send
 */
export async function sendRecruiterOffer(candidateId, payload = {}) {
  try {
    const response = await PrivateApi.post(
      `/offers/candidates/${candidateId}/send`,
      payload
    );

    return ApiResponseMessage.success(response.data);
  } catch (error) {
    return ApiResponseMessage.err(error);
  }
}