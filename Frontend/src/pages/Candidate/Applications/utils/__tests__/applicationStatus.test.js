import { describe, it, expect } from "vitest";
import {
  applyOpportunityStatusToRecord,
  getApplicationOpportunityId,
  getApplicationSnapshot,
  getApplicationStatus,
  rememberSubmittedApplicationSnapshot,
  resolveCandidateApplicationStatus,
} from "../applicationStatus";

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
      "JOB_DELETED",
      "INTERNSHIP_DELETED",
    ];
    statuses.forEach((key) => {
      const status = getApplicationStatus(key);
      expect(status.key).toBe(key);
      expect(status.label.length).toBeGreaterThan(0);
      expect(status.className).toContain("bg-[");
    });
  });

  it("resolves DELETED or REJECTED jobs/internships as deleted and restores Applied when re-approved", () => {
    const deletedJob = resolveCandidateApplicationStatus({
      status: "APPLIED",
      type: "job",
      opportunityStatus: "DELETED",
    });
    expect(deletedJob.label).toBe("Job Deleted");
    expect(deletedJob.isOpportunityUnavailable).toBe(true);

    const rejectedJob = resolveCandidateApplicationStatus({
      status: "APPLIED",
      type: "job",
      rawApplication: { jobId: { status: "REJECTED" } },
    });
    expect(rejectedJob.label).toBe("Job Deleted");
    expect(rejectedJob.isOpportunityUnavailable).toBe(true);

    const rejectedInternship = resolveCandidateApplicationStatus({
      status: "APPLIED",
      type: "internship",
      rawApplication: { internshipId: { status: "REJECTED" } },
    });
    expect(rejectedInternship.label).toBe("Internship Deleted");
    expect(rejectedInternship.isOpportunityUnavailable).toBe(true);

    const reapprovedJob = resolveCandidateApplicationStatus({
      status: "APPLIED",
      type: "job",
      rawApplication: { jobId: { status: "PUBLISHED" } },
    });
    expect(reapprovedJob.label).toBe("Applied");
    expect(reapprovedJob.isOpportunityUnavailable).toBe(false);
  });

  it("extracts opportunity id and patches status on formatted application records", () => {
    const record = {
      id: "app-1",
      type: "job",
      opportunityId: "job-99",
      opportunityStatus: "PUBLISHED",
      rawApplication: { jobId: { _id: "job-99", status: "PUBLISHED" } },
    };

    expect(getApplicationOpportunityId(record)).toBe("job-99");
    const updated = applyOpportunityStatusToRecord(record, "job-99", "REJECTED");
    expect(updated.opportunityStatus).toBe("REJECTED");
    expect(updated.rawApplication.jobId.status).toBe("REJECTED");
    expect(applyOpportunityStatusToRecord(record, "other-id", "DELETED")).toBe(record);
  });

  it("shows Job Deleted / Internship Deleted when recruiter deletes via null ref, isDeleted, or deletedAt", () => {
    const hardDeletedJob = resolveCandidateApplicationStatus({
      status: "APPLIED",
      applicationType: "JOB",
      jobId: null,
    });
    expect(hardDeletedJob.label).toBe("Job Deleted");
    expect(hardDeletedJob.isOpportunityUnavailable).toBe(true);

    const softDeletedIntern = resolveCandidateApplicationStatus({
      status: "APPLIED",
      applicationType: "INTERNSHIP",
      internshipId: { isDeleted: true },
    });
    expect(softDeletedIntern.label).toBe("Internship Deleted");
    expect(softDeletedIntern.isOpportunityUnavailable).toBe(true);

    const deletedAtJob = resolveCandidateApplicationStatus({
      status: "APPLIED",
      applicationType: "JOB",
      jobId: { deletedAt: "2026-12-16T10:00:00Z" },
    });
    expect(deletedAtJob.label).toBe("Job Deleted");
    expect(deletedAtJob.isOpportunityUnavailable).toBe(true);

    const flagDeleted = resolveCandidateApplicationStatus({
      status: "APPLIED",
      applicationType: "JOB",
      isOpportunityDeleted: true,
    });
    expect(flagDeleted.label).toBe("Job Deleted");
    expect(flagDeleted.isOpportunityUnavailable).toBe(true);
  });

  it("remembers opportunity title and company from application submission response", () => {
    rememberSubmittedApplicationSnapshot(
      { data: { data: { application: { _id: "app-sub-1" } } } },
      { title: "Software Engineer", companyName: "HireShala Managed Hiring", opportunityId: "job-sub-1" }
    );
    const saved = getApplicationSnapshot("app-sub-1");
    expect(saved?.title).toBe("Software Engineer");
    expect(saved?.companyName).toBe("HireShala Managed Hiring");
  });
});
