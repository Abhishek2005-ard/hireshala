import { describe, it, expect } from "vitest";
import { sanitizeHtml } from "../sanitizeHtml";
import { cleanText } from "../detailsDataHelper";

describe("F-07: sanitizeHtml & cleanText XSS protection", () => {
  it("strips <script>, <iframe>, <svg onload>, and <img onerror> payloads", () => {
    const dirty = [
      '<p>Hello</p>',
      '<script>alert("xss")</script>',
      '<iframe src="https://evil.com"></iframe>',
      '<img src="x" onerror="alert(1)" />',
      '<svg onload="alert(2)"><circle /></svg>',
      '<div onclick="alert(3)">Click</div>',
    ].join("");

    const result = sanitizeHtml(dirty);

    expect(result).toContain("<p>Hello</p>");
    expect(result).toContain("<div>Click</div>");
    expect(result).not.toMatch(/<script/i);
    expect(result).not.toMatch(/<iframe/i);
    expect(result).not.toMatch(/<svg/i);
    expect(result).not.toMatch(/onerror/i);
    expect(result).not.toMatch(/onload/i);
    expect(result).not.toMatch(/onclick/i);
  });

  it("blocks javascript: and data: URI schemes in anchor tags while allowing https/mailto", () => {
    const dirty =
      '<a href="javascript:alert(1)">Bad</a>' +
      '<a href="data:text/html,<script>alert(1)</script>">Bad2</a>' +
      '<a href="https://hireshala.com" target="_blank" rel="noopener noreferrer">Good</a>' +
      '<a href="mailto:hr@hireshala.com">Email</a>';

    const result = sanitizeHtml(dirty);

    expect(result).not.toMatch(/javascript:/i);
    expect(result).not.toMatch(/data:text\/html/i);
    expect(result).toContain('href="https://hireshala.com"');
    expect(result).toContain('href="mailto:hr@hireshala.com"');
  });

  it("preserves safe rich-text formatting tags", () => {
    const safe =
      "<h2>Role</h2><p><strong>React</strong> &amp; <em>Node.js</em></p><ul><li>API design</li></ul>";

    expect(sanitizeHtml(safe)).toBe(safe);
  });

  it("cleanText delegates to sanitizeHtml and normalizes empty TipTap markup", () => {
    expect(cleanText("")).toBe("");
    expect(cleanText("<p></p>")).toBe("");
    expect(cleanText("<p><br></p>")).toBe("");

    const cleaned = cleanText('<p>Role</p><img src=x onerror="alert(1)">');
    expect(cleaned).toContain("<p>Role</p>");
    expect(cleaned).not.toMatch(/onerror/i);
  });
});
