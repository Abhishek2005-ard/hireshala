import { describe, expect, it } from "vitest";
import {
  formatGovernmentIdInput,
  getGovernmentIdMeta,
  isMaskedAadhaar,
  maskAadhaarNumber,
  prepareGovernmentIdForSubmit,
  validateGovernmentId,
  verifyVerhoeff,
} from "../governmentIdValidator";

const VALID_ID_CASES = [
  ["Aadhaar Card", "234567890124", "234567890124"],
  ["Aadhaar Card", "2345 6789 0124", "234567890124"],
  ["Aadhaar Card", "4991-1866-5246", "499118665246"],
  ["PAN Card", "abcde1234f", "ABCDE1234F"],
  ["Passport", "a1234567", "A1234567"],
  ["Passport", "Z0123456", "Z0123456"],
  ["Voter ID", "abc 1234567", "ABC1234567"],
  ["Driving License", "mh12 20180012345", "MH1220180012345"],
  ["Driving License", "AP-09-20191234567", "AP0920191234567"],
  ["Driving License", "DL0120201234567", "DL0120201234567"],
];

const INVALID_ID_CASES = [
  ["Aadhaar Card", "134567890124", "Enter valid Aadhaar number"],
  ["Aadhaar Card", "034567890124", "Enter valid Aadhaar number"],
  ["Aadhaar Card", "234567890125", "Enter valid Aadhaar number"],
  ["Aadhaar Card", "23456789012", "Enter valid Aadhaar number"],
  ["PAN Card", "AB1DE1234F", "Enter valid PAN number"],
  ["PAN Card", "ABCDE 1234F", "Enter valid PAN number"],
  ["Voter ID", "AB1234567", "Enter valid Voter ID number"],
  ["Passport", "12345678", "Enter valid Passport number"],
  ["Passport", "AB123456", "Enter valid Passport number"],
  ["Driving License", "MH12 2018001234", "Enter valid Driving License number"],
  ["Driving License", "123420180012345", "Enter valid Driving License number"],
  ["Unknown ID", "12345", "Select a valid government ID type"],
];

describe("governmentIdValidator", () => {
  it("verifies Verhoeff checksums for valid and tampered Aadhaar numbers", () => {
    expect(verifyVerhoeff("234567890124")).toBe(true);
    expect(verifyVerhoeff("499118665246")).toBe(true);
    expect(verifyVerhoeff("234567890125")).toBe(false);
    expect(verifyVerhoeff("234567890142")).toBe(false);
    expect(verifyVerhoeff("abcdefghijkl")).toBe(false);
  });

  it("accepts valid formats and normalizes submit values across all ID types", () => {
    for (const [idType, input, normalized] of VALID_ID_CASES) {
      expect(validateGovernmentId(idType, input)).toBe(true);
      expect(prepareGovernmentIdForSubmit(idType, input)).toBe(normalized);
    }
  });

  it("rejects invalid formats, disallowed starting digits, and bad checksums", () => {
    for (const [idType, input, expectedError] of INVALID_ID_CASES) {
      expect(validateGovernmentId(idType, input)).toBe(expectedError);
    }
  });

  it("masks Aadhaar digits and supports masked prefill only when allowed", () => {
    expect(maskAadhaarNumber("234567890124")).toBe("XXXX XXXX 0124");
    expect(isMaskedAadhaar("XXXX XXXX 0124")).toBe(true);
    expect(isMaskedAadhaar("234567890124")).toBe(false);
    expect(typeof validateGovernmentId("Aadhaar Card", "XXXX XXXX 0124")).toBe("string");
    expect(validateGovernmentId("Aadhaar Card", "XXXX XXXX 0124", { allowMaskedAadhaar: true })).toBe(true);
    expect(prepareGovernmentIdForSubmit("Aadhaar Card", "XXXX XXXX 0124")).toBe("XXXX XXXX 0124");
  });

  it("uppercases typed input for alphanumeric IDs and exposes metadata", () => {
    expect(formatGovernmentIdInput("PAN Card", "abcd1234e")).toBe("ABCD1234E");
    expect(formatGovernmentIdInput("Voter ID", "abc 1234567")).toBe("ABC 1234567");
    expect(formatGovernmentIdInput("Driving License", "mh-12 20180012345")).toBe("MH-12 20180012345");
    expect(getGovernmentIdMeta("PAN Card").maxLength).toBe(10);
    expect(getGovernmentIdMeta("Driving License").maxLength).toBe(17);
  });
});
