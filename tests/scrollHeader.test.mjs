import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";

const script = readFileSync(
  new URL("../src/layouts/BaseLayout.astro", import.meta.url),
  "utf8",
)
  .split("<script>")[1]
  .split("</script>")[0];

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
