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

function setup(hasPhoto, scrollY = 0) {
  const documentEvents = new Map();
  const windowEvents = new Map();
  const classes = new Set();
  const header = {
    classList: {
      add: (name) => classes.add(name),
      toggle: (name, active) =>
        active ? classes.add(name) : classes.delete(name),
    },
  };
  const window = {
    scrollY,
    addEventListener: (name, listener) => windowEvents.set(name, listener),
    removeEventListener: (name, listener) => {
      assert.equal(windowEvents.get(name), listener);
      windowEvents.delete(name);
    },
  };
  const document = {
    querySelector: (selector) =>
      selector === "[data-reveal-on-scroll]" && hasPhoto ? header : null,
    addEventListener: (name, listener) => documentEvents.set(name, listener),
  };
  vm.runInNewContext(ts.transpileModule(script, {}).outputText, {
    document,
    window,
  });
  documentEvents.get("astro:page-load")();
  return { classes, window, windowEvents, documentEvents };
}

test("写真付きトップは80pxを超えるとヘッダーを表示し、先頭へ戻ると隠す", () => {
  const state = setup(true);
  assert.ok(state.classes.has("scroll-header"));
  assert.ok(!state.classes.has("is-visible"));
  for (const [scrollY, visible] of [
    [80, false],
    [81, true],
    [0, false],
  ]) {
    state.window.scrollY = scrollY;
    state.windowEvents.get("scroll")();
    assert.equal(state.classes.has("is-visible"), visible);
  }
  state.documentEvents.get("astro:before-swap")();
  assert.equal(state.windowEvents.size, 0);
});

test("スクロール位置の復元と、写真なし・ほかのページの通常ヘッダーを扱う", () => {
  assert.ok(setup(true, 200).classes.has("is-visible"));
  const state = setup(false);
  assert.equal(state.classes.size, 0);
  assert.equal(state.windowEvents.size, 0);
});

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
