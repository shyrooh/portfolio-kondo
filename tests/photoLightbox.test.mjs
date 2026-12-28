import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { test } from "node:test";
import ts from "typescript";

const source = readFileSync(
  new URL("../src/components/PhotoLightbox.astro", import.meta.url),
  "utf8",
);
const script = source.match(/<script>([\s\S]*?)<\/script>/)[1];
function element(properties = {}) {
  return {
    attributes: {},
    classList: { add() {} },
    closest: () => null,
    scrollIntoView(options) {
      this.scrolled = options;
    },
    listeners: {},
    addEventListener(name, listener) {
      this.listeners[name] = listener;
    },
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    dataset: {},
    toggleAttribute(name, enabled) {
      if (enabled) this.attributes[name] = "";
      else delete this.attributes[name];
    },
    removeAttribute(name) {
      delete this[name];
    },
    ...properties,
  };
}
function setup(alt = "写真の説明", reducedMotion = true, english = false) {
  const expanded = element();
  const viewport = element({
    clientWidth: 400,
    setPointerCapture(id) {
      this.captured = id;
    },
  });
  const track = element({
    style: {},
    animate(frames, options) {
      let finish, cancel;
      const finished = new Promise((resolve, reject) => {
        finish = resolve;
        cancel = reject;
      });
      this.animation = {
        frames,
        options,
        finished,
        finish,
        cancel: () => cancel(new Error("cancelled")),
      };
      return this.animation;
    },
  });
  const neighbors = [-1, 1].map((step) =>
    element({ dataset: { neighbor: String(step) } }),
  );
  const close = element();
  const controls = element();
  const status = element();
  const steps = [-1, 1].map((step) =>
    element({ dataset: { step: String(step) } }),
  );
  const filter = element({
    dispatchEvent(event) {
      this.revealed = event.detail;
      event.detail.hidden = false;
    },
  });
  const dialog = element({
    querySelector: (selector) =>
      ({
        "[data-expanded]": expanded,
        ".photo-viewport": viewport,
        ".photo-track": track,
        ".album-controls": controls,
        '[role="status"]': status,
        ".photo-close": close,
      })[selector],
    querySelectorAll: (selector) =>
      selector === "[data-neighbor]" ? neighbors : steps,
    showModal() {
      this.open = true;
    },
    close() {
      this.open = false;
      this.listeners.close();
    },
  });
  const image = element({
    currentSrc: "https://images.example/photo.jpg",
    src: "https://images.example/fallback.jpg",
    alt,
    closest: () => false,
    replaceWith(button) {
      this.button = button;
    },
  });
  const link = element();
  const linkedImage = element({
    src: "https://images.example/original.jpg",
    alt: "リンク付き写真",
    closest: (selector) => (selector === "a" ? link : null),
  });
  const buttonImage = element({ closest: () => true });
  const figures = Array.from({ length: 8 }, (_, i) =>
    element({
      hidden: i >= 6,
      dataset: { regionMatch: i === 7 ? "false" : "true" },
    }),
  );
  const albumImages = figures.map((figure, i) =>
    element({
      src: `https://images.example/${i}.jpg`,
      alt: `写真${i}`,
      closest(selector) {
        return selector === "figure"
          ? figure
          : selector === "button, a"
            ? this.button
            : null;
      },
      replaceWith(button) {
        this.button = button;
      },
    }),
  );
  const document = element({
    documentElement: { lang: english ? "en" : "ja" },
    querySelector: (selector) =>
      selector === "region-filter" ? filter : dialog,
    querySelectorAll: (selector) => {
      if (selector === ".photo-archive img") return albumImages;
      assert.equal(
        selector,
        ".photo-archive img, gallery-slideshow figure img, .article-body img",
      );
      return [image, linkedImage, buttonImage, ...albumImages];
    },
    createElement: () =>
      element({
        append(child) {
          this.child = child;
          this.closest = (selector) => child.closest(selector);
        },
        focus() {
          this.focused = true;
        },
      }),
  });
  vm.runInNewContext(
    ts.transpileModule(script, {
      compilerOptions: { target: ts.ScriptTarget.ES2022 },
    }).outputText,
    {
      document,
      CustomEvent,
      window: { matchMedia: () => ({ matches: reducedMotion }) },
    },
  );
  document.listeners["astro:page-load"]();
  return {
    image,
    linkedImage,
    buttonImage,
    link,
    expanded,
    viewport,
    track,
    neighbors,
    close,
    dialog,
    albumImages,
    figures,
    controls,
    status,
    steps,
    filter,
  };
}

