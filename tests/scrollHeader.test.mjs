import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";
import { localizedPath } from "../src/lib/i18n.ts";

const script = readFileSync(
  new URL("../src/layouts/BaseLayout.astro", import.meta.url),
  "utf8",
)
  .split("<script>")[1]
  .split("</script>")[0]
  .replace(/^import .*;$/gm, "");

test("モバイルメニュー内の同一ページリンクを押すとメニューを閉じる", () => {
  const navEvents = new Map();
  let closed = false;
  const menu = {
    querySelector: (selector) =>
      selector === "nav"
        ? {
            addEventListener: (name, listener) => navEvents.set(name, listener),
          }
        : null,
    addEventListener() {},
    close: () => {
      closed = true;
    },
  };
  vm.runInNewContext(ts.transpileModule(script, {}).outputText, {
    document: {
      querySelector: (selector) => (selector === "#mobile-menu" ? menu : null),
      addEventListener: (_, listener) => listener(),
    },
  });
  navEvents.get("click")();
  assert.equal(closed, true);
});

test("language switching preserves CMS filter values and the current fragment", () => {
  const events = new Map();
  const link = {
    addEventListener: (type, listener) => events.set(type, listener),
  };
  const location = {
    pathname: "/en/gallery/city/",
    search: "?country=Japanese-country&page=2",
    hash: "",
  };
  vm.runInNewContext(ts.transpileModule(script, {}).outputText, {
    localizedPath,
    window: { location },
    document: {
      documentElement: { lang: "en" },
      querySelector: (selector) =>
        selector === "[data-language-switch]" ? link : null,
      addEventListener: (_, listener) => listener(),
    },
  });
  assert.equal(link.href, "/gallery/city/?country=Japanese-country&page=2");
  location.search = "?country=Japanese-country&page=3";
  events.get("focus")();
  assert.equal(link.href, "/gallery/city/?country=Japanese-country&page=3");
  location.hash = "#contact";
  events.get("click")();
  assert.equal(
    link.href,
    "/gallery/city/?country=Japanese-country&page=3#contact",
  );
});
