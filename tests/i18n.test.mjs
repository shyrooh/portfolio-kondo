import assert from "node:assert/strict";
import { test } from "node:test";
import { localeFromPath, localizedPath } from "../src/lib/i18n.ts";

test("language URLs preserve page IDs and fragments without double prefixing", () => {
  for (const path of [
    "/",
    "/reports/",
    "/reports/article/",
    "/gallery/city/",
    "/about/",
    "/#contact",
  ]) {
    const english = localizedPath(path, "en");
    assert.equal(localeFromPath(english), "en");
    assert.equal(localizedPath(english, "en"), english);
    assert.equal(localizedPath(english, "ja"), path);
  }
  assert.equal(localeFromPath("/english/"), "ja");
  assert.equal(localeFromPath("/en"), "en");
});
