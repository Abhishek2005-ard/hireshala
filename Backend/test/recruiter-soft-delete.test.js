import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

process.env.SKIP_DB_CONNECTION = "true";
process.env.JWT_SECRET = "test-secret";

const { default: Job, JOB_STATUS } = await import(
  "../src/modules/job/models/job.model.js"
);
const { default: Internship, INTERNSHIP_STATUS } = await import(
  "../src/modules/internship/models/internship.model.js"
);
const { default: Recruiter } = await import(
  "../src/modules/recruiter/models/recruiter.model.js"
);
const { default: Application } = await import(
  "../src/modules/application/models/application.model.js"
);
const { default: ApplicationCounter } = await import(
  "../src/modules/application/models/applicationCounter.model.js"
);
const { default: Candidate } = await import(
  "../src/modules/candidate/models/candidate.model.js"
);
const { default: Notification } = await import(
  "../src/modules/notification/models/notification.model.js"
);
const { default: PricingModel } = await import(
  "../src/modules/admin/content-management/models/pricing-model.model.js"
);
const { default: SavedInternship } = await import(
  "../src/modules/internship/models/saved-internship.model.js"
);
const { default: InternshipReport } = await import(
  "../src/modules/internship/models/internship-report.model.js"
);
const { default: InternshipEvent } = await import(
  "../src/modules/internship/models/internship-event.model.js"
);

const { deleteJobService } = await import(
  "../src/modules/job/services/job.service.js"
);
const {
  findRecruiterPostedJobs,
  countRecruiterPostedJobs,
  findRecruiterPostedJobById,
} = await import("../src/modules/job/repositories/job.repository.js");
const { deleteInternshipService } = await import(
  "../src/modules/internship/services/internship.service.js"
);
const {
  getRecruiterInternships,
  countRecruiterInternships,
  getRecruiterInternshipById,
} = await import(
  "../src/modules/internship/repositories/internship.repository.js"
);
const { getQuota } = await import(
  "../src/modules/recruiter/controllers/recruiter.controller.js"
);
const { default: applicationRepository } = await import(
  "../src/modules/application/repositories/application.repository.js"
);
const { default: applicationService } = await import(
  "../src/modules/application/services/application.service.js"
);
const { subscribeOpportunityEventsController } = await import(
  "../src/modules/job/events/opportunity.events.js"
);

const oid = () => new mongoose.Types.ObjectId();

const withStubs = async (stubs, fn) => {
  const originals = stubs.map(([target, key]) => target[key]);
  stubs.forEach(([target, key, impl]) => {
    target[key] = impl;
  });
  try {
    return await fn();
  } finally {
    stubs.forEach(([target, key], i) => {
      target[key] = originals[i];
    });
  }
};

const makeChain = (value) => {
  const chain = {
    sort: () => chain,
    skip: () => chain,
    limit: () => chain,
    select: () => chain,
    populate: () => chain,
    lean: async () => value,
    then: (onFulfilled, onRejected) =>
      Promise.resolve(value).then(onFulfilled, onRejected),
  };
  return chain;
};

const parseSseChunks = (chunks) =>
  chunks.map((chunk) => {
    const eventMatch = chunk.match(/event:\s*([^\n]+)/);
    const dataMatch = chunk.match(/data:\s*([^\n]+)/);
    return {
      event: eventMatch?.[1]?.trim(),
      data: dataMatch ? JSON.parse(dataMatch[1]) : null,
    };
  });

