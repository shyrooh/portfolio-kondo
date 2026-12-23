import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { test } from "node:test";
import ts from "typescript";

const script = readFileSync(
  new URL("../src/components/PhotoArchive.astro", import.meta.url),
  "utf8",
).match(/<script>([\s\S]*?)<\/script>/)[1];
function setup() {
  function element(properties = {}) {
    return {
      dataset: {},
      children: [],
      addEventListener(name, fn) {
        this[name] = fn;
      },
      replaceChildren() {
        this.children = [];
      },
      append(child) {
        this.children.push(child);
      },
      focus() {
        this.focused = true;
      },
      ...properties,
    };
  }
  class Image {
    alt = "確認済みの説明";
    cloneNode() {
      return new Image();
    }
  }
  const filter = element();
  const close = element();
  const steps = [-1, 1].map((step) =>
    element({ dataset: { step: String(step) } }),
  );
  const view = element();
  const status = element();
  const dialog = element({
    open: false,
    showModal() {
      this.open = true;
    },
    close() {
      this.open = false;
      this["close-event"]?.();
    },
  });
  dialog.addEventListener = (name, fn) => {
    dialog[name === "close" ? "close-event" : name] = fn;
  };
  const figures = Array.from({ length: 8 }, (_, i) => {
    const link = element();
    const figure = element({
      hidden: i >= 6,
      dataset: { regionMatch: i === 7 ? "false" : "true" },
      querySelector(selector) {
        return selector === "img"
          ? new Image()
          : selector === "figcaption"
            ? { cloneNode: () => ({ textContent: "撮影地" }) }
            : link;
      },
    });
    link.closest = () => figure;
    return figure;
  });
  const selectors = {
    dialog,
    "[data-photo-view]": view,
    '[role="status"]': status,
    "[data-close]": close,
  };
  let Component;
  class Element {
    querySelector(selector) {
      return selectors[selector];
    }
    querySelectorAll(selector) {
      return selector === "[data-step]" ? steps : figures;
    }
    closest() {
      return filter;
    }
  }
  vm.runInNewContext(
    ts.transpileModule(script, {
      compilerOptions: { target: ts.ScriptTarget.ES2022 },
    }).outputText,
    {
      HTMLElement: Element,
      HTMLImageElement: Image,
      AbortController,
      customElements: {
        get() {},
        define(_name, component) {
          Component = component;
        },
      },
    },
  );
  const album = new Component();
  album.connectedCallback();
  const open = (index) =>
    figures[index]
      .querySelector("[data-photo-open]")
      .click({ preventDefault() {} });
  return { album, open, figures, dialog, filter, view, status, close, steps };
}

test("拡大は地域全件を順に巡り、端で停止し、閉じると元の写真へ戻る", () => {
  const ui = setup();
  ui.open(5);
  assert.equal(ui.dialog.open, true);
  assert.equal(ui.status.textContent, "6 / 7");
  ui.steps[1].click();
  assert.equal(ui.status.textContent, "7 / 7");
  assert.equal(ui.steps[1].disabled, true);
  assert.equal(ui.view.children[0].alt, "確認済みの説明");
  assert.equal(ui.view.children[0].loading, "eager");
  ui.dialog.keydown({ key: "ArrowRight", preventDefault() {} });
  assert.equal(ui.status.textContent, "7 / 7");
  ui.dialog.keydown({ key: "ArrowLeft", preventDefault() {} });
  assert.equal(ui.status.textContent, "6 / 7");
  ui.close.click();
  assert.equal(ui.dialog.open, false);
  assert.equal(ui.figures[5].querySelector("[data-photo-open]").focused, true);
  assert.equal(ui.view.children.length, 0);
});

test("絞り込み変更は対象と件数を同期し、表示写真が対象外なら閉じる", () => {
  const ui = setup();
  ui.open(0);
  ui.figures[6].dataset.regionMatch = "false";
  ui.filter["region-filter-change"]();
  assert.equal(ui.status.textContent, "1 / 6");
  assert.equal(ui.steps[0].disabled, true);
  ui.figures[0].dataset.regionMatch = "false";
  ui.figures[0].hidden = true;
  ui.filter["region-filter-change"]();
  assert.equal(ui.dialog.open, false);
  assert.equal(
    ui.figures[0].querySelector("[data-photo-open]").focused,
    undefined,
  );
});
