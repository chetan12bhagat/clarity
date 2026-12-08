import assert from "node:assert/strict";
import test from "node:test";
import {
  absoluteUrl,
  getOldHostRedirect,
  isAllowedAuthRedirect,
  SITE_URL,
} from "./site.ts";

test("absoluteUrl handles paths with and without leading slashes", () => {
  assert.equal(absoluteUrl("/login"), `${SITE_URL}/login`);
  assert.equal(absoluteUrl("login"), `${SITE_URL}/login`);
  assert.equal(absoluteUrl("/"), `${SITE_URL}/`);
});

test("getOldHostRedirect returns 308 target preserving path and query", () => {
  const prev = process.env.OLD_HOSTS;
  process.env.OLD_HOSTS = "clarity-old.vercel.app, legacy.example.com";

  const target = getOldHostRedirect(
    "https://clarity-old.vercel.app/subjects/anatomy?tab=papers",
    "clarity-old.vercel.app"
  );
  assert.equal(target, `${SITE_URL}/subjects/anatomy?tab=papers`);

  const preview = getOldHostRedirect(
    "https://clarity-git-feat-chetan.vercel.app/home",
    "clarity-git-feat-chetan.vercel.app"
  );
  assert.equal(preview, null);

  process.env.OLD_HOSTS = prev;
});

test("isAllowedAuthRedirect rejects unlisted external domains", () => {
  assert.equal(isAllowedAuthRedirect("/home"), true);
  assert.equal(isAllowedAuthRedirect(`${SITE_URL}/auth/callback`), true);
  assert.equal(isAllowedAuthRedirect("https://evil-phish.example.com/steal"), false);
  assert.equal(isAllowedAuthRedirect("//evil-phish.example.com"), false);
});
