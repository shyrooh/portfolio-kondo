import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { test } from "node:test";
import ts from "typescript";

const source = readFileSync(
  new URL("../src/components/RegionFilter.astro", import.meta.url),
  "utf8",
);
const script = source.match(/<script>([\s\S]*?)<\/script>/)[1];

function element(properties = {}) {
  return {
    hidden: false,
    focus() {
      this.focused = true;
    },
    dataset: {},
    attributes: {},
    children: [],
    addEventListener(event, listener) {
      this[event] = listener;
    },
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    replaceChildren() {
      this.children = [];
    },
    append(child) {
      this.children.push(child);
    },
    ...properties,
  };
}

function setup(
  pageSize = 0,
  query = "",
  itemCount = 9,
  narrow = false,
  withReportsLink = true,
) {
  const media = {
    matches: narrow,
    addEventListener(_event, listener) {
      this.change = listener;
    },
    removeEventListener() {
      this.change = undefined;
    },
  };
  const browser = {
    scrollTop: 500,
    scrollTo(options) {
      this.scrollTop = options.top;
    },
    matchMedia: () => media,
    location: { href: `https://example.com/gallery/${query}` },
    history: {
      state: { index: 3, scrollX: 0, scrollY: 200 },
      replaceState(state, _title, url) {
        browser.history.state = state;
        browser.location.href = String(url);
      },
    },
  };
  const country = element({
    value: "ウクライナ",
    options: [
      element({ value: "" }),
      element({ value: "ウクライナ" }),
      element({ value: "別の国" }),
    ],
  });
  const region = element({
    value: "",
    options: [
      element({ value: "" }),
      ...["キーウ", "ハルキウ", "リヴィウ"].map((value) =>
        element({ value, dataset: { country: "ウクライナ" } }),
      ),
      element({ value: "ハルキウ", dataset: { country: "別の国" } }),
    ],
  });
  const controls = element({ hidden: true });
  const count = element();
  const empty = element({ hidden: true });
  const pages = element();
  const pagination = element();
  const previous = element();
  const next = element();
  const reset = element();
  const reportsLink = element({ href: "/reports/?country=" });
  const items = Array.from({ length: itemCount }, (_, index) =>
    element({
      dataset: {
        locations: JSON.stringify([
          {
            country: index === 8 ? "別の国" : "ウクライナ",
            name: index < 7 || index === 8 ? "ハルキウ" : "キーウ",
          },
        ]),
      },
    }),
  );
  const selectors = {
    "[data-reports-link] a": withReportsLink ? reportsLink : null,
    ".region-controls": controls,
    "[data-country-select]": country,
    "[data-region-select]": region,
    "[data-region-count]": count,
    "[data-region-empty]": empty,
    "[data-pagination]": pageSize ? pagination : null,
    "[data-pages]": pages,
    "[data-previous]": previous,
    "[data-next]": next,
    "[data-reset]": reset,
  };
  let Component;
  class Element {
    dataset = { pageSize: String(pageSize), label: "写真" };
    querySelector(selector) {
      return selectors[selector];
    }
    querySelectorAll() {
      return items;
    }
  }
  vm.runInNewContext(
    ts.transpileModule(script, {
      compilerOptions: { target: ts.ScriptTarget.ES2022 },
    }).outputText,
    {
      HTMLElement: Element,
      URL,
      window: browser,
      document: { createElement: () => element() },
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
    browser,
    reportsLink,
    media,
    country,
    region,
    controls,
    count,
    empty,
    pages,
    pagination,
    previous,
    next,
    reset,
    items,
  };
}

test("国に連動する地域、国をまたぐ同名地域、0件、解除を扱う", () => {
  const ui = setup();
  assert.equal(ui.controls.hidden, false);
  assert.equal(ui.count.textContent, "8件の写真");
  ui.region.value = "ハルキウ";
  ui.region.change();
  assert.equal(ui.count.textContent, "7件の写真");
  assert.equal(ui.items[8].hidden, true);
  ui.region.value = "リヴィウ";
  ui.region.change();
  assert.equal(ui.count.textContent, "0件の写真");
  assert.equal(ui.empty.hidden, false);
  ui.country.value = "別の国";
  ui.country.change();
  assert.equal(ui.region.value, "");
  assert.equal(ui.region.options[1].disabled, true);
  assert.equal(ui.region.options[4].disabled, false);
  assert.equal(ui.count.textContent, "1件の写真");
  ui.reset.click();
  assert.equal(ui.region.disabled, true);
  assert.equal(ui.count.textContent, "9件の写真");
  assert.equal(ui.empty.hidden, true);
  assert.equal(
    ui.items.some((item) => item.hidden),
    false,
  );
});

test("写真は6件ずつ表示し、条件を維持して移動、条件変更で先頭に戻る", () => {
  const ui = setup(6);
  assert.equal(ui.items.filter((item) => !item.hidden).length, 6);
  assert.equal(ui.previous.disabled, true);
  assert.equal(ui.next.disabled, false);
  assert.equal(ui.pages.children[0].attributes["aria-current"], "page");
  ui.next.click();
  assert.equal(ui.items.filter((item) => !item.hidden).length, 2);
  assert.equal(ui.country.value, "ウクライナ");
  assert.equal(ui.next.disabled, true);
  assert.equal(ui.pages.children[1].attributes["aria-current"], "page");
  ui.region.value = "ハルキウ";
  ui.region.change();
  assert.equal(ui.previous.disabled, true);
  assert.equal(ui.items.filter((item) => !item.hidden).length, 6);
  ui.pages.children[1].click();
  assert.equal(ui.items.filter((item) => !item.hidden).length, 1);
  assert.equal(ui.region.value, "ハルキウ");
  ui.region.value = "リヴィウ";
  ui.region.change();
  assert.equal(ui.pagination.hidden, true);
  ui.region.value = "キーウ";
  ui.region.change();
  assert.equal(ui.pagination.hidden, false);
  assert.equal(ui.previous.disabled, true);
  assert.equal(ui.next.disabled, true);
});

test("ページ番号・前後のページへの移動で上端に戻り、初期表示や絞り込みでは戻らない", () => {
  const ui = setup(6);
  assert.equal(ui.browser.scrollTop, 500);
  for (const navigate of [
    () => ui.next.click(),
    () => ui.previous.click(),
    () => ui.pages.children[1].click(),
  ]) {
    ui.browser.scrollTop = 500;
    navigate();
    assert.equal(ui.browser.scrollTop, 0);
  }
  ui.browser.scrollTop = 500;
  ui.region.value = "ハルキウ";
  ui.region.change();
  assert.equal(ui.browser.scrollTop, 500);
});

test("URLから国・地域・ページを復元し、条件変更をURLへ反映する", () => {
  const ui = setup(6, "?country=ウクライナ&region=ハルキウ&page=2");
  assert.equal(ui.region.value, "ハルキウ");
  assert.equal(ui.items.filter((item) => !item.hidden).length, 1);
  assert.equal(ui.pages.children[1].attributes["aria-current"], "page");
  ui.region.value = "キーウ";
  ui.region.change();
  const url = new URL(ui.browser.location.href);
  assert.equal(url.searchParams.get("region"), "キーウ");
  assert.equal(url.searchParams.get("page"), null);
});

test("全件解除したURLを再読込しても全件を保ち、Astroの履歴状態を壊さない", () => {
  const ui = setup(6);
  ui.reset.click();
  assert.equal(
    new URL(ui.browser.location.href).searchParams.get("country"),
    "",
  );
  const restored = setup(6, new URL(ui.browser.location.href).search);
  assert.equal(restored.country.value, "");
  assert.equal(restored.count.textContent, "9件の写真");
  assert.deepEqual(ui.browser.history.state, {
    index: 3,
    scrollX: 0,
    scrollY: 200,
  });
});

test("30ページでも先頭・末尾・現在前後を残して省略し、SPは現在ページだけを中央に残す", () => {
  const labels = (ui) => ui.pages.children.map((child) => child.textContent);
  const first = setup(6, "?country=", 176);
  assert.deepEqual(labels(first), ["1", "2", "…", "30"]);
  const middle = setup(6, "?country=&page=15", 176);
  assert.deepEqual(labels(middle), ["1", "…", "14", "15", "16", "…", "30"]);
  assert.equal(middle.pages.children[1].attributes["aria-hidden"], "true");
  middle.pages.children.at(-1).click();
  assert.deepEqual(labels(middle), ["1", "…", "29", "30"]);
  assert.equal(middle.next.disabled, true);
  assert.equal(middle.pages.children.at(-1).focused, true);
  middle.media.matches = true;
  middle.media.change();
  assert.deepEqual(labels(middle), ["1", "…", "30"]);
  const mobile = setup(6, "?country=&page=15", 176, true);
  assert.deepEqual(labels(mobile), ["1", "…", "15", "…", "30"]);
  mobile.next.click();
  assert.deepEqual(labels(mobile), ["1", "…", "16", "…", "30"]);
});

test("Reportsへの導線は有効な国・地域だけを引き継ぎ、ページ番号は渡さない", () => {
  const ui = setup(6, "?country=ウクライナ&region=ハルキウ&page=2&extra=value");
  const destination = () =>
    new URL(ui.reportsLink.href, ui.browser.location.href);
  assert.equal(destination().pathname, "/reports/");
  assert.deepEqual(
    [...destination().searchParams],
    [
      ["country", "ウクライナ"],
      ["region", "ハルキウ"],
    ],
  );
  const reports = setup(0, destination().search, 9, false, false);
  assert.equal(reports.country.value, "ウクライナ");
  assert.equal(reports.region.value, "ハルキウ");
  assert.equal(reports.count.textContent, "7件の写真");
  ui.region.value = "リヴィウ";
  ui.region.change();
  assert.equal(ui.empty.hidden, false);
  assert.equal(destination().searchParams.get("region"), "リヴィウ");
  ui.country.value = "別の国";
  ui.country.change();
  assert.deepEqual([...destination().searchParams], [["country", "別の国"]]);
  ui.reset.click();
  assert.deepEqual([...destination().searchParams], [["country", ""]]);
  assert.equal(
    setup(
      6,
      "?country=ウクライナ&region=存在しない地域",
    ).reportsLink.href.includes("region="),
    false,
  );
});
