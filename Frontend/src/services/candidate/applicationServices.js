import PrivateApi from "../../utils/privateApi";
import ApiResponseMessage from "../../utils/helper/apiResponseMessage";
import { uploadCandidateResume as uploadFileToCloudinary } from "./candidateServices";

async function createApplication(data) {
  try {
    const response = await PrivateApi.post("/applications", data);
    return ApiResponseMessage.success(response.data);
  } catch (err) {
    return ApiResponseMessage.err(err);
  }
}

async function getCandidateApplications(params) {
  try {
    const response = await PrivateApi.get(
      "/applications/candidate",
      params ? { params } : undefined
    );
    return ApiResponseMessage.success(response.data);
  } catch (error) {
    return ApiResponseMessage.err(error);
  }
}

async function getApplicationSummary() {
  try {
    const response = await PrivateApi.get("/applications/summary");
    return ApiResponseMessage.success(response.data);
  } catch (err) {
    return ApiResponseMessage.err(err);
  }
}

async function getApplicationById(applicationId) {
  try {
    const response = await PrivateApi.get(`/applications/${applicationId}`);
    return ApiResponseMessage.success(response.data);
  } catch (err) {
    return ApiResponseMessage.err(err);
  }
}

export {
  createApplication,
  getCandidateApplications,
  getApplicationSummary,
  getApplicationById,
  uploadFileToCloudinary,
};