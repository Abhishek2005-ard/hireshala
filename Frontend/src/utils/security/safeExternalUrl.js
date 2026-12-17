const MAX_EXTERNAL_URL_LENGTH = 2048;
const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);

const hasControlOrWhitespace = (str) => {
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    if (code <= 32 || code === 127) {
      return true;
    }
  }
  return false;
};

/**
 * Validates and normalizes an untrusted external URL so only explicit http/https
 * destinations without embedded credentials or control characters are permitted.
 *
 * @param {unknown} value
 * @returns {string | null}
 */
export function safeExternalUrl(value) {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed || trimmed.length > MAX_EXTERNAL_URL_LENGTH) {
    return null;
  }

  // Reject control characters (including tabs/newlines inside schemes that URL() strips)
  // and internal spaces before parsing.
  if (hasControlOrWhitespace(trimmed)) {
    return null;
  }

  // Reject protocol-relative and backslash-prefixed inputs early.
  if (trimmed.startsWith("//") || trimmed.startsWith("\\\\")) {
    return null;
  }

  // Require an explicit hierarchical http:// or https:// scheme (case-insensitive)
  // so scheme-relative "https:example.com" or non-http schemes cannot slip through.
  const lower = trimmed.toLowerCase();
  if (!lower.startsWith("http://") && !lower.startsWith("https://")) {
    return null;
  }

  const afterScheme = trimmed.slice(trimmed.indexOf("://") + 3);
  const authority = afterScheme.split(/[/?#]/)[0];
  if (!authority || authority.includes("@") || authority.includes("\\")) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);

    if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
      return null;
    }

    if (parsed.username || parsed.password || !parsed.hostname) {
      return null;
    }

    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Safely opens a validated external http/https URL in a new tab with noopener,noreferrer.
 *
 * @param {unknown} value
 * @returns {boolean}
 */
export function openSafeExternalUrl(value) {
  const safeUrl = safeExternalUrl(value);
  if (!safeUrl || typeof window === "undefined" || typeof window.open !== "function") {
    return false;
  }

  const openedWindow = window.open(safeUrl, "_blank", "noopener,noreferrer");
  if (openedWindow) {
    openedWindow.opener = null;
  }
  return true;
}

export default safeExternalUrl;