test("写真をボタンで開き、画像クリックでは閉じず、背景とバツで閉じてフォーカスを戻す", () => {
  const { image, expanded, close, dialog } = setup();
  const button = image.button;
  assert.equal(button.child, image);
  assert.equal(button.attributes["aria-label"], "写真の説明を拡大表示");
  assert.equal(button.attributes["aria-haspopup"], "dialog");
  button.listeners.click({ preventDefault() {} });
  assert.equal(dialog.open, true);
  assert.equal(expanded.src, image.currentSrc);
  assert.equal(expanded.alt, image.alt);
  dialog.listeners.click({ target: expanded });
  assert.equal(dialog.open, true);
  dialog.listeners.click({ target: dialog });
  assert.equal(dialog.open, false);
  assert.equal(expanded.src, undefined);
  assert.equal(button.focused, true);
  assert.equal(button.scrolled, undefined);
  image.currentSrc = "";
  button.listeners.click({ preventDefault() {} });
  assert.equal(expanded.src, image.src);
  close.listeners.click();
  assert.equal(dialog.open, false);
});

test("記事写真の既存リンクでも開け、修飾キー付きリンク操作と既存ボタンは維持する", () => {
  const { link, linkedImage, buttonImage, expanded, dialog } = setup();
  assert.equal(buttonImage.button, undefined);
  assert.equal(link.attributes["aria-label"], "リンク付き写真を拡大表示");
  link.listeners.click({ metaKey: true });
  assert.equal(dialog.open, undefined);
  let prevented = false;
  link.listeners.click({
    preventDefault() {
      prevented = true;
    },
  });
  assert.equal(prevented, true);
  assert.equal(dialog.open, true);
  assert.equal(expanded.src, linkedImage.src);
});

test("代替テキストがない写真にも拡大操作の名前を付ける", () => {
  const { image } = setup("");
  assert.equal(image.button.attributes["aria-label"], "写真を拡大表示");
});

test("共通拡大表示で地域全件を巡り、端で停止し元の写真に戻る", () => {
  const ui = setup();
  ui.albumImages[5].button.listeners.click({ preventDefault() {} });
  assert.equal(ui.dialog.open, true);
  assert.equal(ui.controls.hidden, false);
  assert.equal(ui.status.textContent, "6 / 7");
  ui.steps[1].listeners.click();
  assert.equal(ui.status.textContent, "7 / 7");
  assert.equal(ui.expanded.alt, "写真6");
  assert.equal(ui.steps[1].disabled, true);
  ui.dialog.listeners.keydown({ key: "ArrowRight", preventDefault() {} });
  assert.equal(ui.status.textContent, "7 / 7");
  ui.dialog.listeners.keydown({ key: "ArrowLeft", preventDefault() {} });
  assert.equal(ui.status.textContent, "6 / 7");
  ui.close.listeners.click();
  assert.equal(ui.albumImages[5].button.focused, true);
  ui.image.button.listeners.click({ preventDefault() {} });
  assert.equal(ui.controls.hidden, true);
  assert.equal(ui.expanded.alt, ui.image.alt);
});

test("地域変更で共通拡大表示の件数を同期し、対象外になったら閉じる", () => {
  const ui = setup();
  ui.albumImages[0].button.listeners.click({ preventDefault() {} });
  ui.figures[6].dataset.regionMatch = "false";
  ui.filter.listeners["region-filter-change"]();
  assert.equal(ui.status.textContent, "1 / 6");
  assert.equal(ui.steps[0].disabled, true);
  ui.figures[0].dataset.regionMatch = "false";
  ui.figures[0].hidden = true;
  ui.filter.listeners["region-filter-change"]();
  assert.equal(ui.dialog.open, false);
  assert.equal(ui.albumImages[0].button.focused, undefined);
  assert.equal(ui.albumImages[0].button.scrolled, undefined);
});

