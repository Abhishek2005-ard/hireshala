import test from "node:test";
import assert from "node:assert/strict";

process.env.SKIP_DB_CONNECTION = "true";
process.env.JWT_SECRET = "test-secret";

const { default: Candidate } = await import(
  "../src/modules/candidate/models/candidate.model.js"
);
const { default: Job } = await import("../src/modules/job/models/job.model.js");
const { default: Internship } = await import(
  "../src/modules/internship/models/internship.model.js"
);
const { default: Application } = await import(
  "../src/modules/application/models/application.model.js"
);
const { default: Notification } = await import(
  "../src/modules/notification/models/notification.model.js"
);
const applicationRepository = await import(
  "../src/modules/application/repositories/application.repository.js"
);
const { default: managedPaymentService } = await import(
  "../src/modules/managed-payment/services/managed-payment.service.js"
);
const { default: applicationService } = await import(
  "../src/modules/application/services/application.service.js"
);
const { getApplicationDetailsController } = await import(
  "../src/modules/application/controllers/application.controller.js"
);
const { validateCandidateApplicationsQuery } = await import(
  "../src/modules/application/validations/application.validation.js"
);

const queryResult = (value) => ({
  populate() {
    return this;
  },
  select() {
    return this;
  },
  lean: async () => value,
});

const createApplyMocks = ({ candidateProfile, job = null, internship = null }) => {
  const originals = {
    candidateFindOne: Candidate.findOne,
    jobFindOne: Job.findOne,
    internshipFindOne: Internship.findOne,
    notificationCreate: Notification.create,
    findExistingApplication: applicationRepository.default.findExistingApplication,
    createApplication: applicationRepository.default.createApplication,
    assertPaymentCompleted: managedPaymentService.assertPaymentCompleted,
  };
  const calls = {};

  Candidate.findOne = async () => candidateProfile;
  Job.findOne = (filter) => {
    calls.jobFilter = filter;
    return queryResult(job);
  };
  Internship.findOne = (filter) => {
    calls.internshipFilter = filter;
    return queryResult(internship);
  };
  Notification.create = async (data) => ({ _id: "notification-id", ...data });
  applicationRepository.default.findExistingApplication = async (filter) => {
    calls.duplicateFilter = filter;
    return null;
  };
  applicationRepository.default.createApplication = async (data) => {
    calls.applicationData = data;
    return {
      _id: "application-id",
      status: "APPLIED",
      ...data,
    };
  };
  managedPaymentService.assertPaymentCompleted = async () => {};

  return {
    calls,
    restore() {
      Candidate.findOne = originals.candidateFindOne;
      Job.findOne = originals.jobFindOne;
      Internship.findOne = originals.internshipFindOne;
      Notification.create = originals.notificationCreate;
      applicationRepository.default.findExistingApplication = originals.findExistingApplication;
      applicationRepository.default.createApplication = originals.createApplication;
      managedPaymentService.assertPaymentCompleted = originals.assertPaymentCompleted;
    },
  };
};

const completeCandidateProfile = (overrides = {}) => ({
  profileCompletionPercentage: 80,
  resume: { url: "https://example.com/resume.pdf" },
  ...overrides,
});

const assertOpenJobQuery = (query, jobId) => {
  assert.equal(query._id, jobId);
  assert.equal(query.status, "PUBLISHED");
  const deadlineCondition = query.$and.find((condition) =>
    condition.$or.some((branch) => Object.hasOwn(branch, "applicationEndDate")),
  );
  assert.ok(deadlineCondition);
  assert.deepEqual(deadlineCondition.$or[0], { applicationEndDate: null });
  assert.ok(deadlineCondition.$or[1].applicationEndDate.$gte instanceof Date);
};

test("CAND-06: complete candidate profile proceeds to application creation", async () => {
  const mocks = createApplyMocks({
    candidateProfile: completeCandidateProfile(),
    job: { _id: "job-id", applicationEndDate: new Date(Date.now() + 60_000) },
  });

  try {
    const application = await applicationService.applyForOpportunity("candidate-id", {
      applicationType: "JOB",
      jobId: "job-id",
    });

    assert.equal(application._id, "application-id");
    assert.equal(mocks.calls.applicationData.candidateId, "candidate-id");
  } finally {
    mocks.restore();
  }
});

test("CAND-06: incomplete candidate profile keeps the existing completion error", async () => {
  const mocks = createApplyMocks({
    candidateProfile: completeCandidateProfile({ profileCompletionPercentage: 79 }),
  });

  try {
    await assert.rejects(
      () => applicationService.applyForOpportunity("candidate-id", {
        applicationType: "JOB",
        jobId: "job-id",
      }),
      (error) => error.statusCode === 400 && /profile completion is 79%/.test(error.message),
    );
    assert.equal(mocks.calls.applicationData, undefined);
    assert.equal(mocks.calls.jobFilter, undefined);
  } finally {
    mocks.restore();
  }
});