test("deleteJobService soft-deletes job, preserves applications, and emits SSE events", async () => {
  const jobId = oid();
  const recruiterId = oid();
  const userId = oid();

  let updateFilter = null;
  let updatePayload = null;
  let hardDeleteCalled = false;
  let recordedRecruiterId = null;
  const chunks = [];
  let closeHandler = null;

  subscribeOpportunityEventsController(
    { on: (evt, cb) => { if (evt === "close") closeHandler = cb; } },
    {
      setHeader() {},
      flushHeaders() {},
      flush() {},
      write(chunk) {
        chunks.push(chunk);
      },
    },
  );

  try {
    await withStubs(
      [
        [
          Recruiter,
          "findOne",
          () => ({
            select: async () => ({
              _id: recruiterId,
              personalEmail: "hr@acme.com",
              companyEmail: "",
              isAdminManaged: false,
              isManagedHiringHr: false,
            }),
          }),
        ],
        [
          Job,
          "findById",
          async () => ({
            _id: jobId,
            recruiterId,
            status: JOB_STATUS.PUBLISHED,
            isDeleted: false,
          }),
        ],
        [
          Job,
          "findByIdAndDelete",
          async () => {
            hardDeleteCalled = true;
            return null;
          },
        ],
        [
          Job,
          "findByIdAndUpdate",
          async (id, update) => {
            updateFilter = id;
            updatePayload = update;
            return { _id: id, ...update.$set };
          },
        ],
        [
          Recruiter,
          "updateOne",
          async (filter) => {
            recordedRecruiterId = filter._id;
            return { modifiedCount: 1 };
          },
        ],
      ],
      async () => {
        const result = await deleteJobService(String(jobId), String(userId));
        assert.equal(result.status, JOB_STATUS.DELETED);
      },
    );

    assert.equal(hardDeleteCalled, false);
    assert.equal(updateFilter, String(jobId));
    assert.equal(updatePayload.$set.status, JOB_STATUS.DELETED);
    assert.equal(updatePayload.$set.isDeleted, true);
    assert.equal(updatePayload.$set.deletedByRole, "RECRUITER");
    assert.equal(updatePayload.$set.deletedBy, String(userId));
    assert.ok(updatePayload.$set.deletedAt instanceof Date);
    assert.equal(String(recordedRecruiterId), String(recruiterId));

    const parsed = parseSseChunks(chunks);
    const removedEvent = parsed.find((e) => e.event === "opportunity-removed");
    const statusChangedEvent = parsed.find(
      (e) => e.event === "opportunity-status-changed",
    );
    assert.deepEqual(
      {
        id: removedEvent?.data?.id,
        opportunityType: removedEvent?.data?.opportunityType,
        status: removedEvent?.data?.status,
      },
      { id: String(jobId), opportunityType: "JOB", status: "DELETED" },
    );
    assert.deepEqual(
      {
        id: statusChangedEvent?.data?.id,
        opportunityType: statusChangedEvent?.data?.opportunityType,
        status: statusChangedEvent?.data?.status,
      },
      { id: String(jobId), opportunityType: "JOB", status: "DELETED" },
    );
  } finally {
    closeHandler?.();
  }
});