test("ページを越える写真移動は一覧へ通知し、閉じると移動先写真へフォーカスする", () => {
  const ui = setup();
  ui.albumImages[5].button.listeners.click({ preventDefault() {} });
  ui.steps[1].listeners.click();
  assert.equal(ui.filter.revealed, ui.figures[6]);
  assert.equal(ui.expanded.alt, "写真6");
  ui.close.listeners.click();
  assert.equal(ui.albumImages[6].button.focused, true);
  assert.equal(ui.albumImages[6].button.scrolled.block, "center");
  assert.equal(ui.albumImages[6].button.scrolled.behavior, "instant");
  assert.equal(ui.albumImages[5].button.focused, undefined);
});

test("拡大画像の左右ドラッグで前後移動し、縦・微小・キャンセル・別ポインターは無視する", () => {
  const ui = setup();
  ui.albumImages[5].button.listeners.click({ preventDefault() {} });
  const start = (properties = {}) =>
    ui.viewport.listeners.pointerdown({
      pointerId: 1,
      clientX: 200,
      clientY: 100,
      isPrimary: true,
      button: 0,
      ...properties,
    });
  const end = (properties = {}) =>
    ui.viewport.listeners.pointerup({
      pointerId: 1,
      clientX: 100,
      clientY: 100,
      ...properties,
    });
  start();
  assert.equal(ui.viewport.captured, 1);
  end();
  assert.equal(ui.expanded.alt, "写真6");
  assert.equal(ui.filter.revealed, ui.figures[6]);
  start();
  end({ clientX: 300 });
  assert.equal(ui.expanded.alt, "写真5");
  for (const finish of [
    () => end({ clientX: 180 }),
    () => end({ clientY: 250 }),
    () => {
      ui.viewport.listeners.pointercancel();
      end();
    },
    () => {
      ui.viewport.listeners.lostpointercapture();
      end();
    },
    () => end({ pointerId: 2 }),
  ]) {
    start();
    finish();
    assert.equal(ui.expanded.alt, "写真5");
  }
  ui.viewport.listeners.pointercancel();
  start({ button: 2 });
  end();
  assert.equal(ui.expanded.alt, "写真5");
  start({ isPrimary: false });
  end();
  assert.equal(ui.expanded.alt, "写真5");
  ui.close.listeners.click();
  ui.image.button.listeners.click({ preventDefault() {} });
  start();
  end();
  assert.equal(ui.expanded.alt, ui.image.alt);
});

test("カルーセルは隣の写真を配置し、ドラッグ量に追従して切り替える", () => {
  const ui = setup();
  ui.albumImages[5].button.listeners.click({ preventDefault() {} });
  assert.equal(ui.neighbors[0].src, ui.albumImages[4].src);
  assert.equal(ui.neighbors[1].src, ui.albumImages[6].src);
  ui.viewport.listeners.pointerdown({
    pointerId: 1,
    clientX: 200,
    clientY: 100,
    isPrimary: true,
    button: 0,
  });
  ui.viewport.listeners.pointermove({
    pointerId: 1,
    clientX: 100,
    clientY: 100,
  });
  assert.equal(ui.track.style.transform, "translateX(-500px)");
  ui.viewport.listeners.pointerup({ pointerId: 1, clientX: 100, clientY: 100 });
  assert.equal(ui.expanded.alt, "写真6");
  assert.equal(ui.track.style.transform, "");
  assert.equal(ui.neighbors[1].hidden, true);
});

test("アニメーション完了で写真を確定し、途中で閉じた場合は移動を取り消す", async () => {
  const ui = setup("写真の説明", false);
  ui.albumImages[5].button.listeners.click({ preventDefault() {} });
  ui.steps[1].listeners.click();
  assert.equal(ui.expanded.alt, "写真5");
  assert.equal(ui.track.animation.frames[1].transform, "translateX(-800px)");
  ui.track.animation.finish();
  await Promise.resolve();
  assert.equal(ui.expanded.alt, "写真6");
  assert.equal(ui.filter.revealed, ui.figures[6]);
  ui.steps[0].listeners.click();
  ui.close.listeners.click();
  await Promise.resolve();
  assert.equal(ui.expanded.src, undefined);
  assert.equal(ui.dialog.open, false);
  assert.equal(ui.albumImages[6].button.focused, true);
  assert.equal(ui.track.style.transform, "");
});

test("English lightbox zoom controls keep English accessible names", () => {
  const ui = setup("English photo", true, true);
  assert.equal(
    ui.image.button.attributes["aria-label"],
    "Enlarge: English photo",
  );
});
