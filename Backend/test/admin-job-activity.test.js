import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

process.env.SKIP_DB_CONNECTION = "true";
process.env.JWT_SECRET = "test-secret";

const { default: Job } = await import("../src/modules/job/models/job.model.js");
const { default: Application } = await import(
  "../src/modules/application/models/application.model.js"
);
const { getAllJobsService } = await import(
  "../src/modules/admin/job-management/services/job-management.service.js"
);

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

test("getAllJobsService attaches dynamic application activity breakdown per job", async () => {
  const jobWithAppsId = new mongoose.Types.ObjectId();
  const jobWithoutAppsId = new mongoose.Types.ObjectId();

  const mockJobs = [
    {
      _id: jobWithAppsId,
      title: "Software Developer",
      workMode: "REMOTE",
      companyId: { organizationName: "Wyreflow Technology" },
      createdAt: new Date("2026-12-10T00:00:00.000Z"),
    },
    {
      _id: jobWithoutAppsId,
      title: "QA Engineer",
      workMode: "HYBRID",
      companyId: { organizationName: "Acme" },
      createdAt: new Date("2026-12-09T00:00:00.000Z"),
    },
  ];

  const findChain = {
    populate() {
      return findChain;
    },
    sort() {
      return Promise.resolve(mockJobs);
    },
  };

  let aggregatePipeline = null;

  await withStubs(
    [
      [Job, "find", () => findChain],
      [
        Application,
        "aggregate",
        async (pipeline) => {
          aggregatePipeline = pipeline;
          return [
            {
              _id: jobWithAppsId,
              totalApplications: 2,
              selected: 0,
              rejected: 1,
              pendingInterview: 1,
            },
          ];
        },
      ],
    ],
    async () => {
      const jobs = await getAllJobsService({});

      assert.ok(Array.isArray(aggregatePipeline), "Application.aggregate must be called");
      assert.equal(jobs.length, 2);

      assert.equal(jobs[0].application, 2);
      assert.equal(jobs[0].applicationCount, 2);
      assert.deepEqual(jobs[0].activity, {
        totalApplications: 2,
        selected: 0,
        rejected: 1,
        pendingInterview: 1,
      });

      assert.equal(jobs[1].application, 0);
      assert.equal(jobs[1].applicationCount, 0);
      assert.deepEqual(jobs[1].activity, {
        totalApplications: 0,
        selected: 0,
        rejected: 0,
        pendingInterview: 0,
      });
    }
  );
});