test("deleteInternshipService soft-deletes even with applications and emits SSE events", async () => {
  const internshipId = oid();
  const recruiterId = oid();
  const userId = oid();

  let updatePayload = null;
  let hardDeleteCalled = false;
  let appDeleteCalled = false;
  const chunks = [];
  let closeHandler = null;

  subscribeOpportunityEventsController(
    { on: (evt, cb) => { if (evt === "close") closeHandler = cb; } },
    {
      setHeader() {},
      flushHeaders() {},
      flush() {},
      write(chunk) {
        chunks.push(chunk);
      },
    },
  );

  try {
    await withStubs(
      [
        [
          Internship,
          "findById",
          async () => ({
            _id: internshipId,
            recruiterId,
            status: INTERNSHIP_STATUS.PUBLISHED,
            isDeleted: false,
          }),
        ],
        [
          Recruiter,
          "findOne",
          () => ({ select: async () => ({ _id: recruiterId }) }),
        ],
        [Application, "countDocuments", async () => 5],
        [
          Application,
          "deleteMany",
          async () => {
            appDeleteCalled = true;
            return { deletedCount: 0 };
          },
        ],
        [
          Internship,
          "findByIdAndDelete",
          async () => {
            hardDeleteCalled = true;
            return null;
          },
        ],
        [
          Internship,
          "findByIdAndUpdate",
          async (id, update) => {
            updatePayload = update;
            return { _id: id, ...update.$set };
          },
        ],
        [SavedInternship, "deleteMany", async () => ({ deletedCount: 0 })],
        [InternshipReport, "deleteMany", async () => ({ deletedCount: 0 })],
        [InternshipEvent, "deleteMany", async () => ({ deletedCount: 0 })],
        [Recruiter, "updateOne", async () => ({ modifiedCount: 1 })],
      ],
      async () => {
        const result = await deleteInternshipService(String(internshipId), {
          id: String(userId),
          role: "recruiter",
        });
        assert.equal(result.status, INTERNSHIP_STATUS.DELETED);
      },
    );

    assert.equal(hardDeleteCalled, false);
    assert.equal(appDeleteCalled, false);
    assert.equal(updatePayload.$set.status, INTERNSHIP_STATUS.DELETED);
    assert.equal(updatePayload.$set.isDeleted, true);
    assert.equal(updatePayload.$set.isActive, false);
    assert.equal(updatePayload.$set.deletedByRole, "RECRUITER");
    assert.equal(updatePayload.$set.deletedBy, String(userId));
    assert.ok(updatePayload.$set.deletedAt instanceof Date);

    const parsed = parseSseChunks(chunks);
    const removedEvent = parsed.find((e) => e.event === "opportunity-removed");
    const statusChangedEvent = parsed.find(
      (e) => e.event === "opportunity-status-changed",
    );
    assert.deepEqual(
      {
        id: removedEvent?.data?.id,
        opportunityType: removedEvent?.data?.opportunityType,
        status: removedEvent?.data?.status,
      },
      {
        id: String(internshipId),
        opportunityType: "INTERNSHIP",
        status: "DELETED",
      },
    );
    assert.deepEqual(
      {
        id: statusChangedEvent?.data?.id,
        opportunityType: statusChangedEvent?.data?.opportunityType,
        status: statusChangedEvent?.data?.status,
      },
      {
        id: String(internshipId),
        opportunityType: "INTERNSHIP",
        status: "DELETED",
      },
    );
  } finally {
    closeHandler?.();
  }
});

test("recruiter listing and detail queries exclude deletedByRole RECRUITER while keeping admin-deleted items", async () => {
  const recruiterId = oid();
  const jobId = oid();
  const internshipId = oid();
  const captured = {};

  await withStubs(
    [
      [
        Job,
        "find",
        (q) => {
          captured.jobListQuery = q;
          return makeChain([]);
        },
      ],
      [
        Job,
        "countDocuments",
        async (q) => {
          captured.jobCountQuery = q;
          return 0;
        },
      ],
      [
        Job,
        "findOne",
        (q) => {
          captured.jobDetailQuery = q;
          return makeChain(null);
        },
      ],
      [
        Internship,
        "find",
        (q) => {
          captured.internshipListQuery = q;
          return makeChain([]);
        },
      ],
      [
        Internship,
        "countDocuments",
        async (q) => {
          captured.internshipCountQuery = q;
          return 0;
        },
      ],
      [
        Internship,
        "findOne",
        (q) => {
          captured.internshipDetailQuery = q;
          return makeChain(null);
        },
      ],
    ],
    async () => {
      await findRecruiterPostedJobs(recruiterId, { status: "DELETED" });
      await countRecruiterPostedJobs(recruiterId, {});
      await findRecruiterPostedJobById(recruiterId, jobId);

      await getRecruiterInternships(recruiterId, { status: "DELETED" });
      await countRecruiterInternships(recruiterId, {});
      await getRecruiterInternshipById(recruiterId, internshipId);
    },
  );

  for (const key of [
    "jobListQuery",
    "jobCountQuery",
    "jobDetailQuery",
    "internshipListQuery",
    "internshipCountQuery",
    "internshipDetailQuery",
  ]) {
    assert.deepEqual(
      captured[key].deletedByRole,
      { $ne: "RECRUITER" },
      `Expected ${key} to exclude deletedByRole RECRUITER`,
    );
  }
  assert.equal(captured.jobListQuery.status, "DELETED");
  assert.equal(captured.internshipListQuery.status, "DELETED");
});

