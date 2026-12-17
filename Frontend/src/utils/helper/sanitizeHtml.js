import DOMPurify from "dompurify";

const ALLOWED_TAGS = [
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "ul",
  "ol",
  "li",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "a",
  "span",
  "div",
  "blockquote",
  "code",
  "pre",
];

const ALLOWED_ATTR = ["href", "target", "rel", "class"];

const ALLOWED_URI_REGEXP = /^(?:(?:https?|mailto):|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i;

/**
 * Sanitizes HTML strings using DOMPurify with an explicit allowlist of tags,
 * attributes, and safe URI schemes to prevent Stored/Reflected XSS.
 */
export function sanitizeHtml(htmlOrText) {
  if (htmlOrText === null || htmlOrText === undefined) return "";
  const raw = typeof htmlOrText === "string" ? htmlOrText : String(htmlOrText);
  if (!raw.trim()) return "";

  return DOMPurify.sanitize(raw, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOWED_URI_REGEXP,
    ALLOW_DATA_ATTR: false,
  });
}
