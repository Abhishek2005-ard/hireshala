import test from "node:test";
import assert from "node:assert/strict";

process.env.SKIP_DB_CONNECTION = "true";
process.env.JWT_SECRET = "test-secret";

const { getRecruiterDashboardStatsService } = await import(
  "../src/modules/recruiter/services/dashboard.service.js"
);
const { getQuota } = await import(
  "../src/modules/recruiter/controllers/recruiter.controller.js"
);
const { deleteJobService } = await import(
  "../src/modules/job/services/job.service.js"
);
const { deleteInternshipService } = await import(
  "../src/modules/internship/services/internship.service.js"
);
const { default: Recruiter } = await import(
  "../src/modules/recruiter/models/recruiter.model.js"
);
const { default: Job } = await import("../src/modules/job/models/job.model.js");
const { default: Internship } = await import(
  "../src/modules/internship/models/internship.model.js"
);
const { default: Application } = await import(
  "../src/modules/application/models/application.model.js"
);
const { default: PricingModel } = await import(
  "../src/modules/admin/content-management/models/pricing-model.model.js"
);

const save = () => ({
  recruiterFindOne: Recruiter.findOne,
  recruiterUpdateOne: Recruiter.updateOne,
  jobCount: Job.countDocuments,
  jobFindById: Job.findById,
  jobDelete: Job.findByIdAndUpdate,
  internshipCount: Internship.countDocuments,
  internshipFindById: Internship.findById,
  internshipDelete: Internship.findByIdAndUpdate,
  appCount: Application.countDocuments,
  pricingFindOne: PricingModel.findOne,
});
const restore = (o) => {
  Recruiter.findOne = o.recruiterFindOne;
  Recruiter.updateOne = o.recruiterUpdateOne;
  Job.countDocuments = o.jobCount;
  Job.findById = o.jobFindById;
  Job.findByIdAndUpdate = o.jobDelete;
  Internship.countDocuments = o.internshipCount;
  Internship.findById = o.internshipFindById;
  Internship.findByIdAndUpdate = o.internshipDelete;
  Application.countDocuments = o.appCount;
  PricingModel.findOne = o.pricingFindOne;
};
const distinctQuery = (values) => ({ distinct: async () => values });
const recruiterQuery = (value) => ({ select: async () => value });

test("dashboard stats exposes deleted opportunities", async () => {
  const o = save();
  try {
    Recruiter.findOne = () => recruiterQuery({
      _id: "r1",
      deletedOpportunities: [{ deletedAt: new Date() }],
    });
    Job.countDocuments = async () => 2;
    Internship.countDocuments = async () => 1;
    Job.find = () => distinctQuery([]);
    Internship.find = () => distinctQuery([]);
    Application.countDocuments = async () => 0;
    const stats = await getRecruiterDashboardStatsService("user-id");
    assert.equal(stats.deletedOpportunities, 1);
    assert.equal(stats.activeOpportunities, 3);
  } finally {
    restore(o);
  }
});

test("quota includes opportunities deleted this month", async () => {
  const o = save();
  try {
    let payload;
    const res = { status: () => ({ json: (body) => { payload = body; } }) };
    Recruiter.findOne = () => recruiterQuery({
      _id: "r1",
      isAdminManaged: false,
      deletedOpportunities: [{ deletedAt: new Date() }],
    });
    Job.countDocuments = async () => 1;
    Internship.countDocuments = async () => 0;
    PricingModel.findOne = async ({ key }) =>
      key === "FREE_JOB_POST"
        ? { jobPostsPerMonth: 5, applicationsPerJob: 50 }
        : { price: 2999 };

    await getQuota({ user: { id: "user-id" } }, res, () => {});
    assert.equal(payload.data.used, 2);
    assert.equal(payload.data.remaining, 3);
  } finally {
    restore(o);
  }
});

test("deleting a job records the deleted opportunity", async () => {
  const o = save();
  let pushed = false;
  try {
    Recruiter.findOne = () => recruiterQuery({
      _id: "r1",
      personalEmail: "hr@acme.com",
      companyEmail: "",
    });
    Job.findById = async () => ({ _id: "j1", recruiterId: "r1" });
    Job.findByIdAndUpdate = async (_id, update) => ({ _id: "j1", ...update.$set });
    Recruiter.updateOne = async () => { pushed = true; };
    await deleteJobService("j1", "user-id");
    assert.equal(pushed, true);
  } finally {
    restore(o);
  }
});

test("deleting an internship records the deleted opportunity", async () => {
  const o = save();
  let pushed = false;
  try {
    Recruiter.findOne = () => recruiterQuery({ _id: "r1" });
    Internship.findById = async () => ({ _id: "i1", recruiterId: "r1" });
    Internship.findByIdAndUpdate = async (_id, update) => ({ _id: "i1", ...update.$set });
    Application.countDocuments = async () => 0;
    Recruiter.updateOne = async () => { pushed = true; };
    await deleteInternshipService("i1", { id: "user-id", role: "recruiter" });
    assert.equal(pushed, true);
  } finally {
    restore(o);
  }
});