test("candidate application APIs populate deleted flags and handle legacy hard-deleted posts with snapshots", async () => {
  const softDeletedJobId = oid();
  const softDeletedInternshipId = oid();
  const listPopulates = [];
  const detailPopulates = [];

  const listRows = [
    {
      _id: oid(),
      applicationType: "JOB",
      status: "APPLIED",
      jobId: {
        _id: softDeletedJobId,
        title: "Backend Engineer",
        status: "DELETED",
        isDeleted: true,
        deletedAt: new Date("2026-12-10T00:00:00.000Z"),
        deletedByRole: "RECRUITER",
        companyId: { organizationName: "Acme Corp", logo: "" },
      },
      internshipId: null,
    },
    {
      _id: oid(),
      applicationType: "JOB",
      status: "SHORTLISTED",
      jobId: null,
      internshipId: null,
      jobTitle: "Legacy Role",
      companyName: "Old Company",
    },
    {
      _id: oid(),
      applicationType: "INTERNSHIP",
      status: "APPLIED",
      jobId: null,
      internshipId: {
        _id: softDeletedInternshipId,
        title: "Frontend Intern",
        status: "PUBLISHED",
        isDeleted: false,
        companyId: { organizationName: "Beta Inc", logo: "" },
      },
    },
  ];

  const detailSoftDeletedDoc = {
    _id: oid(),
    applicationType: "INTERNSHIP",
    status: "APPLIED",
    jobId: null,
    internshipId: {
      _id: softDeletedInternshipId,
      title: "Deleted Intern",
      status: "DELETED",
      isDeleted: true,
      deletedAt: new Date("2026-12-11T00:00:00.000Z"),
      deletedByRole: "RECRUITER",
      companyId: { organizationName: "Gamma Labs", logo: "" },
    },
  };

  let detailMode = "softDeleted";

  await withStubs(
    [
      [
        Application,
        "find",
        () => {
          const chain = {
            sort: () => chain,
            skip: () => chain,
            limit: () => chain,
            populate(arg) {
              listPopulates.push(arg);
              return chain;
            },
            lean: async () => listRows,
          };
          return chain;
        },
      ],
      [Application, "countDocuments", async () => listRows.length],
      [
        Candidate,
        "findOne",
        () => ({ select: () => ({ lean: async () => null }) }),
      ],
      [
        Application,
        "findOne",
        () => {
          const chain = {
            populate(arg) {
              detailPopulates.push(arg);
              return chain;
            },
            lean: async () =>
              detailMode === "softDeleted"
                ? detailSoftDeletedDoc
                : {
                    _id: oid(),
                    applicationType: "INTERNSHIP",
                    status: "APPLIED",
                    jobId: null,
                    internshipId: null,
                    jobTitle: "Hard Deleted Intern",
                    companyName: "Legacy Org",
                  },
          };
          return chain;
        },
      ],
    ],
    async () => {
      const listRes = await applicationRepository.getCandidateApplications(
        "candidate-id",
        undefined,
        1,
        10,
      );

      assert.equal(listRes.applications[0].isOpportunityDeleted, true);
      assert.equal(listRes.applications[0].opportunityStatus, "DELETED");
      assert.equal(listRes.applications[0].jobTitle, "Backend Engineer");
      assert.equal(listRes.applications[0].companyName, "Acme Corp");
      assert.equal(listRes.applications[0].jobId.status, "DELETED");
      assert.equal(listRes.applications[0].jobId.isDeleted, true);

      assert.equal(listRes.applications[1].isOpportunityDeleted, true);
      assert.equal(listRes.applications[1].opportunityStatus, "DELETED");
      assert.equal(listRes.applications[1].jobTitle, "Legacy Role");
      assert.equal(listRes.applications[1].companyName, "Old Company");

      assert.equal(listRes.applications[2].isOpportunityDeleted, false);
      assert.equal(listRes.applications[2].opportunityStatus, "PUBLISHED");
      assert.equal(listRes.applications[2].jobTitle, "Frontend Intern");
      assert.equal(listRes.applications[2].companyName, "Beta Inc");

      const detailSoft = await applicationRepository.getApplicationById("app-1");
      assert.equal(detailSoft.isOpportunityDeleted, true);
      assert.equal(detailSoft.opportunityStatus, "DELETED");
      assert.equal(detailSoft.jobTitle, "Deleted Intern");
      assert.equal(detailSoft.companyName, "Gamma Labs");

      detailMode = "legacyNull";
      const detailLegacy = await applicationRepository.getApplicationById("app-2");
      assert.equal(detailLegacy.isOpportunityDeleted, true);
      assert.equal(detailLegacy.opportunityStatus, "DELETED");
      assert.equal(detailLegacy.jobTitle, "Hard Deleted Intern");
      assert.equal(detailLegacy.companyName, "Legacy Org");
    },
  );

  for (const popList of [listPopulates, detailPopulates]) {
    const jobPop = popList.find((p) => typeof p === "object" && p.path === "jobId");
    const internPop = popList.find((p) => typeof p === "object" && p.path === "internshipId");
    assert.equal(jobPop.match, undefined);
    assert.equal(internPop.match, undefined);
    assert.match(jobPop.select, /\bisDeleted\b/);
    assert.match(jobPop.select, /\bdeletedAt\b/);
    assert.match(internPop.select, /\bisDeleted\b/);
    assert.match(internPop.select, /\bdeletedAt\b/);
  }
});

