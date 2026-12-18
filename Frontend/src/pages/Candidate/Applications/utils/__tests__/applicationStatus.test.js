import { describe, it, expect } from "vitest";
import { getApplicationStatus } from "../applicationStatus";

describe("getApplicationStatus", () => {
  it("maps a known status to its label and badge styles", () => {
    const status = getApplicationStatus("INTERVIEW_SCHEDULED");
    expect(status.key).toBe("INTERVIEW_SCHEDULED");
    expect(status.label).toBe("Interview Scheduled");
    expect(status.className).toContain("bg-[#F5F3FF]");
    expect(status.dotClassName).toContain("bg-[#8B5CF6]");
  });

  it("normalizes lowercase, spaced and hyphenated values", () => {
    expect(getApplicationStatus(" shortlisted ").label).toBe("Shortlisted");
    expect(getApplicationStatus("under-review").label).toBe("Under Review");
  });

  it("shows legacy ACCEPTED selections as Selected", () => {
    expect(getApplicationStatus("ACCEPTED").label).toBe("Selected");
  });

  it("falls back to Applied when no status is provided", () => {
    expect(getApplicationStatus().label).toBe("Applied");
    expect(getApplicationStatus("").key).toBe("APPLIED");
  });

  it("produces a readable label for unknown statuses", () => {
    const status = getApplicationStatus("MYSTERY_STATE");
    expect(status.label).toBe("Mystery state");
    expect(status.className).toBe(getApplicationStatus("APPLIED").className);
  });

  it("has a label and style for every backend status", () => {
    const statuses = [
      "APPLIED",
      "UNDER_REVIEW",
      "ONHOLD",
      "SHORTLISTED",
      "INTERVIEW_SCHEDULED",
      "SELECTED",
      "ACCEPTED",
      "OFFER_ACCEPTED",
      "JOINING_PENDING",
      "JOINED",
      "REJECTED",
      "NOT_JOINED",
      "WITHDRAWN",
      "OFFER_DECLINED",
    ];
    statuses.forEach((key) => {
      const status = getApplicationStatus(key);
      expect(status.key).toBe(key);
      expect(status.label.length).toBeGreaterThan(0);
      expect(status.className).toContain("bg-[");
    });
  });
});
