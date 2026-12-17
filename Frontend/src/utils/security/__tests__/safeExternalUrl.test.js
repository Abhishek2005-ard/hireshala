import { describe, it, expect, vi, afterEach } from "vitest";
import { safeExternalUrl, openSafeExternalUrl } from "../safeExternalUrl";

describe("safeExternalUrl (F-21)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("accepts valid http and https URLs with paths, queries, fragments, and mixed-case schemes", () => {
    expect(safeExternalUrl("https://example.com")).toBe("https://example.com/");
    expect(safeExternalUrl("http://example.com")).toBe("http://example.com/");
    expect(safeExternalUrl("  HTTPS://Example.COM/jobs?q=dev&page=2#details  ")).toBe(
      "https://example.com/jobs?q=dev&page=2#details"
    );
    expect(safeExternalUrl("https://www.linkedin.com/in/harleen-keswani-17636b220/")).toBe(
      "https://www.linkedin.com/in/harleen-keswani-17636b220/"
    );
    expect(safeExternalUrl("https://www.instagram.com/hireshala.india/")).toBe(
      "https://www.instagram.com/hireshala.india/"
    );
  });

  it("rejects dangerous schemes including javascript, data, vbscript, file, blob, and mixed-case variants", () => {
    const dangerousInputs = [
      "javascript:alert(1)",
      "JAVASCRIPT:alert(1)",
      "JaVaScRiPt:alert(document.cookie)",
      "data:text/html,<script>alert(1)</script>",
      "DATA:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==",
      "vbscript:msgbox(1)",
      "VbScRiPt:alert(1)",
      "file:///etc/passwd",
      "FILE:///C:/Windows/System32/drivers/etc/hosts",
      "blob:https://example.com/550e8400-e29b-41d4-a716-446655440000",
      "mailto:test@example.com",
      "tel:+911234567890",
    ];

    for (const input of dangerousInputs) {
      expect(safeExternalUrl(input), `Expected null for ${input}`).toBeNull();
    }
  });

  it("rejects protocol-relative URLs, empty/whitespace, malformed URLs, and non-string values", () => {
    const invalidInputs = [
      "//evil.example",
      "//evil.example/path",
      "\\\\evil.example\\share",
      "",
      "   ",
      "\t\n",
      "not a valid url",
      "example.com",
      "https://",
      "http://[invalid-ipv6",
      "/relative/internal/path",
      "#",
      null,
      undefined,
      123,
      {},
      [],
      true,
    ];

    for (const input of invalidInputs) {
      expect(safeExternalUrl(input), `Expected null for ${String(input)}`).toBeNull();
    }
  });

  it("rejects URLs with embedded credentials, excess length, control characters, and obfuscations", () => {
    const obfuscatedOrUnsafe = [
      "https://user:pass@example.com/path",
      "https://admin@example.com",
      "https://@example.com/path",
      `https://example.com/${"a".repeat(2050)}`,
      "java\tscript:alert(1)",
      "java\nscript:alert(1)",
      "java\rscript:alert(1)",
      "javascript\u0000:alert(1)",
      "javascript%3aalert(1)",
      "&#106;avascript:alert(1)",
      "https:example.com",
      "http:evil.example",
      "https://\\evil.com",
      "https://example.com/with space",
    ];

    for (const input of obfuscatedOrUnsafe) {
      expect(safeExternalUrl(input), `Expected null for ${JSON.stringify(input)}`).toBeNull();
    }
  });

  it("openSafeExternalUrl blocks unsafe URLs and enforces noopener,noreferrer + null opener for valid URLs", () => {
    const fakePopup = { opener: window };
    const openSpy = vi.spyOn(window, "open").mockReturnValue(fakePopup);

    expect(openSafeExternalUrl("javascript:alert(1)")).toBe(false);
    expect(openSafeExternalUrl("//evil.example")).toBe(false);
    expect(openSafeExternalUrl("")).toBe(false);
    expect(openSpy).not.toHaveBeenCalled();

    expect(openSafeExternalUrl("https://cdn.example.com/export.csv")).toBe(true);
    expect(openSpy).toHaveBeenCalledTimes(1);
    expect(openSpy).toHaveBeenCalledWith(
      "https://cdn.example.com/export.csv",
      "_blank",
      "noopener,noreferrer"
    );
    expect(fakePopup.opener).toBeNull();
  });
});
