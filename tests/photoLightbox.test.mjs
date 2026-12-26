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
    listeners: {},
    addEventListener(name, listener) {
      this.listeners[name] = listener;
    },
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    removeAttribute(name) {
      delete this[name];
    },
    ...properties,
  };
}
function setup(alt = "写真の説明") {
  const expanded = element();
  const close = element();
  const dialog = element({
    querySelector: (selector) => (selector === "img" ? expanded : close),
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
  const document = element({
    querySelector: () => dialog,
    querySelectorAll: (selector) => {
      assert.equal(
        selector,
        ".photo-archive img, gallery-slideshow figure img, .article-body img",
      );
      return [image, linkedImage, buttonImage];
    },
    createElement: () =>
      element({
        append(child) {
          this.child = child;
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
    { document },
  );
  document.listeners["astro:page-load"]();
  return { image, linkedImage, buttonImage, link, expanded, close, dialog };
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
