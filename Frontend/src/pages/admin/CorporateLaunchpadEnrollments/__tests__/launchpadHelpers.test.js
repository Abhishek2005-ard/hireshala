import { describe, it, expect } from "vitest";
import { mapBackendToStudent } from "../data/launchpadHelpers";

// A row shaped like what the backend sends now: the payment fields the enrollments screen
// was built around, plus the profile the candidate chose when registering.
const row = (over = {}) => ({
  _id: "enr-1",
  enrollmentId: "LPE-2026-0010",
  firstName: "Asha",
  lastName: "Rao",
  email: "asha@example.com",
  status: "ONGOING",
  createdAt: "2026-12-01T10:00:00.000Z",
  totalFee: 120000,
  payments: [
    { _id: "p1", amount: 5000, isOffline: false },
    { _id: "p2", amount: 20000, isOffline: true, mode: "Bank Transfer" },
  ],
  candidate: { firstName: "Asha", lastName: "Rao", personal: { contactNumber: "9876543210" } },
  application: { _id: "app-1", reviewStatus: "ACCEPTED" },
  ...over,
});

describe("job role shown for an enrollment", () => {
  it("is the profile the candidate chose when registering", () => {
    expect(mapBackendToStudent(row({ selectedProfile: "Data Science" })).jobRole).toBe("Data Science");
  });

  it("prefers the chosen profile over everything else", () => {
    const student = mapBackendToStudent(
      row({
        selectedProfile: "Data Science",
        jobRole: "Cloud Computing",
        application: { careerPreferences: { preferredJobRole: "Web Development" } },
        candidate: { preferences: { preferredJobRole: "Finance" } },
      })
    );

    expect(student.jobRole).toBe("Data Science");
  });

  it("falls back, in order, to the role from the backend, the career preference, then the profile preference", () => {
    expect(mapBackendToStudent(row({ jobRole: "Cloud Computing" })).jobRole).toBe("Cloud Computing");
    expect(
      mapBackendToStudent(row({ application: { careerPreferences: { preferredJobRole: "Web Development" } } })).jobRole
    ).toBe("Web Development");
    expect(mapBackendToStudent(row({ candidate: { preferences: { preferredJobRole: "Finance" } } })).jobRole).toBe(
      "Finance"
    );
  });

  it("is a dash, never a made-up role, when nothing was ever chosen", () => {
    const student = mapBackendToStudent(row());

    expect(student.jobRole).toBe("—");
    expect(student.jobRole).not.toBe("Software Developer");
  });
});

describe("the rest of the enrollment row still works alongside it", () => {
  it("keeps the payment figures worked out from the payment list", () => {
    const student = mapBackendToStudent(row({ selectedProfile: "Data Science" }));

    expect(student.totalFee).toBe(120000);
    expect(student.portalPaid).toBe(5000);
    expect(student.offlinePaid).toBe(20000);
    expect(student.totalPaid).toBe(25000);
    expect(student.remainingDue).toBe(95000);
    expect(student.payments).toHaveLength(2);
  });

  it("keeps the identity, contact and status fields and derives studentId from candidate or user references", () => {
    const student = mapBackendToStudent(row({ selectedProfile: "Data Science", studentId: "STU-10" }));

    expect(student.name).toBe("Asha Rao");
    expect(student.uniqueId).toBe("LPE-2026-0010");
    expect(student.studentId).toBe("STU-10");

    const derived = mapBackendToStudent(
      row({ candidate: { _id: "67a1b2c3d4e5f67890abcdef", firstName: "Asha", lastName: "Rao" } })
    );
    expect(derived.studentId).toBe("HSABCDEF");
    expect(student.phone).toBe("9876543210");
    expect(student.email).toBe("asha@example.com");
    expect(student.currentStatus).toBe("Approved/Payment Due");
    expect(student.applicationId).toBe("app-1");
  });

  it("still shows a rejected application as Rejected", () => {
    const student = mapBackendToStudent(
      row({ status: "PENDING", application: { _id: "app-1", reviewStatus: "REJECTED" } })
    );

    expect(student.currentStatus).toBe("Rejected");
  });
});
