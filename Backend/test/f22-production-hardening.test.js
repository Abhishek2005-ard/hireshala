import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import os from "node:os";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendDir = path.resolve(__dirname, "..");
const envConfigUrl = pathToFileURL(path.join(backendDir, "src/config/env.config.js")).href;

const runEnvSubprocess = (extraEnv = {}) => {
  const cleanEnv = { ...process.env };
  delete cleanEnv.NODE_ENV;
  delete cleanEnv.JWT_SECRET;
  delete cleanEnv.SKIP_DB_CONNECTION;
  delete cleanEnv.SWAGGER_ENABLED;
  Object.assign(cleanEnv, extraEnv);

  return spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `import env from ${JSON.stringify(envConfigUrl)}; console.log(JSON.stringify({ NODE_ENV: env.NODE_ENV, SWAGGER_ENABLED: env.SWAGGER_ENABLED }));`,
    ],
    { cwd: os.tmpdir(), env: cleanEnv, encoding: "utf8" }
  );
};

const parseLastJsonLine = (stdout) => {
  const lines = String(stdout || "").trim().split(/\r?\n/).filter(Boolean);
  return JSON.parse(lines[lines.length - 1]);
};

test("F-22: Swagger is disabled by default in production and requires explicit SWAGGER_ENABLED=true", () => {
  const strongSecret = "prod-secret-minimum-32-characters-long-1234";
  const prodDefault = runEnvSubprocess({
    NODE_ENV: "production",
    JWT_SECRET: strongSecret,
  });
  assert.equal(prodDefault.status, 0, prodDefault.stderr);
  assert.equal(parseLastJsonLine(prodDefault.stdout).SWAGGER_ENABLED, false);

  const prodEnabled = runEnvSubprocess({
    NODE_ENV: "production",
    JWT_SECRET: strongSecret,
    SWAGGER_ENABLED: "true",
  });
  assert.equal(prodEnabled.status, 0, prodEnabled.stderr);
  assert.equal(parseLastJsonLine(prodEnabled.stdout).SWAGGER_ENABLED, true);

  const devDefault = runEnvSubprocess({
    NODE_ENV: "development",
  });
  assert.equal(devDefault.status, 0, devDefault.stderr);
  assert.equal(parseLastJsonLine(devDefault.stdout).SWAGGER_ENABLED, true);

  const testDisabled = runEnvSubprocess({
    NODE_ENV: "test",
    SWAGGER_ENABLED: "false",
  });
  assert.equal(testDisabled.status, 0, testDisabled.stderr);
  assert.equal(parseLastJsonLine(testDisabled.stdout).SWAGGER_ENABLED, false);
});

test("F-22: Missing or blank JWT_SECRET fails startup in production while preserving SKIP_DB_CONNECTION and test workflows", () => {
  const missingProd = runEnvSubprocess({
    NODE_ENV: "production",
    MONGODB_URI: "mongodb://localhost:27017/test",
  });
  assert.notEqual(missingProd.status, 0);
  assert.match(missingProd.stderr + missingProd.stdout, /JWT_SECRET/);

  const blankProd = runEnvSubprocess({
    NODE_ENV: "production",
    MONGODB_URI: "mongodb://localhost:27017/test",
    JWT_SECRET: "   ",
  });
  assert.notEqual(blankProd.status, 0);

  const shortProd = runEnvSubprocess({
    NODE_ENV: "production",
    MONGODB_URI: "mongodb://localhost:27017/test",
    JWT_SECRET: "short-secret-under-32-chars",
  });
  assert.notEqual(shortProd.status, 0);
  assert.match(shortProd.stderr + shortProd.stdout, /32 characters/);

  const strongProd = runEnvSubprocess({
    NODE_ENV: "production",
    MONGODB_URI: "mongodb://localhost:27017/test",
    JWT_SECRET: "prod-secret-minimum-32-characters-long-1234",
  });
  assert.equal(strongProd.status, 0, strongProd.stderr);

  const skipDb = runEnvSubprocess({
    NODE_ENV: "production",
    SKIP_DB_CONNECTION: "true",
  });
  assert.equal(skipDb.status, 0, skipDb.stderr);

  const testEnv = runEnvSubprocess({
    NODE_ENV: "test",
  });
  assert.equal(testEnv.status, 0, testEnv.stderr);
});

