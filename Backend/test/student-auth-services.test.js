import assert from "node:assert/strict";
import test, { mock } from "node:test";

process.env.JWT_SECRET = "test-secret";
process.env.GOOGLE_CLIENT_ID = "google-test-client";

const state = {};
const resetState = () => {
  state.otpRecord = { otpHash: "hash", attempts: 0, isVerified: false };
  state.compareResult = true;
  state.incremented = [];
  state.marked = [];
  state.deleted = [];
  state.registeredUser = null;
  state.googleUser = null;
  state.emailUser = null;
  state.createdGoogleUser = {
    _id: { toString: () => "google-user-id" },
    email: "new@example.com",
    role: "student",
    provider: "GOOGLE",
  };
  state.createdCandidateUser = {
    _id: "new-candidate-user",
    email: "new@example.com",
    role: "candidate",
    isActive: true,
  };
  state.googlePayload = {
    sub: "google-sub",
    email: "new@example.com",
    given_name: "Aarav",
    family_name: "Sharma",
  };
  state.createdGooglePayload = undefined;
  state.googleError = null;
  state.candidate = { firstName: "Existing", lastName: "Student" };
  state.candidateError = null;
  state.findCandidateError = null;
  state.candidateCreates = [];
  state.welcomeCalls = [];
  state.welcomeEmailCalls = [];
  state.welcomeEmailError = null;
  state.loggerErrors = [];
  state.savedStudentAccounts = [];
  state.createdCandidateAccountData = [];
  state.userUpdates = [];
  state.refreshTokens = [];
};

resetState();

mock.module(new URL("../src/modules/auth/repositories/auth.repository.js", import.meta.url).href, {
  namedExports: {
    findUserByEmailWithoutPassword: async () => state.registeredUser,
    findUserByGoogleId: async () => state.googleUser,
    findUserByEmail: async () => state.emailUser,
    createGoogleUser: async (data) => {
      state.createdGooglePayload = data;
      return state.createdGoogleUser;
    },
  },
});

mock.module(new URL("../src/modules/auth/models/user.model.js", import.meta.url).href, {
  defaultExport: {
    findOne: async () => state.candidateExistingUser || null,
    createStudentAccount: async (data) => {
      state.createdCandidateAccountData.push(data);
      return {
        ...state.createdCandidateUser,
        ...data,
      };
    },
    saveStudentAccount: async (user) => {
      state.savedStudentAccounts.push(user);
      user.studentId = "HS000001";
      return user;
    },
    updateOne: async (...args) => {
      state.userUpdates.push(args);
      return { acknowledged: true };
    },
  },
});

mock.module(new URL("../src/modules/candidate/repositories/candidate.repository.js", import.meta.url).href, {
  defaultExport: {
    createCandidate: async (candidate) => {
      state.candidateCreates.push(candidate);
      if (state.candidateError) throw state.candidateError;
      return candidate;
    },
    findCandidateByUserId: async () => {
      if (state.findCandidateError) throw state.findCandidateError;
      return state.candidate;
    },
    createCandidateProfile: async (candidate) => candidate,
    findByUserId: async () => null,
    getProfile: async () => null,
    updateSection: async () => null,
    updateProfileStatus: async () => null,
    updateResume: async () => null,
    removeResume: async () => null,
    getDashboardData: async () => null,
  },
});

mock.module(new URL("../src/utils/otpRedis.util.js", import.meta.url).href, {
  namedExports: {
    getOtp: async () => state.otpRecord,
    incrementOtpAttempts: async (...args) => state.incremented.push(args),
    markOtpVerified: async (...args) => state.marked.push(args),
    deleteOtp: async (...args) => state.deleted.push(args),
    consumeVerifiedOtps: async () => true,
    storeOtp: async () => true,
  },
});

mock.module("bcrypt", {
  defaultExport: { compare: async () => state.compareResult },
});

mock.module("google-auth-library", {
  namedExports: {
    OAuth2Client: class {
      async verifyIdToken() {
        if (state.googleError) throw state.googleError;
        return { getPayload: () => state.googlePayload };
      }
    },
  },
});

mock.module(new URL("../src/utils/jwt.util.js", import.meta.url).href, {
  namedExports: {
    generateAccessToken: () => "access-token",
    generateRefreshToken: () => "refresh-token",
  },
});

