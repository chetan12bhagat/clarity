import assert from "node:assert/strict";
import test from "node:test";
import {
  checkAdminAccess,
  checkLoginRateLimit,
  recordFailedLogin,
  resetRateLimiterForTests,
  sanitizeRegistrationRole,
  shouldBypassMfaForDemo,
} from "./security.ts";

test("student cannot open /admin or pass admin access check", () => {
  const res = checkAdminAccess({ role: "student", isActive: true, mfaEnrolled: true });
  assert.equal(res.allowed, false);
  assert.equal(res.redirectTo, "/home?notice=no-access");
});

test("contributor is also rejected from /admin", () => {
  const res = checkAdminAccess({ role: "contributor", isActive: true, mfaEnrolled: true });
  assert.equal(res.allowed, false);
  assert.equal(res.redirectTo, "/home?notice=no-access");
});

test("registration always forces student role even if client sends role=admin", () => {
  assert.equal(sanitizeRegistrationRole("admin"), "student");
  assert.equal(sanitizeRegistrationRole("contributor"), "student");
  assert.equal(sanitizeRegistrationRole(undefined), "student");
});

test("rate limiting locks out after 5 failed login attempts", () => {
  resetRateLimiterForTests();
  const email = "student@college.edu";
  const ip = "203.0.113.10";

  for (let i = 0; i < 5; i++) {
    assert.equal(checkLoginRateLimit(email, ip).allowed, true);
    recordFailedLogin(email, ip);
  }

  const blocked = checkLoginRateLimit(email, ip);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterMinutes >= 1);
});

test("admin without MFA enrolled is forced to enroll before reaching /admin", () => {
  const res = checkAdminAccess({ role: "admin", isActive: true, mfaEnrolled: false });
  assert.equal(res.allowed, false);
  assert.equal(res.redirectTo, "/admin/mfa");

  const ok = checkAdminAccess({ role: "admin", isActive: true, mfaEnrolled: true });
  assert.equal(ok.allowed, true);
});

test("DEMO_MODE=false disables MFA bypass for demo accounts", () => {
  const prevDemo = process.env.DEMO_MODE;
  process.env.DEMO_MODE = "false";
  assert.equal(shouldBypassMfaForDemo("admin.demo@example.com"), false);
  process.env.DEMO_MODE = "true";
  assert.equal(shouldBypassMfaForDemo("admin.demo@example.com"), true);
  assert.equal(shouldBypassMfaForDemo("real.admin@college.edu"), false);
  process.env.DEMO_MODE = prevDemo;
});