test("CAND-06: missing candidate profile is rejected before application creation", async () => {
  const mocks = createApplyMocks({ candidateProfile: null });

  try {
    await assert.rejects(
      () => applicationService.applyForOpportunity("candidate-id", {
        applicationType: "JOB",
        jobId: "job-id",
      }),
      (error) => error.statusCode === 404 && error.message === "Candidate profile not found.",
    );
    assert.equal(mocks.calls.applicationData, undefined);
    assert.equal(mocks.calls.duplicateFilter, undefined);
  } finally {
    mocks.restore();
  }
});

test("CAND-07: published job with no expired deadline proceeds", async () => {
  const mocks = createApplyMocks({
    candidateProfile: completeCandidateProfile(),
    job: { _id: "job-id", applicationEndDate: new Date(Date.now() + 60_000) },
  });

  try {
    await applicationService.applyForOpportunity("candidate-id", {
      applicationType: "JOB",
      jobId: "job-id",
    });

    assertOpenJobQuery(mocks.calls.jobFilter, "job-id");
    assert.equal(mocks.calls.applicationData.jobId, "job-id");
  } finally {
    mocks.restore();
  }
});

test("CAND-07: missing or non-public job is rejected", async () => {
  const mocks = createApplyMocks({
    candidateProfile: completeCandidateProfile(),
    job: null,
  });

  try {
    await assert.rejects(
      () => applicationService.applyForOpportunity("candidate-id", {
        applicationType: "JOB",
        jobId: "job-id",
      }),
      (error) => error.statusCode === 400 && error.code === "JOB_NOT_OPEN",
    );
    assertOpenJobQuery(mocks.calls.jobFilter, "job-id");
    assert.equal(mocks.calls.applicationData, undefined);
  } finally {
    mocks.restore();
  }
});

test("CAND-07: job whose application deadline has passed is rejected", async () => {
  const mocks = createApplyMocks({
    candidateProfile: completeCandidateProfile(),
    job: { _id: "job-id", applicationEndDate: new Date(Date.now() - 1) },
  });

  try {
    await assert.rejects(
      () => applicationService.applyForOpportunity("candidate-id", {
        applicationType: "JOB",
        jobId: "job-id",
      }),
      (error) => error.statusCode === 400 && error.code === "JOB_NOT_OPEN",
    );
    assert.equal(mocks.calls.applicationData, undefined);
  } finally {
    mocks.restore();
  }
});

test("CAND: notification failure does not turn a saved application into a failed response", async () => {
  const mocks = createApplyMocks({
    candidateProfile: completeCandidateProfile(),
    job: { _id: "job-id", applicationEndDate: new Date(Date.now() + 60_000) },
  });
  Notification.create = async () => {
    throw new Error("notification store unavailable");
  };

  try {
    const application = await applicationService.applyForOpportunity("candidate-id", {
      applicationType: "JOB",
      jobId: "job-id",
    });

    assert.equal(application._id, "application-id");
    assert.equal(mocks.calls.applicationData.jobId, "job-id");
  } finally {
    mocks.restore();
  }
});

test("CAND: invalid application IDs return a structured not-found error", async () => {
  let forwardedError;

  await getApplicationDetailsController(
    { user: { id: "candidate-id" }, params: { applicationId: "not-an-object-id" } },
    {},
    (error) => {
      forwardedError = error;
    },
  );

  assert.equal(forwardedError?.statusCode, 404);
  assert.equal(forwardedError?.message, "Application not found.");
  assert.equal(forwardedError?.code, "APPLICATION_NOT_FOUND");
});

test("CAND-07: internship applications keep their existing public availability check", async () => {
  const mocks = createApplyMocks({
    candidateProfile: completeCandidateProfile(),
    internship: { _id: "internship-id" },
  });

  try {
    const application = await applicationService.applyForOpportunity("candidate-id", {
      applicationType: "INTERNSHIP",
      internshipId: "internship-id",
    });

    assert.equal(application._id, "application-id");
    assert.equal(mocks.calls.jobFilter, undefined);
    assert.equal(mocks.calls.internshipFilter.status, "PUBLISHED");
    assert.equal(mocks.calls.internshipFilter.isActive, true);
    assert.equal(mocks.calls.applicationData.internshipId, "internship-id");
  } finally {
    mocks.restore();
  }
});

const runCandidateQueryValidation = (query) => {
  const req = { query };
  let response;
  let nextCalled = false;
  validateCandidateApplicationsQuery(
    req,
    {
      status(statusCode) {
        response = { statusCode };
        return this;
      },
      json(body) {
        response.body = body;
      },
    },
    () => {
      nextCalled = true;
    },
  );
  return { req, response, nextCalled };
};