mock.module(new URL("../src/utils/refreshTokenRedis.util.js", import.meta.url).href, {
  namedExports: {
    storeRefreshToken: async (...args) => state.refreshTokens.push(args),
  },
});

mock.module(new URL("../src/modules/notification/services/welcome-notification.service.js", import.meta.url).href, {
  namedExports: {
    createWelcomeNotification: async (...args) => state.welcomeCalls.push(args),
  },
});

mock.module(new URL("../src/services/email.service.js", import.meta.url).href, {
  namedExports: {
    sendWelcomeEmail: async (...args) => {
      state.welcomeEmailCalls.push(args);
      if (state.welcomeEmailError) throw state.welcomeEmailError;
    },
  },
});

mock.module(new URL("../src/config/logger.config.js", import.meta.url).href, {
  defaultExport: {
    error: (...args) => state.loggerErrors.push(args),
  },
});

const { OTP_PURPOSE } = await import("../src/constants/otp.constant.js");
const { verifyOtpService } = await import("../src/modules/auth/services/verifyotp.service.js");
const { googleLoginService } = await import("../src/modules/auth/services/google.service.js");
const candidateService = (await import("../src/modules/candidate/services/candidate.service.js")).default;

test.beforeEach(() => resetState());

test("verify OTP rejects missing, used, and exhausted codes", async () => {
  state.otpRecord = null;
  await assert.rejects(
    verifyOtpService({ email: "student@example.com", otp: "1234", purpose: OTP_PURPOSE.REGISTER }),
    { statusCode: 404 }
  );

  state.otpRecord = { isVerified: true, attempts: 0 };
  await assert.rejects(
    verifyOtpService({ email: "student@example.com", otp: "1234", purpose: OTP_PURPOSE.REGISTER }),
    { statusCode: 400, message: "OTP already verified" }
  );

  state.otpRecord = { isVerified: false, attempts: 5 };
  await assert.rejects(
    verifyOtpService({ email: "student@example.com", otp: "1234", purpose: OTP_PURPOSE.REGISTER }),
    { statusCode: 400, message: "Too many attempts. Request new OTP" }
  );
});

test("verify OTP increments attempts for an invalid code and does not mark it verified", async () => {
  state.compareResult = false;
  await assert.rejects(
    verifyOtpService({ email: " Student@Example.com ", otp: "wrong", purpose: OTP_PURPOSE.REGISTER }),
    { statusCode: 400, message: "Invalid OTP" }
  );
  assert.deepEqual(state.incremented, [["student@example.com", OTP_PURPOSE.REGISTER]]);
  assert.deepEqual(state.marked, []);
});

test("successful registration OTP assigns a missing studentId and preserves its OTP", async () => {
  state.registeredUser = {
    role: "student",
    studentId: "",
    save: async () => assert.fail("student ID helper should save this account"),
  };

  const result = await verifyOtpService({
    email: " Student@Example.com ",
    otp: "1234",
    purpose: OTP_PURPOSE.REGISTER,
  });

  assert.deepEqual(result, { message: "OTP verified successfully" });
  assert.equal(state.registeredUser.isEmailVerified, true);
  assert.equal(state.registeredUser.studentId, "HS000001");
  assert.deepEqual(state.marked, [["student@example.com", OTP_PURPOSE.REGISTER]]);
  assert.deepEqual(state.deleted, []);
});

test("registration OTP saves an already identified account and tolerates a missing account", async () => {
  let saves = 0;
  state.registeredUser = {
    role: "student",
    studentId: "HS000002",
    async save() {
      saves += 1;
    },
  };
  await verifyOtpService({
    email: "student@example.com",
    otp: "1234",
    purpose: OTP_PURPOSE.REGISTER,
  });
  assert.equal(saves, 1);
  assert.equal(state.savedStudentAccounts.length, 0);

  state.registeredUser = null;
  state.marked = [];
  await verifyOtpService({
    email: "missing@example.com",
    otp: "1234",
    purpose: OTP_PURPOSE.REGISTER,
  });
  assert.equal(state.marked.length, 1);
});

