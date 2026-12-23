import assert from "node:assert/strict";
import { test } from "node:test";
import { localeFromPath, localizedPath } from "../src/lib/i18n.ts";

test("language routes preserve article IDs and never double-prefix", () => {
  for (const path of [
    "/",
    "/vision/",
    "/reports/",
    "/reports/example/",
    "/gallery/",
    "/about/",
    "/contact/",
  ]) {
    const english = localizedPath(path, "en");
    assert.equal(localeFromPath(english), "en");
    assert.equal(localizedPath(english, "en"), english);
    assert.equal(localizedPath(english, "ja"), path);
  }
  assert.equal(localeFromPath("/english/"), "ja");
  assert.equal(localeFromPath("/en"), "en");
});

test("hreflang excludes untranslated stubs and unknown pages", async () => {
  const { translationAvailable } = await import("../src/lib/i18n.ts");
  const data = {
    profile: {},
    gallery: [],
    contacts: [],
    reports: [
      { id: "ready", translated: true },
      { id: "missing", translated: false },
    ],
  };
  assert.equal(translationAvailable("/en/reports/ready/", data), true);
  assert.equal(translationAvailable("/reports/missing/", data), false);
  assert.equal(translationAvailable("/en/404/", data), false);
  assert.equal(translationAvailable("/about/", data), false);
  assert.equal(translationAvailable("/reports/", data), true);
});