test("applyForOpportunity snapshots jobTitle and companyName on Application creation", async () => {
  const jobId = oid();
  const candidateId = oid();
  let createdPayload = null;

  await withStubs(
    [
      [
        Candidate,
        "findOne",
        async () => ({
          profileCompletionPercentage: 90,
          resume: { url: "https://example.com/cv.pdf" },
        }),
      ],
      [
        Job,
        "findOne",
        () =>
          makeChain({
            _id: jobId,
            title: "Product Engineer",
            companyId: { organizationName: "Snap Corp" },
            applicationEndDate: null,
          }),
      ],
      [Job, "findById", () => makeChain({ _id: jobId, isManaged: false })],
      [Application, "findOne", () => makeChain(null)],
      [
        ApplicationCounter,
        "findOne",
        () => makeChain({ sequence: 10 }),
      ],
      [
        ApplicationCounter,
        "findOneAndUpdate",
        async () => ({ sequence: 11 }),
      ],
      [
        Application,
        "create",
        async (doc) => {
          createdPayload = doc;
          return { _id: oid(), ...doc };
        },
      ],
      [Notification, "create", async (d) => d],
    ],
    async () => {
      await applicationService.applyForOpportunity(candidateId, {
        applicationType: "JOB",
        jobId,
      });
    },
  );

  assert.equal(createdPayload.jobTitle, "Product Engineer");
  assert.equal(createdPayload.companyName, "Snap Corp");
});

test("getQuota excludes recruiter soft-deleted posts from active count queries to avoid double counting", async () => {
  const jobQueries = [];
  const internshipQueries = [];
  let responseBody = null;

  await withStubs(
    [
      [
        Recruiter,
        "findOne",
        () => ({
          select: async () => ({
            _id: oid(),
            isAdminManaged: false,
            deletedOpportunities: [{ deletedAt: new Date() }],
          }),
        }),
      ],
      [
        Job,
        "countDocuments",
        async (q) => {
          jobQueries.push(q);
          return 1;
        },
      ],
      [
        Internship,
        "countDocuments",
        async (q) => {
          internshipQueries.push(q);
          return 0;
        },
      ],
      [
        PricingModel,
        "findOne",
        async ({ key }) =>
          key === "FREE_JOB_POST"
            ? { jobPostsPerMonth: 5, applicationsPerJob: 50 }
            : { price: 2999 },
      ],
    ],
    async () => {
      await getQuota(
        { user: { id: "u1" } },
        { status: () => ({ json: (b) => { responseBody = b; } }) },
        () => {},
      );
    },
  );

  assert.deepEqual(jobQueries[0].deletedByRole, { $ne: "RECRUITER" });
  assert.deepEqual(internshipQueries[0].deletedByRole, { $ne: "RECRUITER" });
  assert.equal(responseBody.data.used, 2);
});