test("phone and preserved-purpose OTPs skip registration updates and deletion", async () => {
  state.otpRecord = { otpHash: "hash", attempts: 0, isVerified: false };
  await verifyOtpService({ phone: " +15551234567 ", otp: "1234", purpose: OTP_PURPOSE.REGISTER });
  assert.deepEqual(state.marked, [["+15551234567", OTP_PURPOSE.REGISTER]]);
  assert.deepEqual(state.deleted, []);

  state.marked = [];
  await verifyOtpService({
    email: "student@example.com",
    otp: "1234",
    purpose: OTP_PURPOSE.LOGIN,
  });
  assert.deepEqual(state.deleted, [["student@example.com", OTP_PURPOSE.LOGIN]]);

  state.deleted = [];
  await verifyOtpService({
    email: "student@example.com",
    otp: "1234",
    purpose: OTP_PURPOSE.CHANGE_EMAIL_CURRENT,
  });
  assert.deepEqual(state.deleted, []);
});

test("Google login converts token verification errors into a client error", async () => {
  state.googleError = new Error("invalid token");
  await assert.rejects(googleLoginService("bad-token"), {
    statusCode: 400,
    message: "Invalid Google token",
  });
});

test("Google signup creates a student, profile, notification, and tokens", async () => {
  state.googlePayload = {
    sub: "new-sub",
    email: "new@example.com",
    given_name: "A",
    family_name: "",
  };

  const result = await googleLoginService("valid-token");

  assert.equal(state.createdGooglePayload.role, "student");
  assert.equal(state.createdGooglePayload.provider, "GOOGLE");
  assert.equal(state.candidateCreates[0].firstName, "A ");
  assert.equal(state.candidateCreates[0].lastName, "A ");
  assert.deepEqual(state.welcomeEmailCalls, [["new@example.com", "A A"]]);
  assert.equal(state.welcomeCalls.length, 1);
  assert.equal(result.user.firstName, "A ");
  assert.equal(result.user.lastName, "A ");
  assert.equal(result.accessToken, "access-token");
  assert.equal(result.refreshToken, "refresh-token");
  assert.deepEqual(state.refreshTokens, [["google-user-id", "refresh-token"]]);
  assert.equal(state.userUpdates.length, 1);
});

test("Google signup succeeds and logs when welcome email delivery fails", async () => {
  state.welcomeEmailError = new Error("SMTP unavailable");

  const result = await googleLoginService("valid-token");

  assert.equal(result.user.email, "new@example.com");
  assert.equal(state.candidateCreates.length, 1);
  assert.equal(state.loggerErrors.length, 1);
});

test("Google signup uses the default name when profile names are absent", async () => {
  state.googlePayload = { sub: "new-sub", email: "new@example.com" };

  const result = await googleLoginService("valid-token");

  assert.equal(state.candidateCreates[0].firstName, "User");
  assert.equal(state.candidateCreates[0].lastName, "User");
  assert.equal(result.user.firstName, "User");
  assert.equal(result.user.lastName, "User");
});

test("Google signup derives names from the full Google profile name", async () => {
  state.googlePayload = {
    sub: "new-sub",
    email: "new@example.com",
    name: "Priya Nair",
  };

  const result = await googleLoginService("valid-token");

  assert.equal(result.user.firstName, "Priya");
  assert.equal(result.user.lastName, "Nair");
});

test("Google login links a local student account and reads its candidate profile", async () => {
  const user = {
    _id: { toString: () => "local-user" },
    email: "local@example.com",
    role: "student",
    provider: "LOCAL",
    studentId: "",
    save: async () => assert.fail("student ID helper should save this account"),
  };
  state.emailUser = user;
  state.candidate = { firstName: "Sam", lastName: "Lee" };

  const result = await googleLoginService("valid-token");

  assert.equal(user.googleId, "google-sub");
  assert.equal(user.studentId, "HS000001");
  assert.equal(result.user.firstName, "Sam");
  assert.equal(result.user.lastName, "Lee");
  assert.equal(state.candidateCreates.length, 0);
});

test("Google login by Google ID fills a missing student ID", async () => {
  const user = {
    _id: { toString: () => "google-existing-user" },
    email: "existing@example.com",
    role: "student",
    provider: "GOOGLE",
  };
  state.googleUser = user;
  state.candidate = { firstName: "Existing", lastName: "Student" };

  const result = await googleLoginService("valid-token");

  assert.equal(state.savedStudentAccounts.length, 1);
  assert.equal(state.welcomeEmailCalls.length, 0);
  assert.equal(state.savedStudentAccounts[0], user);
  assert.equal(user.studentId, "HS000001");
  assert.equal(result.user.firstName, "Existing");
});

