import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { publicUser, requireSessionSecret, sessionDatabaseConfig, requireBusinessSession } from "../server/security-config.ts";

const db = readFileSync(new URL("../server/db.ts", import.meta.url), "utf8");
const auth = readFileSync(new URL("../server/auth.ts", import.meta.url), "utf8");
const ignore = readFileSync(new URL("../.gitignore", import.meta.url), "utf8");
const middleware = readFileSync(new URL("../server/middlewares/log.ts", import.meta.url), "utf8");

test("application database requires and passes the configured DATABASE_URL", () => {
  assert.match(db, /const databaseUrl = process\.env\.DATABASE_URL/);
  assert.match(db, /if \(!databaseUrl\)/);
  assert.match(db, /new Client\(\{ connectionString: databaseUrl \}\)/);
  assert.doesNotMatch(db, /password\s*:\s*["'][^"']+["']/);
});

test("session database uses explicit credentials and rejects missing or malformed configuration", () => {
  for (const url of [undefined, "", "https://example.invalid/", "postgres://localhost/db",
    "postgres://fixture@localhost", "postgres://fixture@/db"]) {
    assert.throws(() => sessionDatabaseConfig(url), /DATABASE_URL/);
  }
  assert.match(auth, /new pg\.Pool\(sessionDatabaseConfig\(process\.env\.DATABASE_URL\)\)/);
  assert.doesNotMatch(auth, /rejectUnauthorized\s*:\s*false/);
});

test("session database requires verified TLS off loopback", () => {
  const local = sessionDatabaseConfig("postgresql://fixture:dummy@127.0.0.1:5433/hotel_ci");
  assert.equal(local.user, "fixture");
  assert.equal(local.password, "dummy");
  assert.equal(local.database, "hotel_ci");
  assert.equal(local.port, 5433);
  assert.equal(local.ssl, false);
  assert.equal(sessionDatabaseConfig("postgres://fixture@[::1]/hotel_ci").ssl, false);
  assert.deepEqual(sessionDatabaseConfig("postgres://fixture:dummy@example.invalid/hotel_ci").ssl,
    { rejectUnauthorized: true });
});

test("session secret validates the configured value before use", () => {
  for (const secret of [undefined, "", "short", " ".repeat(40), "x".repeat(31)]) {
    assert.throws(() => requireSessionSecret(secret), /SESSION_SECRET/);
  }
  const secret = "x".repeat(32);
  assert.equal(requireSessionSecret(secret), secret);
  assert.match(auth, /const sessionSecret = requireSessionSecret\(process\.env\.SESSION_SECRET\)/);
  assert.match(auth, /secret: sessionSecret/);
});

test("local environment files are ignored but the template is tracked", () => {
  assert.match(ignore, /^\.env$/m);
  assert.match(ignore, /^\.env\.\*$/m);
  assert.match(ignore, /^!\.env\.example$/m);
});

test("public profile explicitly excludes password and future sensitive fields", () => {
  const user = { id: 7, username: "fixture", password: "dummy-hash", token: "dummy-token" };
  assert.deepEqual(publicUser(user), { id: 7, username: "fixture" });
  assert.match(auth, /\.status\(201\)\.json\(publicUser\(user\)\)/);
  assert.match(auth, /\.status\(200\)\.json\(publicUser\(user\)\)/);
  assert.match(auth, /res\.json\(publicUser\(req\.user\)\)/);
  assert.doesNotMatch(auth, /\.json\(req\.user\)/);
});

test("structured HTTP request logging omits query-string values", () => {
  assert.match(middleware, /path: req\.path/);
  assert.doesNotMatch(middleware, /req\.(?:originalUrl|url|query)\b/);
});

const routes = readFileSync(new URL("../server/routes.ts", import.meta.url), "utf8");

test("business-session guard denies unauthenticated requests without entering handlers", () => {
  for (const req of [{}, { isAuthenticated: () => false }]) {
    let status, body, called = 0;
    const res = { status(code) { status = code; return this; }, json(value) { body = value; } };
    requireBusinessSession(req, res, () => called++);
    assert.equal(status, 401);
    assert.deepEqual(body, { message: "Authentication required" });
    assert.equal(called, 0);
  }
});

test("business-session guard lets authenticated requests continue", () => {
  let called = 0;
  requireBusinessSession({ isAuthenticated: () => true }, {
    status() { assert.fail("must not deny authenticated request"); }
  }, () => called++);
  assert.equal(called, 1);
});

test("all business routers follow the authentication boundary", () => {
  const setup = routes.indexOf("setupAuth(app)");
  const guard = routes.indexOf('app.use("/api", requireBusinessSession)');
  assert.ok(setup >= 0 && guard > setup);
  for (const router of ["guestRoutes", "roomRoutes", "staffRoutes", "bookingRoutes", "paymentRoutes", "statisticsRoutes"]) {
    assert.ok(routes.indexOf('app.use("/api", ' + router + ')') > guard, router);
  }
});

test("authentication log calls never interpolate submitted usernames or exception text", () => {
  for (const line of auth.split("\n").filter(line => /\blog\(/.test(line))) {
    assert.doesNotMatch(line, /\$\{(?:username|(?:error|err|loginErr)\.message)\}/);
  }
});