test("F-22: verifyToken supports zero-downtime JWT_VERIFY_SECRETS rotation and rejects forged or expired tokens", () => {
  const jwtUtilUrl = pathToFileURL(path.join(backendDir, "src/utils/jwt.util.js")).href;
  const cleanEnv = {
    ...process.env,
    NODE_ENV: "test",
    SKIP_DB_CONNECTION: "true",
    JWT_SECRET: "new-primary-secret-at-least-32-chars-abc",
    JWT_VERIFY_SECRETS: "old-rotated-secret-at-least-32-chars-xyz",
  };

  const res = spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `
        import jwt from "jsonwebtoken";
        import { generateAccessToken, verifyToken } from ${JSON.stringify(jwtUtilUrl)};

        const primaryToken = generateAccessToken({ _id: "u1", email: "a@b.com", role: "student" }, "s1");
        const rotatedToken = jwt.sign({ id: "u2", role: "student" }, "old-rotated-secret-at-least-32-chars-xyz", { expiresIn: "5m" });
        const forgedToken = jwt.sign({ id: "u3", role: "admin" }, "attacker-secret-not-in-rotation-list", { expiresIn: "5m" });
        const expiredRotated = jwt.sign({ id: "u4", role: "student" }, "old-rotated-secret-at-least-32-chars-xyz", { expiresIn: "-5s" });

        let forgedRejected = false;
        try { verifyToken(forgedToken); } catch { forgedRejected = true; }

        let expiredRejected = false;
        try { verifyToken(expiredRotated); } catch (e) { expiredRejected = e.name === "TokenExpiredError"; }

        console.log(JSON.stringify({
          primaryId: verifyToken(primaryToken).id,
          rotatedId: verifyToken(rotatedToken).id,
          forgedRejected,
          expiredRejected,
        }));
      `,
    ],
    { cwd: backendDir, env: cleanEnv, encoding: "utf8" }
  );

  assert.equal(res.status, 0, res.stderr);
  const parsed = parseLastJsonLine(res.stdout);
  assert.equal(parsed.primaryId, "u1");
  assert.equal(parsed.rotatedId, "u2");
  assert.equal(parsed.forgedRejected, true);
  assert.equal(parsed.expiredRejected, true);
});

test("F-22: Production app returns 404 for /api-docs.json by default and enforces 1mb/4mb JSON limits", async () => {
  const cleanEnv = { ...process.env };
  delete cleanEnv.SWAGGER_ENABLED;
  cleanEnv.NODE_ENV = "production";
  cleanEnv.SKIP_DB_CONNECTION = "true";
  cleanEnv.JWT_SECRET = "test-secret";

  const appUrl = pathToFileURL(path.join(backendDir, "src/app.js")).href;
  const docsProbe = spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `
        import http from "node:http";
        import app from ${JSON.stringify(appUrl)};
        const server = http.createServer(app);
        await new Promise((r) => server.listen(0, "127.0.0.1", r));
        const { port } = server.address();
        const res = await fetch(\`http://127.0.0.1:\${port}/api-docs.json\`);
        console.log(JSON.stringify({ status: res.status }));
        server.close();
        process.exit(0);
      `,
    ],
    { cwd: os.tmpdir(), env: cleanEnv, encoding: "utf8" }
  );
  assert.equal(docsProbe.status, 0, docsProbe.stderr);
  const lastJsonLine = docsProbe.stdout.trim().split(/\r?\n/).pop();
  assert.equal(JSON.parse(lastJsonLine).status, 404);

  process.env.NODE_ENV = "production";
  process.env.SKIP_DB_CONNECTION = "true";
  process.env.JWT_SECRET = "test-secret";
  delete process.env.SWAGGER_ENABLED;

  const { default: app } = await import("../src/app.js");
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Oversized >1mb JSON payload on general route rejected with 413
    const bigGeneralBody = JSON.stringify({ email: "a@b.com", pad: "x".repeat(1.2 * 1024 * 1024) });
    const generalBigRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: bigGeneralBody,
    });
    assert.equal(generalBigRes.status, 413);

    // 2. Base64 company logo (~2MB) on /api/v1/companies passes 4mb parser (reaches auth 401, not 413)
    const companyLogoBody = JSON.stringify({
      companyName: "Acme",
      logo: `data:image/png;base64,${"A".repeat(2 * 1024 * 1024)}`,
    });
    const companyOkRes = await fetch(`${baseUrl}/api/v1/companies/admin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: companyLogoBody,
    });
    assert.notEqual(companyOkRes.status, 413);
    assert.equal(companyOkRes.status, 401);

    // 3. Oversized >4mb JSON payload on /api/v1/companies rejected with 413
    const companyTooBigBody = JSON.stringify({
      companyName: "Acme",
      logo: `data:image/png;base64,${"A".repeat(4.5 * 1024 * 1024)}`,
    });
    const companyBigRes = await fetch(`${baseUrl}/api/v1/companies/admin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: companyTooBigBody,
    });
    assert.equal(companyBigRes.status, 413);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
