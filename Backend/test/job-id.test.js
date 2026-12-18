import test from "node:test";
import assert from "node:assert/strict";

process.env.SKIP_DB_CONNECTION = "true";
process.env.JWT_SECRET = "test-secret";

const { formatJobId, generateJobId, backfillLegacyJobIds } = await import(
  "../src/modules/job/utils/jobId.util.js"
);
const { default: Job } = await import(
  "../src/modules/job/models/job.model.js"
);
const { default: JobCounter } = await import(
  "../src/modules/job/models/jobCounter.model.js"
);
const { default: Recruiter } = await import(
  "../src/modules/recruiter/models/recruiter.model.js"
);
const { default: Company } = await import(
  "../src/modules/company/models/company.model.js"
);
const { validateCreateJobBody } = await import(
  "../src/modules/job/validations/job.validation.js"
);
const { createJobController } = await import(
  "../src/modules/job/controllers/job.controller.js"
);
const { updateJobService } = await import(
  "../src/modules/job/services/job.service.js"
);
const { findPublicJobs, findPublicJobById } = await import(
  "../src/modules/job/repositories/job.repository.js"
);

const recruiterPayload = () => ({
  _id: "recruiter-id",
  personalEmail: "recruiter@example.com",
  firstName: "Asha",
  lastName: "Rao",
  companyName: "Acme Inc",
  contactNumber: "9876543210",
  whatsappNumber: "9876543211",
  designation: "HR Manager",
  workLocation: "Bengaluru",
});

const jobPayload = () => ({
  title: "Platform Engineer",
  workMode: "REMOTE",
  numberOfOpenings: 2,
  experience: "1-3 years",
  category: "Engineering",
  department: "Software",
  location: { city: "Noida", state: "Uttar Pradesh", country: "India" },
  package: { minCTC: 500000, maxCTC: 900000 },
  aboutTheRole: "Build reliable services.",
  roleResponsibilities: ["Build services."],
  eligibility: ["Relevant experience."],
  requirements: ["JavaScript."],
  skills: ["JavaScript"],
  employmentType: "FULL_TIME",
  status: "DRAFT",
  jobId: "CLIENT_SUPPLIED_ID",
});

test("job ID format uses zero padding until two digits", () => {
  assert.equal(formatJobId(1), "HSPJ01");
  assert.equal(formatJobId(9), "HSPJ09");
  assert.equal(formatJobId(10), "HSPJ10");
  assert.equal(formatJobId(123), "HSPJ123");
});

test("generated job IDs are sequential and unique under concurrent calls", async () => {
  const originalJobFind = Job.find;
  const originalUpdateOne = JobCounter.updateOne;
  const originalFindOneAndUpdate = JobCounter.findOneAndUpdate;
  let sequence = 0;

  Job.find = () => ({ select: () => ({ lean: async () => [] }) });
  JobCounter.updateOne = async () => ({});
  JobCounter.findOneAndUpdate = async () => {
    await Promise.resolve();
    sequence += 1;
    return { sequence };
  };

  try {
    const ids = await Promise.all(
      Array.from({ length: 25 }, () => generateJobId()),
    );

    assert.equal(ids[0], "HSPJ01");
    assert.equal(ids[9], "HSPJ10");
    assert.equal(ids[24], "HSPJ25");
    assert.equal(new Set(ids).size, 25);
  } finally {
    Job.find = originalJobFind;
    JobCounter.updateOne = originalUpdateOne;
    JobCounter.findOneAndUpdate = originalFindOneAndUpdate;
  }
});

test("create job response exposes the custom job ID and keeps the Mongo ID", async () => {
  const originalJobCreate = Job.create;
  const originalRecruiterFindOne = Recruiter.findOne;
  const originalCompanyFindOne = Company.findOne;
  const originalFindOneAndUpdate = JobCounter.findOneAndUpdate;
  let sequence = 0;
  let createdData;

  JobCounter.findOneAndUpdate = async () => ({ sequence: ++sequence });
  Job.create = async (data) => {
    createdData = data;
    return { _id: "mongo-job-id", ...data };
  };
  Recruiter.findOne = () => ({ select: async () => recruiterPayload() });
  Company.findOne = async () => ({
    _id: "company-id",
    organizationName: "Acme Inc",
    officialEmail: "hr@acme.com",
    contactNumber: "9876543210",
    industry: "Technology",
    companySize: "51-200",
    headquartersLocation: "Bengaluru",
    fullAddress: "MG Road, Bengaluru",
  });

  const req = {
    user: { id: "user-id", role: "recruiter" },
    body: jobPayload(),
  };
  let validationError;
  validateCreateJobBody(req, {}, (error) => {
    validationError = error;
  });
  assert.equal(validationError, undefined);

  const response = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };

  let forwardedError;

  try {
    await createJobController(req, response, (error) => {
      forwardedError = error;
    });

    assert.equal(forwardedError, undefined);
    assert.equal(response.statusCode, 201);
    assert.notEqual(createdData.jobId, "CLIENT_SUPPLIED_ID");
    assert.equal(createdData.jobId, "HSPJ01");
    assert.equal(response.body.data.jobId, "HSPJ01");
    assert.equal(response.body.data.jobObjectId, "mongo-job-id");
  } finally {
    Job.create = originalJobCreate;
    Recruiter.findOne = originalRecruiterFindOne;
    Company.findOne = originalCompanyFindOne;
    JobCounter.findOneAndUpdate = originalFindOneAndUpdate;
  }
});