test("Google login saves an already identified local user without regenerating the ID", async () => {
  let saves = 0;
  state.emailUser = {
    _id: { toString: () => "local-user" },
    email: "local@example.com",
    role: "student",
    provider: "LOCAL",
    studentId: "HS000002",
    async save() {
      saves += 1;
    },
  };
  state.candidate = null;

  const result = await googleLoginService("valid-token");

  assert.equal(saves, 1);
  assert.equal(state.savedStudentAccounts.length, 0);
  assert.equal(result.user.firstName, "");
  assert.equal(result.user.lastName, "");
});

test("Google login keeps an existing non-local email account", async () => {
  state.emailUser = {
    _id: { toString: () => "existing-user" },
    email: "existing@example.com",
    role: "student",
    provider: "GOOGLE",
    studentId: "HS000003",
    async save() {
      assert.fail("non-local Google users should not be relinked");
    },
  };
  state.candidate = { firstName: "Existing", lastName: "User" };

  const result = await googleLoginService("valid-token");

  assert.equal(result.user.firstName, "Existing");
  assert.equal(state.createdGooglePayload, undefined);
});

test("Google signup propagates candidate creation errors", async (t) => {
  state.candidateError = new Error("candidate write failed");
  t.mock.method(console, "error", () => {});

  await assert.rejects(googleLoginService("valid-token"), /candidate write failed/);
});

test("Google login tolerates a failed lookup for an existing candidate profile", async (t) => {
  state.googleUser = {
    _id: { toString: () => "existing-user" },
    email: "existing@example.com",
    role: "student",
    provider: "GOOGLE",
  };
  state.findCandidateError = new Error("profile lookup failed");
  t.mock.method(console, "error", () => {});

  const result = await googleLoginService("valid-token");

  assert.equal(result.user.firstName, "");
  assert.equal(result.user.lastName, "");
});

test("candidate registration rejects existing profiles and creates profiles for existing accounts", async () => {
  const existingUser = {
    _id: "existing-user",
    email: "student@example.com",
    role: "student",
    isActive: true,
    password: "",
  };
  let profileExists = true;
  let userExists = true;
  const originalFindOne = (await import("../src/modules/auth/models/user.model.js")).default.findOne;
  const User = (await import("../src/modules/auth/models/user.model.js")).default;
  const originalCreateCandidate = (await import("../src/modules/candidate/repositories/candidate.repository.js")).default.createCandidate;
  const originalFindCandidateByUserId = (await import("../src/modules/candidate/repositories/candidate.repository.js")).default.findCandidateByUserId;
  const CandidateRepository = (await import("../src/modules/candidate/repositories/candidate.repository.js")).default;
  User.findOne = async () => (userExists ? existingUser : null);
  CandidateRepository.findCandidateByUserId = async () => (profileExists ? { _id: "profile" } : null);
  CandidateRepository.createCandidate = async (data) => data;

  try {
    await assert.rejects(
      candidateService.registerCandidate({
        firstName: "Sam",
        lastName: "Lee",
        email: "student@example.com",
        password: "pass",
      }),
      { statusCode: 409 }
    );

    profileExists = false;
    const result = await candidateService.registerCandidate({
      firstName: "Sam",
      lastName: "Lee",
      email: "student@example.com",
      password: "pass",
    });
    assert.equal(result.user.id, existingUser._id);
    assert.equal(existingUser.studentId, "HS000001");
    assert.equal(state.savedStudentAccounts.length, 1);
    assert.deepEqual(state.welcomeEmailCalls, [["student@example.com", "Sam Lee"]]);

    state.welcomeEmailError = new Error("SMTP unavailable");
    userExists = false;
    const newResult = await candidateService.registerCandidate({
      firstName: "New",
      lastName: "Student",
      email: "new@example.com",
      password: "pass",
    });
    assert.equal(newResult.candidate.firstName, "New");
    assert.equal(state.createdCandidateAccountData[0].role, "candidate");
    assert.deepEqual(state.welcomeEmailCalls[1], ["new@example.com", "New Student"]);
    assert.equal(state.loggerErrors.length, 1);
  } finally {
    User.findOne = originalFindOne;
    CandidateRepository.createCandidate = originalCreateCandidate;
    CandidateRepository.findCandidateByUserId = originalFindCandidateByUserId;
  }
});