test("CAND-11: omitted candidate application pagination defaults to page 1 and limit 10", () => {
  const result = runCandidateQueryValidation({});

  assert.equal(result.nextCalled, true);
  assert.deepEqual(result.req.validatedQuery, { page: 1, limit: 10 });
});

test("CAND-11: valid candidate application filters and pagination are validated", () => {
  const result = runCandidateQueryValidation({ type: "JOB", page: "3", limit: "25" });

  assert.equal(result.nextCalled, true);
  assert.deepEqual(result.req.validatedQuery, { type: "JOB", page: 3, limit: 25 });
});

test("CAND-11: invalid or excessive page and limit values return the normal validation response", () => {
  const invalidQueries = [
    { page: "0" },
    { limit: "0" },
    { page: "-1" },
    { limit: "-2" },
    { page: "abc" },
    { limit: "abc" },
    { limit: "101" },
  ];

  for (const query of invalidQueries) {
    const result = runCandidateQueryValidation(query);
    assert.equal(result.nextCalled, false, JSON.stringify(query));
    assert.equal(result.response.statusCode, 400, JSON.stringify(query));
    assert.equal(result.response.body.message, "Validation failed");
    assert.ok(result.response.body.errors.length > 0);
  }
});

test("CAND-11: candidate application queries stay scoped to the authenticated candidate", async () => {
  const originals = {
    applicationFind: Application.find,
    applicationCount: Application.countDocuments,
    candidateFindOne: Candidate.findOne,
  };
  let findFilter;
  let countFilter;
  let skip;
  let limit;
  Application.find = (filter) => {
    findFilter = filter;
    return {
      sort() { return this; },
      skip(value) { skip = value; return this; },
      limit(value) { limit = value; return this; },
      populate() { return this; },
      lean: async () => [],
    };
  };
  Application.countDocuments = async (filter) => {
    countFilter = filter;
    return 0;
  };
  Candidate.findOne = (filter) => ({
    select() { return this; },
    lean: async () => (filter.userId === "candidate-id" ? null : null),
  });

  try {
    const result = await applicationService.getApplications("candidate-id", "JOB", 3, 25);

    assert.deepEqual(findFilter, { candidateId: "candidate-id", applicationType: "JOB" });
    assert.deepEqual(countFilter, findFilter);
    assert.equal(skip, 50);
    assert.equal(limit, 25);
    assert.equal(result.pagination.page, 3);
    assert.equal(result.pagination.limit, 25);
  } finally {
    Application.find = originals.applicationFind;
    Application.countDocuments = originals.applicationCount;
    Candidate.findOne = originals.candidateFindOne;
  }
});

test("student applications populate jobId.status and internshipId.status in list and detail queries", async () => {
  const originals = {
    applicationFind: Application.find,
    applicationFindOne: Application.findOne,
    applicationCount: Application.countDocuments,
    candidateFindOne: Candidate.findOne,
  };

  const listPopulates = [];
  const detailPopulates = [];

  Application.find = () => {
    const chain = {
      sort: () => chain,
      skip: () => chain,
      limit: () => chain,
      populate(arg) {
        listPopulates.push(arg);
        return chain;
      },
      lean: async () => [],
    };
    return chain;
  };
  Application.findOne = () => {
    const chain = {
      populate(arg) {
        detailPopulates.push(arg);
        return chain;
      },
      lean: async () => null,
    };
    return chain;
  };
  Application.countDocuments = async () => 0;
  Candidate.findOne = () => ({
    select() { return this; },
    lean: async () => null,
  });

  try {
    await applicationRepository.default.getCandidateApplications("candidate-id", undefined, 1, 10);
    await applicationRepository.default.getApplicationById("app-id");

    const listJobPop = listPopulates.find((p) => typeof p === "object" && p.path === "jobId");
    const listInternPop = listPopulates.find((p) => typeof p === "object" && p.path === "internshipId");
    assert.match(listJobPop.select, /\bstatus\b/);
    assert.match(listInternPop.select, /\bstatus\b/);

    const detailJobPop = detailPopulates.find((p) => typeof p === "object" && p.path === "jobId");
    const detailInternPop = detailPopulates.find((p) => typeof p === "object" && p.path === "internshipId");
    assert.match(detailJobPop.select, /\bstatus\b/);
    assert.match(detailInternPop.select, /\bstatus\b/);
  } finally {
    Application.find = originals.applicationFind;
    Application.findOne = originals.applicationFindOne;
    Application.countDocuments = originals.applicationCount;
    Candidate.findOne = originals.candidateFindOne;
  }
});
