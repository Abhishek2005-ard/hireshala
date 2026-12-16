const DEFAULT_DEV_API_URL = "http://localhost:5000/api/v1";

const stripTrailingSlashes = (value) => {
  let result = String(value || "");
  while (result.endsWith("/")) {
    result = result.slice(0, -1);
  }
  return result;
};

/**
 * Resolves the API base URL without trailing slashes.
 * Production builds point directly to the same-site API subdomain
 * (e.g. https://api.hireshala.com/api/v1) rather than relative /api/v1,
 * because the frontend nginx container serves only static assets.
 */
export const resolveApiBaseUrl = (
  configuredUrl = import.meta.env.VITE_BASE_URL,
) => stripTrailingSlashes(configuredUrl || DEFAULT_DEV_API_URL);
