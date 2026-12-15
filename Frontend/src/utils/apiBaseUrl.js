const DEFAULT_DEV_API_URL = "http://localhost:5000/api/v1";

const stripTrailingSlashes = (value) => {
  let result = String(value || "");
  while (result.endsWith("/")) {
    result = result.slice(0, -1);
  }
  return result;
};

/**
 * Resolves the API base URL.
 * On deployed HTTPS origins (e.g. hireshala.com on Vercel), rewrites cross-origin
 * Render URLs to same-origin `/api/v1` so HttpOnly auth/refresh cookies remain
 * first-party and are not blocked on page reload.
 */
export const resolveApiBaseUrl = (
  configuredUrl = import.meta.env.VITE_BASE_URL,
  loc = typeof window !== "undefined" ? window.location : undefined
) => {
  const raw = stripTrailingSlashes(configuredUrl || DEFAULT_DEV_API_URL);

  if (
    loc?.hostname &&
    !/^(localhost|127\.0\.0\.1)$/i.test(loc.hostname) &&
    /^https?:\/\//i.test(raw)
  ) {
    try {
      const parsed = new URL(raw);
      if (parsed.hostname !== loc.hostname) {
        return stripTrailingSlashes(parsed.pathname || "/api/v1") || "/api/v1";
      }
    } catch {
      // Keep raw value if URL parsing fails
    }
  }

  return raw;
};
