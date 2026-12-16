import test, { after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import mongoose from "mongoose";

import Internship from "../src/modules/internship/models/internship.model.js";
import SavedInternship from "../src/modules/internship/models/saved-internship.model.js";
import InternshipReport from "../src/modules/internship/models/internship-report.model.js";
import InternshipEvent from "../src/modules/internship/models/internship-event.model.js";
import Company from "../src/modules/company/models/company.model.js";
import Recruiter from "../src/modules/recruiter/models/recruiter.model.js";
import Application from "../src/modules/application/models/application.model.js";
import Candidate from "../src/modules/candidate/models/candidate.model.js";
import env from "../src/config/env.config.js";
import {
  suggestionsQuerySchema,
  trendingQuerySchema,
  closingSoonQuerySchema,
  reportBodySchema,
  eventBodySchema,
  analyticsQuerySchema,
  publicInternshipQuerySchema,
  paginationQuerySchema,
} from "../src/modules/internship/validations/internship.validation.js";
import {
  saveInternshipService,
  unsaveInternshipService,
  getSavedInternshipsService,
  getApplicationStatusService,
  reportInternshipService,
  recordEventService,
  getRecommendedService,
  getInternshipAnalyticsService,
  scoreInternship,
} from "../src/modules/internship/services/internship-engagement.service.js";
import {
  getFiltersService,
  getSimilarService,
  getCompanyInternshipsService,
  getClosingSoonService,
  getTrendingService,
  getSuggestionsService,
} from "../src/modules/internship/services/internship-discovery.service.js";

const oid = () => new mongoose.Types.ObjectId();
const chain = (result) => {
  const q = { calls: {} };
  for (const m of ["sort", "skip", "limit", "select", "populate"]) q[m] = (...a) => ((q.calls[m] = a), q);
  q.lean = async () => result;
  q.then = (res, rej) => Promise.resolve(result).then(res, rej);
  return q;
};
const stub = (obj, name, fn) => {
  const old = obj[name];
  obj[name] = fn;
  return () => (obj[name] = old);
};
const withStubs = async (list, fn) => {
  const undo = list.map(([o, n, f]) => stub(o, n, f));
  try { return await fn(); } finally { undo.forEach((u) => u()); }
};
const rejects = (p, status, code) =>
  assert.rejects(p, (e) => e.statusCode === status && (!code || e.code === code));

const published = { _id: oid(), department: "Eng", category: "Soft", location: "Pune" };
const findOnePublished = (v = published) => [Internship, "findOne", () => chain(v)];

/* ------------------------------ validation -------------------------------- */
test("validation: suggestions, trending, closing-soon, report, event, analytics, list filters", () => {
  assert.equal(suggestionsQuerySchema.safeParse({ q: "a" }).success, false);
  assert.equal(suggestionsQuerySchema.safeParse({ q: " ab " }).data.q, "ab");
  assert.equal(suggestionsQuerySchema.safeParse({ q: "x".repeat(51) }).success, false);
  assert.deepEqual(trendingQuerySchema.parse({}), { days: 7, limit: 10 });
  assert.equal(trendingQuerySchema.safeParse({ days: 99 }).success, false);
  assert.deepEqual(closingSoonQuerySchema.parse({}), { days: 3, page: 1, limit: 10 });
  assert.equal(closingSoonQuerySchema.safeParse({ days: 0 }).success, false);
  assert.equal(reportBodySchema.parse({ reason: "spam" }).reason, "SPAM");
  assert.equal(reportBodySchema.safeParse({ reason: "rude" }).success, false);
  assert.equal(reportBodySchema.safeParse({ reason: "SPAM", note: "x".repeat(501) }).success, false);
  assert.equal(eventBodySchema.safeParse({ type: "click" }).success, true);
  assert.equal(eventBodySchema.safeParse({ type: "hack" }).success, false);
  assert.equal(analyticsQuerySchema.safeParse({ from: "2026-02-01", to: "2026-01-01" }).success, false);
  assert.equal(analyticsQuerySchema.safeParse({ from: "2020-01-01", to: "2026-01-01" }).success, false);
  assert.equal(analyticsQuerySchema.safeParse({}).success, true);
  assert.equal(paginationQuerySchema.safeParse({ page: "0" }).success, false);
  const q = publicInternshipQuerySchema.parse({ featured: "true", sort: "stipend", minStipend: "5000", location: "Pune" });
  assert.equal(q.featured, true); assert.equal(q.sort, "stipend"); assert.equal(q.minStipend, 5000);
  assert.equal(publicInternshipQuerySchema.safeParse({ sort: "random" }).success, false);
  assert.equal(publicInternshipQuerySchema.safeParse({ minStipend: "-1" }).success, false);
});

/* --------------------------------- scoring -------------------------------- */
test("recommendation score weights skills, role, location, domain, mode", () => {
  const i = { title: "Node Backend Intern", skills: ["Node", "SQL", "Go"], location: "Pune", department: "Engineering", workMode: "REMOTE" };
  const p = { skills: ["node", " sql"], preferredRoles: ["backend"], preferredLocations: ["PUNE"], preferredDomains: ["engineering"], workMode: "remote" };
  assert.equal(scoreInternship(i, p), 6 + 4 + 3 + 2 + 1);
  assert.equal(scoreInternship(i, {}), 0);
});

/* ------------------------------- saved APIs -------------------------------- */
test("save: 404 when not published; idempotent; unsave never errors", async () => {
  const uid = oid();
  await withStubs([findOnePublished(null)], () => rejects(saveInternshipService(uid, oid()), 404, "INTERNSHIP_NOT_FOUND"));
  await withStubs([findOnePublished(), [SavedInternship, "updateOne", async () => ({ upsertedCount: 1 })]], async () => {
    assert.deepEqual(await saveInternshipService(uid, oid()), { saved: true, alreadySaved: false });
  });
  await withStubs([findOnePublished(), [SavedInternship, "updateOne", async () => ({ upsertedCount: 0 })]], async () => {
    assert.deepEqual(await saveInternshipService(uid, oid()), { saved: true, alreadySaved: true });
  });
  await withStubs([[SavedInternship, "deleteOne", async () => ({ deletedCount: 0 })]], async () => {
    assert.deepEqual(await unsaveInternshipService(uid, oid()), { saved: false });
  });
});

test("saved list: drops deleted internships, flags closed ones, paginates", async () => {
  const live = { _id: oid(), status: "PUBLISHED", applicationDeadline: new Date(Date.now() + 864e5) };
  const closed = { _id: oid(), status: "CLOSED", applicationDeadline: new Date(Date.now() + 864e5) };
  const expired = { _id: oid(), status: "PUBLISHED", applicationDeadline: new Date(Date.now() - 864e5) };
  const rows = [live, closed, null, expired].map((i) => ({ internshipId: i, createdAt: new Date() }));
  await withStubs([[SavedInternship, "find", () => chain(rows)], [SavedInternship, "countDocuments", async () => 4]], async () => {
    const r = await getSavedInternshipsService(oid(), { page: 1, limit: 10 });
    assert.deepEqual(r.internships.map((i) => i.isAvailable), [true, false, false]);
    assert.equal(r.pagination.total, 4);
  });
});

/* --------------------------- application status --------------------------- */
test("application-status: applied/saved flags, 404 for unknown internship", async () => {
  const uid = oid(), iid = oid();
  await withStubs([[Internship, "findById", async () => null]], () => rejects(getApplicationStatusService(uid, iid), 404));
  await withStubs([
    [Internship, "findById", async () => ({ _id: iid })],
    [Application, "findOne", () => chain({ status: "SHORTLISTED", appliedAt: new Date(0) })],
    [SavedInternship, "find", () => chain([{ internshipId: iid }])],
  ], async () => {
    const r = await getApplicationStatusService(uid, iid);
    assert.equal(r.applied, true); assert.equal(r.status, "SHORTLISTED"); assert.equal(r.saved, true);
  });
  await withStubs([
    [Internship, "findById", async () => ({ _id: iid })],
    [Application, "findOne", () => chain(null)],
    [SavedInternship, "find", () => chain([])],
  ], async () => {
    const r = await getApplicationStatusService(uid, iid);
    assert.deepEqual([r.applied, r.status, r.saved], [false, null, false]);
  });
});

/* ---------------------------------- report -------------------------------- */
test("report: first ok, duplicate -> 409, unpublished -> 404", async () => {
  const uid = oid(), iid = oid();
  await withStubs([findOnePublished(), [InternshipReport, "create", async () => ({})]], async () => {
    assert.deepEqual(await reportInternshipService(uid, iid, { reason: "SPAM" }), { reported: true });
  });
  await withStubs([findOnePublished(), [InternshipReport, "create", async () => { throw Object.assign(new Error("dup"), { code: 11000 }); }]],
    () => rejects(reportInternshipService(uid, iid, { reason: "SPAM" }), 409, "INTERNSHIP_ALREADY_REPORTED"));
  await withStubs([findOnePublished(null)], () => rejects(reportInternshipService(uid, iid, { reason: "SPAM" }), 404));
});

/* ---------------------------------- events -------------------------------- */
test("events: logged-in uses user id, anonymous uses visitor key", async () => {
  const seen = [];
  await withStubs([findOnePublished(), [InternshipEvent, "create", async (d) => seen.push(d)]], async () => {
    const iid = oid(), uid = oid();
    await recordEventService(iid, "click", { user: { id: uid }, visitorKey: "v1" });
    await recordEventService(iid, "impression", { user: undefined, visitorKey: "v1" });
  });
  assert.equal(seen[0].visitorKey, seen[0].user.toString());
  assert.equal(seen[1].user, null); assert.equal(seen[1].visitorKey, "v1");
  await withStubs([findOnePublished(null)], () => rejects(recordEventService(oid(), "click", { visitorKey: "v" }), 404));
});

/* ------------------------------- recommended ------------------------------ */
test("recommended: ranks by preferences, excludes saved/applied, falls back when no profile", async () => {
  const a = { _id: oid(), title: "Python Intern", skills: ["python"], location: "Delhi" };
  const b = { _id: oid(), title: "Node Intern", skills: ["node"], location: "Pune" };
  let excluded;
  const common = (prefs) => [
    [Candidate, "findOne", () => chain(prefs)],
    [SavedInternship, "find", () => chain([{ internshipId: "S" }])],
    [Application, "find", () => chain([{ internshipId: "A" }])],
    [Internship, "find", (q) => ((excluded = q._id.$nin), chain([a, b]))],
  ];
  await withStubs(common({ preferences: { skills: ["node"], preferredLocations: ["pune"] } }), async () => {
    const r = await getRecommendedService(oid(), { limit: 5 });
    assert.equal(r.personalized, true);
    assert.equal(r.internships[0]._id, b._id); assert.equal(r.internships[0].matchScore, 6);
    assert.deepEqual(excluded, ["S", "A"]);
  });
  await withStubs(common(null), async () => {
    const r = await getRecommendedService(oid(), { limit: 1 });
    assert.equal(r.personalized, false); assert.equal(r.internships.length, 1);
  });
});

/* -------------------------------- analytics ------------------------------- */
test("analytics: owner ok, other recruiter 403, admin ok, unknown 404; CTR + totals", async () => {
  const iid = oid(), rid = oid();
  const internship = { _id: iid, recruiterId: rid, views: 42 };
  const data = [
    [Internship, "findById", async () => internship],
    [InternshipEvent, "aggregate", async (p) => (p[1]?.$group?._id?.day ? [{ _id: { day: "2026-11-01", type: "click" }, count: 2 }]
      : [{ _id: "impression", total: 10, unique: 7 }, { _id: "click", total: 2, unique: 2 }, { _id: "apply_started", total: 1, unique: 1 }])],
    [Application, "aggregate", async () => [{ _id: "APPLIED", count: 3 }, { _id: "SELECTED", count: 1 }]],
    [SavedInternship, "countDocuments", async () => 5],
  ];
  await withStubs([...data, [Recruiter, "findOne", () => chain({ _id: rid })]], async () => {
    const r = await getInternshipAnalyticsService({ id: oid(), role: "recruiter" }, iid, {});
    assert.equal(r.impressions, 10); assert.equal(r.uniqueVisitors, 7); assert.equal(r.clickThroughRate, 0.2);
    assert.equal(r.applications, 4); assert.equal(r.saves, 5); assert.equal(r.views, 42);
    assert.deepEqual(r.timeline, [{ date: "2026-11-01", impression: 0, click: 2, apply_started: 0 }]);
  });
  await withStubs([...data, [Recruiter, "findOne", () => chain({ _id: oid() })]],
    () => rejects(getInternshipAnalyticsService({ id: oid(), role: "recruiter" }, iid, {}), 403, "INTERNSHIP_NOT_OWNER"));
  await withStubs(data, async () => {
    assert.equal((await getInternshipAnalyticsService({ id: oid(), role: "admin" }, iid, {})).applications, 4);
  });
  await withStubs([[Internship, "findById", async () => null]], () => rejects(getInternshipAnalyticsService({ role: "admin" }, iid, {}), 404));
});

/* ------------------------------ discovery APIs ---------------------------- */
test("filters: shapes facets and stipend range", async () => {
  await withStubs([[Internship, "aggregate", async () => [{
    departments: [{ _id: "Eng", count: 2 }], categories: [], locations: [{ _id: "Pune", count: 1 }],
    workModes: [], durations: [], stipend: [{ min: 1000, max: 9000 }], total: [{ count: 3 }] }]]], async () => {
    const r = await getFiltersService();
    assert.equal(r.total, 3); assert.deepEqual(r.departments, [{ value: "Eng", count: 2 }]);
    assert.deepEqual(r.stipend, { min: 1000, max: 9000 });
  });
  await withStubs([[Internship, "aggregate", async () => [{}]]], async () => {
    assert.deepEqual((await getFiltersService()).stipend, { min: 0, max: 0 });
  });
});

test("suggestions: regex is escaped; companies without open internships are dropped", async () => {
  const c1 = { _id: oid(), organizationName: "Acme" }, c2 = { _id: oid(), organizationName: "Acorn" };
  let pat;
  await withStubs([
    [Internship, "aggregate", async (p) => ((pat ||= p[0].$match.title), [{ _id: "Acme Dev", count: 1 }])],
    [Company, "find", () => chain([c1, c2])],
    [Internship, "distinct", async () => [c1._id]],
  ], async () => {
    const r = await getSuggestionsService("a.*(");
    assert.equal(pat.test("zzz"), false); assert.equal(pat.test("a.*("), true);
    assert.deepEqual(r.companies, ["Acme"]);
  });
});

test("similar / company / closing-soon / trending", async () => {
  await withStubs([findOnePublished(null)], () => rejects(getSimilarService(oid(), { limit: 6 }), 404));
  await withStubs([findOnePublished(), [Internship, "aggregate", async (p) => p], [Internship, "populate", async (r) => r]], async () => {
    const pipe = (await getSimilarService(oid(), { limit: 3 })).internships;
    assert.equal(pipe[0].$match._id.$ne.toString(), published._id.toString());
    assert.ok(pipe[0].$match.$or.length === 3);
  });
  await withStubs([[Company, "exists", async () => null]], () => rejects(getCompanyInternshipsService(oid(), { page: 1, limit: 5 }), 404, "COMPANY_NOT_FOUND"));
  await withStubs([[Company, "exists", async () => ({ _id: 1 })], [Internship, "find", () => chain([{ title: "x" }])], [Internship, "countDocuments", async () => 11]], async () => {
    const r = await getCompanyInternshipsService(oid(), { page: 2, limit: 5 });
    assert.equal(r.pagination.totalPages, 3); assert.equal(r.internships.length, 1);
  });
  let query;
  await withStubs([[Internship, "find", (q) => ((query = q), chain([]))], [Internship, "countDocuments", async () => 0]], async () => {
    await getClosingSoonService({ days: 2, page: 1, limit: 10 });
    const { $gte, $lte } = query.applicationDeadline;
    assert.ok($lte - $gte <= 2 * 864e5 + 50 && $lte > $gte);
    assert.equal(query.status, "PUBLISHED");
  });
  await withStubs([[InternshipEvent, "aggregate", async () => []], [Internship, "find", () => chain([{ _id: oid(), title: "viewed" }])]], async () => {
    const r = await getTrendingService({ days: 7, limit: 2 });
    assert.equal(r.internships.length, 1);
  });
});

/* ------------------------------ HTTP route order -------------------------- */
test("HTTP: fixed paths are not swallowed by /:id; auth + validation enforced", async () => {
  const { default: app } = await import("../src/app.js");
  const srv = http.createServer(app).listen(0);
  await new Promise((r) => srv.once("listening", r));
  const base = `http://127.0.0.1:${srv.address().port}/api/v1/internship`;
  const id = String(oid());
  const call = async (m, p, body) => {
    const r = await fetch(base + p, { method: m, headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    return r.status;
  };
  try {
    // need login (401), NOT "invalid id" (400)
    for (const p of ["/saved", "/recommended", `/${id}/application-status`, `/recruiter/${id}/analytics`]) assert.equal(await call("GET", p), 401, p);
    assert.equal(await call("POST", `/${id}/save`), 401);
    assert.equal(await call("DELETE", `/${id}/save`), 401);
    assert.equal(await call("POST", `/${id}/report`, { reason: "SPAM" }), 401);
    // public + validation
    assert.equal(await call("GET", "/suggestions?q=a"), 400);
    assert.equal(await call("GET", "/suggestions"), 400);
    assert.equal(await call("GET", "/trending?days=99"), 400);
    assert.equal(await call("GET", "/closing-soon?days=0"), 400);
    assert.equal(await call("GET", "/company/not-an-id"), 400);
    assert.equal(await call("GET", "/not-an-id/similar"), 400);
    assert.equal(await call("POST", `/${id}/events`, { type: "bogus" }), 400);
    assert.equal(await call("GET", "/?sort=random"), 400);
    assert.equal(await call("GET", "/not-an-id"), 400); // old route still works
  } finally { srv.close(); }
});


/* --------------------- cache, lock, rate limit, indexes ------------------- */
import {
  cached,
  cacheKey,
  invalidatePublicListCache,
  withLock,
  setCacheClientForTests,
} from "../src/modules/internship/utils/internship.cache.js";
import { internshipRateLimit } from "../src/modules/internship/utils/internship.rateLimit.js";
import {
  closeExpiredInternshipsService,
  createInternshipService,
  getPublicInternships,
} from "../src/modules/internship/services/internship.service.js";

const fakeRedis = () => {
  const store = new Map();
  return {
    isOpen: true, store,
    get: async (k) => store.get(k) ?? null,
    set: async (k, v, o) => { if (o?.NX && store.has(k)) return null; store.set(k, v); return "OK"; },
    incr: async (k) => {
      const value = Number(store.get(k) || 0) + 1;
      store.set(k, String(value));
      return value;
    },
  };
};

test("cache: second call is served from cache; works without Redis", async () => {
  let loads = 0;
  const load = async () => (++loads, { n: loads });
  setCacheClientForTests(null);
  await cached("k", load); await cached("k", load);
  assert.equal(loads, 2); // no redis -> always loads
  setCacheClientForTests(fakeRedis());
  loads = 0;
  assert.deepEqual(await cached("k", load), { n: 1 });
  assert.deepEqual(await cached("k", load), { n: 1 });
  assert.equal(loads, 1);
  assert.equal(cacheKey("a", { b: 1, a: 2 }), cacheKey("a", { a: 2, b: 1 })); // key order does not matter
  setCacheClientForTests(null);
});

test("public list is cached per filter set", async () => {
  setCacheClientForTests(fakeRedis());
  let finds = 0;
  await withStubs([[Internship, "find", () => (finds++, chain([{ title: "x" }]))], [Internship, "countDocuments", async () => 1]], async () => {
    await getPublicInternships({ page: 1, limit: 10 });
    await getPublicInternships({ page: 1, limit: 10 });
    assert.equal(finds, 1);
    await getPublicInternships({ page: 2, limit: 10 });
    assert.equal(finds, 2);
  });
  setCacheClientForTests(null);
});

test("publishing an internship invalidates cached public lists", async () => {
  const redis = fakeRedis();
  const recruiterId = oid();
  const companyId = oid();
  const existing = { _id: oid(), title: "Existing internship" };
  const created = { _id: oid(), title: "New internship" };
  const originalMethods = {
    find: Internship.find,
    countDocuments: Internship.countDocuments,
    create: Internship.create,
    findOne: Recruiter.findOne,
  };
  const originalNodeEnv = env.NODE_ENV;
  const originalAutoPublish = env.AUTO_PUBLISH_INTERNSHIPS;
  let listLoads = 0;

  setCacheClientForTests(redis);
  env.NODE_ENV = "development";
  env.AUTO_PUBLISH_INTERNSHIPS = false;
  Internship.find = () => chain(++listLoads === 1 ? [existing] : [existing, created]);
  Internship.countDocuments = async () => listLoads === 1 ? 1 : 2;
  Internship.create = async () => created;
  Recruiter.findOne = () => ({ select: async () => ({ _id: recruiterId }) });

  try {
    const first = await getPublicInternships({ page: 1, limit: 10 });
    assert.equal(first.internships.length, 1);
    await getPublicInternships({ page: 1, limit: 10 });
    assert.equal(listLoads, 1);

    env.AUTO_PUBLISH_INTERNSHIPS = true;
    await createInternshipService(
      { title: "New internship", status: "UNDER_REVIEW" },
      { id: "recruiter-user", role: "recruiter" },
      { _id: companyId },
    );
    env.AUTO_PUBLISH_INTERNSHIPS = false;

    const refreshed = await getPublicInternships({ page: 1, limit: 10 });
    assert.equal(refreshed.internships.length, 2);
    assert.equal(listLoads, 2);
  } finally {
    Internship.find = originalMethods.find;
    Internship.countDocuments = originalMethods.countDocuments;
    Internship.create = originalMethods.create;
    Recruiter.findOne = originalMethods.findOne;
    env.NODE_ENV = originalNodeEnv;
    env.AUTO_PUBLISH_INTERNSHIPS = originalAutoPublish;
    setCacheClientForTests(null);
  }
});

test("expiry job: only one server copy runs it", async () => {
  const redis = fakeRedis();
  setCacheClientForTests(redis);
  let runs = 0;
  await withStubs([[Internship, "updateMany", async () => (runs++, { modifiedCount: 1 })]], async () => {
    assert.ok(await closeExpiredInternshipsService());
    assert.equal(await closeExpiredInternshipsService(), null); // lock still held -> skipped
    assert.equal(runs, 1);
    redis.store.clear();
    assert.ok(await closeExpiredInternshipsService());
    assert.equal(runs, 2);
  });
  assert.deepEqual(await withLock("x", 5, async () => 1), { ran: true, result: 1 });
  setCacheClientForTests(null);
});

test("rate limit: allows max, then 429 with Retry-After; separate IPs independent", () => {
  const limit = internshipRateLimit({ windowMs: 60000, max: 2 });
  const run = (ip) => { let err; const h = {}; limit({ ip }, { setHeader: (k, v) => (h[k] = v) }, (e) => (err = e)); return { err, h }; };
  assert.equal(run("1.1.1.1").err, undefined);
  assert.equal(run("1.1.1.1").err, undefined);
  const third = run("1.1.1.1");
  assert.equal(third.err.statusCode, 429); assert.equal(third.err.code, "RATE_LIMITED"); assert.ok(third.h["Retry-After"]);
  assert.equal(run("2.2.2.2").err, undefined);
});

test("model has the public-list and owner indexes", () => {
  const keys = Internship.schema.indexes().map(([k]) => Object.keys(k).join(","));
  assert.ok(keys.includes("status,isActive,applicationDeadline,createdAt,_id"));
  assert.ok(keys.includes("recruiterId,status,createdAt"));
  assert.ok(keys.includes("companyId,status,createdAt"));
});

/* ------------------------------ cursor paging ----------------------------- */
import { encodeCursor, decodeCursor } from "../src/modules/internship/utils/internship.utils.js";

test("cursor: round trip, rejects junk, only with sort=newest", () => {
  const item = { _id: oid(), createdAt: new Date("2026-11-01T10:00:00Z") };
  const back = decodeCursor(encodeCursor(item));
  assert.equal(back.createdAt.getTime(), item.createdAt.getTime());
  assert.equal(back.id, String(item._id));
  for (const bad of ["", "abc", "!!!", Buffer.from("x_y").toString("base64url")]) assert.equal(decodeCursor(bad), null);
  assert.equal(publicInternshipQuerySchema.safeParse({ cursor: "junk" }).success, false);
  const ok = publicInternshipQuerySchema.safeParse({ cursor: encodeCursor(item) });
  assert.equal(ok.success, true);
  assert.equal(publicInternshipQuerySchema.safeParse({ cursor: encodeCursor(item), sort: "stipend" }).success, false);
});

test("cursor: query continues after last item, no skip; nextCursor only on a full page", async () => {
  const rows = [oid(), oid()].map((_id, n) => ({ _id, title: "t" + n, createdAt: new Date(Date.now() - n * 1000) }));
  let q, chainObj;
  await withStubs([[Internship, "find", (query) => ((q = query), (chainObj = chain(rows)))], [Internship, "countDocuments", async () => 5]], async () => {
    const first = await getPublicInternships({ page: 1, limit: 2 });
    assert.ok(first.pagination.nextCursor);
    const next = await getPublicInternships({ page: 1, limit: 2, cursor: first.pagination.nextCursor });
    assert.equal(chainObj.calls.skip[0], 0);
    assert.equal(q.$and[0].$or.length, 2);
    assert.deepEqual(q.$and[0].$or[0].createdAt.$lt, decodeCursor(first.pagination.nextCursor).createdAt);
    const short = await getPublicInternships({ page: 1, limit: 5 });
    assert.equal(short.pagination.nextCursor, null);
  });
});

/* ------------------------------ final review ------------------------------ */
import { defaultAnalyticsRange } from "../src/modules/internship/repositories/internship-engagement.repository.js";
import { deleteInternship } from "../src/modules/internship/repositories/internship.repository.js";

test("analytics: a date-only `to` includes that whole day", () => {
  const r = defaultAnalyticsRange(new Date("2026-11-01T00:00:00Z"), new Date("2026-11-05T00:00:00Z"));
  assert.equal(r.to.toISOString(), "2026-11-05T23:59:59.999Z");
  const exact = new Date("2026-11-05T10:30:00Z");
  assert.equal(defaultAnalyticsRange(undefined, exact).to.getTime(), exact.getTime());
});

test("trending: each visitor counts once per internship and type", async () => {
  let pipeline;
  await withStubs([[InternshipEvent, "aggregate", async (p) => ((pipeline = p), [])], [Internship, "find", () => chain([])]], async () => {
    await getTrendingService({ days: 7, limit: 2 });
    assert.deepEqual(Object.keys(pipeline[1].$group._id), ["internshipId", "type", "visitor"]);
  });
});

test("delete internship also removes its saves, reports and events", async () => {
  const id = oid(), gone = [];
  await withStubs([
    [Internship, "findByIdAndUpdate", async () => ({ _id: id, status: "DELETED", isDeleted: true })],
    [SavedInternship, "deleteMany", async (f) => gone.push(["saved", f])],
    [InternshipReport, "deleteMany", async (f) => gone.push(["report", f])],
    [InternshipEvent, "deleteMany", async (f) => gone.push(["event", f])],
  ], async () => {
    assert.ok(await deleteInternship(id));
    assert.equal(gone.length, 3);
  });
  // clean-up failure must not fail the delete
  await withStubs([
    [Internship, "findByIdAndUpdate", async () => ({ _id: id, status: "DELETED", isDeleted: true })],
    [SavedInternship, "deleteMany", async () => { throw new Error("x"); }],
    [InternshipReport, "deleteMany", async () => ({})],
    [InternshipEvent, "deleteMany", async () => ({})],
  ], async () => assert.ok(await deleteInternship(id)));
});

import { candidateOnly, recruiterOrAdmin } from "../src/modules/internship/permissions/internship.permissions.js";

test("roles: candidate APIs reject recruiters/admins; analytics rejects candidates", () => {
  const run = (mw, role) => { let err; mw({ user: role ? { role } : undefined }, {}, (e) => (err = e)); return err?.statusCode; };
  assert.equal(run(candidateOnly, "candidate"), undefined);
  assert.equal(run(candidateOnly, "student"), undefined);
  assert.equal(run(candidateOnly, "recruiter"), 403);
  assert.equal(run(candidateOnly, "admin"), 403);
  assert.equal(run(candidateOnly, undefined), 401);
  assert.equal(run(recruiterOrAdmin, "recruiter"), undefined);
  assert.equal(run(recruiterOrAdmin, "admin"), undefined);
  assert.equal(run(recruiterOrAdmin, "candidate"), 403);
});

// Importing the whole app starts background timers; stop them so the run ends by itself.
after(() => {
  setTimeout(() => process.exit(process.exitCode || 0), 300).unref();
});
