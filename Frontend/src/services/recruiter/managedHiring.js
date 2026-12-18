
import API from "../../utils/api";
import ApiResponseMessage from "../../utils/helper/apiResponseMessage";

const mapValues = (value, mapping) => {
  const values = Array.isArray(value)
    ? value
    : String(value || "")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

  return values.map((item) => mapping[item] || item);
};

export async function submitManagedHiring(payload) {
  try {
    const hiringTypeMap = {
      "Full-time": "FULL_TIME",
      Internship: "INTERNSHIP",
      Contract: "CONTRACT",
      "Part-time": "PART_TIME",
    };

    const candidateTypeMap = {
      Fresher: "FRESHER",
      Experienced: "EXPERIENCED",
      Both: "BOTH",
    };

    const jobLocationMap = {
      "On-site": "ONSITE",
      Remote: "REMOTE",
      Hybrid: "HYBRID",
    };

    const experienceMap = {
      "Fresher (0 Years)": "FRESHER",
      "1-2 Years": "1-2_YEARS",
      "2-5 Years": "2-5_YEARS",
      "5+ Years": "5_PLUS_YEARS",
    };

    const timelineMap = {
      "Immediate (Within 7 Days)": "WITHIN_7_DAYS",
      "Within 15 Days": "WITHIN_15_DAYS",
      "Within 30 Days": "WITHIN_30_DAYS",
      "More than 30 Days": "MORE_THAN_30_DAYS",
    };

    const website = (payload.companyWebsite || "").trim();
    const normalizedWebsite = /^https?:\/\//i.test(website)
      ? website
      : `https://${website}`;

    const formattedPayload = {
      ...payload,
      companyWebsite: normalizedWebsite,
      hiringType: mapValues(payload.hiringType, hiringTypeMap),
      candidateType: mapValues(payload.candidateType, candidateTypeMap),
      jobLocation: mapValues(payload.jobLocation, jobLocationMap),
      experienceRequired:
        experienceMap[payload.experienceRequired] ||
        payload.experienceRequired,
      expectedHiringTimeline:
        timelineMap[payload.expectedHiringTimeline] ||
        payload.expectedHiringTimeline,
    };

    const response = await API.post(
      "/managed-hiring",
      formattedPayload
    );

    return ApiResponseMessage.success(response.data);
  } catch (error) {
    console.error(
      "Error sending managed hiring request:",
      error.response?.data || error
    );

    return ApiResponseMessage.err(error);
  }
}
