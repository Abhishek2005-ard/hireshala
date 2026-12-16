const HTML_ENTITIES = Object.freeze({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
});

/**
 * Escape untrusted text before inserting into HTML body text or quoted HTML attributes.
 */
export const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (char) => HTML_ENTITIES[char]);

/**
 * Remove CR/LF control sequences from values placed in email headers/subjects.
 */
export const stripHeaderNewlines = (value) =>
  String(value ?? "")
    .replace(/[\r\n\u0000-\u001F\u007F]+/g, " ")
    .trim();

/**
 * Validate an external URL for email <a href> attributes.
 * Allows only http: and https: protocols (no javascript:, data:, vbscript:, credentials, or //).
 */
export const safeEmailUrl = (url, fallback = "#") => {
  if (typeof url !== "string") return fallback;

  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 2048 || trimmed.startsWith("//")) {
    return fallback;
  }

  for (let i = 0; i < trimmed.length; i += 1) {
    const code = trimmed.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) {
      return fallback;
    }
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return fallback;
    }
    if (parsed.username || parsed.password) {
      return fallback;
    }
    return parsed.href;
  } catch {
    return fallback;
  }
};