test("public job listings expose postedAt from publishedAt or createdAt", async () => {
  const originalFind = Job.find;
  let selectedFields = "";
  const publishedAt = new Date("2026-12-01T10:00:00.000Z");
  const createdAt = new Date("2026-11-30T10:00:00.000Z");
  const query = {
    sort() { return this; },
    skip() { return this; },
    limit() { return this; },
    select(fields) {
      selectedFields = fields;
      return this;
    },
    populate() { return this; },
    lean: async () => [
      { jobId: "HSPJ01", publishedAt, createdAt },
      { jobId: "HSPJ02", publishedAt: null, createdAt },
    ],
  };

  Job.find = () => query;

  try {
    const jobs = await findPublicJobs({ page: 1, limit: 10 });

    assert.match(selectedFields, /\bjobId\b/);
    assert.match(selectedFields, /\bpublishedAt\b/);
    assert.match(selectedFields, /\bcreatedAt\b/);
    assert.deepEqual(jobs, [
      { jobId: "HSPJ01", postedAt: publishedAt },
      { jobId: "HSPJ02", postedAt: createdAt },
    ]);
  } finally {
    Job.find = originalFind;
  }
});

test("public job detail exposes postedAt and retains publishedAt", async () => {
  const originalFindOne = Job.findOne;
  let selectedFields = "";
  const publishedAt = new Date("2026-12-01T10:00:00.000Z");
  const createdAt = new Date("2026-11-30T10:00:00.000Z");
  let detailPublishedAt = publishedAt;
  const query = {
    select(fields) {
      selectedFields = fields;
      return this;
    },
    populate() { return this; },
    lean: async () => ({
      jobId: "HSPJ01",
      title: "Platform Engineer",
      publishedAt: detailPublishedAt,
      createdAt,
    }),
  };
  Job.findOne = () => query;

  try {
    const job = await findPublicJobById("mongo-job-id");

    assert.match(selectedFields, /\bpublishedAt\b/);
    assert.match(selectedFields, /\bcreatedAt\b/);
    assert.deepEqual(job, {
      jobId: "HSPJ01",
      title: "Platform Engineer",
      publishedAt,
      postedAt: publishedAt,
    });

    detailPublishedAt = null;
    const legacyJob = await findPublicJobById("mongo-job-id");
    assert.equal(legacyJob.publishedAt, null);
    assert.equal(legacyJob.postedAt, createdAt);
    assert.equal(legacyJob.createdAt, undefined);
  } finally {
    Job.findOne = originalFindOne;
  }
});

test("job updates cannot overwrite the generated job ID", async () => {
  const originalRecruiterFindOne = Recruiter.findOne;
  const originalJobFindById = Job.findById;
  const originalJobFindByIdAndUpdate = Job.findByIdAndUpdate;
  let updatePayload;

  Recruiter.findOne = () => ({
    select: async () => ({ ...recruiterPayload(), _id: "recruiter-id" }),
  });
  Job.findById = async () => ({
    _id: "mongo-job-id",
    recruiterId: "recruiter-id",
    status: "DRAFT",
  });
  Job.findByIdAndUpdate = (id, update) => {
    updatePayload = update;
    return {
      populate() {
        return this;
      },
      then(resolve) {
        resolve({ _id: id, ...update });
      },
    };
  };

  try {
    await updateJobService("mongo-job-id", {
      jobId: "CLIENT_SUPPLIED_ID",
      status: "DRAFT",
    }, { id: "user-id", role: "recruiter" });

    assert.equal(updatePayload.jobId, undefined);
  } finally {
    Recruiter.findOne = originalRecruiterFindOne;
    Job.findById = originalJobFindById;
    Job.findByIdAndUpdate = originalJobFindByIdAndUpdate;
  }
});

test("legacy jobs are backfilled with unique generated job IDs", async () => {
  const originalJobFind = Job.find;
  const originalJobUpdateOne = Job.updateOne;
  const originalFindOneAndUpdate = JobCounter.findOneAndUpdate;
  let sequence = 0;
  const updates = [];

  Job.find = (filter) => {
    if (filter?.jobId?.$exists === false) {
      return {
        select() {
          return this;
        },
        sort() {
          return this;
        },
        lean: async () => [{ _id: "legacy-1" }, { _id: "legacy-2" }],
      };
    }

    return { select: () => ({ lean: async () => [] }) };
  };
  Job.updateOne = async (filter, update) => {
    updates.push({ filter, update });
    return { acknowledged: true };
  };
  JobCounter.findOneAndUpdate = async () => ({ sequence: ++sequence });

  try {
    await backfillLegacyJobIds();

    assert.equal(updates.length, 2);
    assert.equal(updates[0].update.$set.jobId, "HSPJ01");
    assert.equal(updates[1].update.$set.jobId, "HSPJ02");
    assert.equal(updates[0].filter.jobId.$exists, false);
  } finally {
    Job.find = originalJobFind;
    Job.updateOne = originalJobUpdateOne;
    JobCounter.findOneAndUpdate = originalFindOneAndUpdate;
  }
});
