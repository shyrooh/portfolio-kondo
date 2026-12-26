import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { test } from "node:test";
import ts from "typescript";

const source = readFileSync(
  new URL("../src/components/GallerySlideshow.astro", import.meta.url),
  "utf8",
);
const script = source.match(/<script>([\s\S]*?)<\/script>/)[1];
function setup(length = 3, book = false) {
  const slides = Array.from({ length }, () => ({ hidden: false }));
  const links = slides.map((_slide, index) =>
    index === 1
      ? []
      : [
          {
            href: `/reports/report-${index}/`,
            cloneNode() {
              return { href: this.href };
            },
          },
        ],
  );
  slides.forEach((slide, index) => {
    slide.querySelectorAll = () => links[index];
  });
  const reportSections = slides.map(() => ({ hidden: false }));
  const currentReports = {
    hidden: true,
    children: [],
    replaceChildren(...children) {
      this.children = children;
    },
  };
  const status = {};
  const controls = { hidden: true };
  const buttons = [-1, 1].map((step) => ({
    dataset: { step: String(step) },
    addEventListener(_name, listener) {
      this.click = listener;
    },
  }));
  const listeners = {};
  class Element {
    dataset = {};
    querySelectorAll(selector) {
      return selector === "figure"
        ? slides
        : selector === ".photo-reports"
          ? reportSections
          : buttons;
    }
    querySelector(selector) {
      return selector === ".slide-controls"
        ? controls
        : selector === '[role="status"]'
          ? status
          : selector === "[data-current-reports]" && book
            ? currentReports
            : null;
    }
    addEventListener(name, listener) {
      listeners[name] = listener;
    }
  }
  let Component;
  vm.runInNewContext(
    ts.transpileModule(script, {
      compilerOptions: { target: ts.ScriptTarget.ES2022 },
    }).outputText,
    {
      HTMLElement: Element,
      CustomEvent,
      customElements: {
        get() {},
        define(_name, component) {
          Component = component;
        },
      },
    },
  );
  new Component().connectedCallback();
  return {
    slides,
    status,
    controls,
    buttons,
    listeners,
    currentReports,
    reportSections,
  };
}

test("写真集は先頭から1枚ずつ表示し、前後ボタン・矢印キー・スワイプで送れる", () => {
  const ui = setup();
  assert.deepEqual(
    ui.slides.map((slide) => slide.hidden),
    [false, true, true],
  );
  assert.equal(ui.status.textContent, "01 / 03");
  assert.equal(ui.controls.hidden, false);
  ui.buttons[1].click();
  assert.equal(ui.status.textContent, "02 / 03");
  let prevented = false;
  ui.listeners.keydown({
    key: "ArrowRight",
    preventDefault() {
      prevented = true;
    },
  });
  assert.equal(prevented, true);
  assert.equal(ui.status.textContent, "03 / 03");
  ui.buttons[1].click();
  assert.equal(ui.status.textContent, "01 / 03");
  ui.listeners.touchstart({ changedTouches: [{ clientX: 200 }] });
  ui.listeners.touchend({ changedTouches: [{ clientX: 100 }] });
  assert.equal(ui.status.textContent, "02 / 03");
  ui.listeners.touchstart({ changedTouches: [{ clientX: 100 }] });
  ui.listeners.touchend({ changedTouches: [{ clientX: 125 }] });
  assert.equal(ui.status.textContent, "02 / 03");
  ui.buttons[0].click();
  assert.equal(ui.status.textContent, "01 / 03");
});

test("写真が1枚ならページ送りを省略する", () => {
  const ui = setup(1);
  assert.equal(ui.controls.hidden, true);
  assert.equal(ui.slides[0].hidden, false);
  ui.listeners.keydown({ key: "ArrowLeft", preventDefault() {} });
  assert.equal(ui.status.textContent, "01 / 01");
});

test("拡大表示の移動に合わせて写真集の表示位置を同期する", () => {
  const ui = setup();
  ui.listeners["gallery-slideshow-reveal"](
    new CustomEvent("gallery-slideshow-reveal", { detail: ui.slides[2] }),
  );
  assert.equal(ui.status.textContent, "03 / 03");
  assert.deepEqual(
    ui.slides.map((slide) => slide.hidden),
    [true, true, false],
  );
  ui.listeners["gallery-slideshow-reveal"](
    new CustomEvent("gallery-slideshow-reveal", { detail: {} }),
  );
  assert.equal(ui.status.textContent, "03 / 03");
});

test("上部の記事リンクは表示中の写真に同期し、掲載先がなければ非表示にする", () => {
  const ui = setup(3, true);
  assert.equal(ui.currentReports.hidden, false);
  assert.equal(ui.currentReports.children[0].href, "/reports/report-0/");
  assert.ok(ui.reportSections.every((section) => section.hidden));
  ui.buttons[1].click();
  assert.equal(ui.currentReports.hidden, true);
  assert.equal(ui.currentReports.children.length, 0);
  ui.listeners["gallery-slideshow-reveal"](
    new CustomEvent("gallery-slideshow-reveal", { detail: ui.slides[2] }),
  );
  assert.equal(ui.currentReports.hidden, false);
  assert.equal(ui.currentReports.children[0].href, "/reports/report-2/");
});
