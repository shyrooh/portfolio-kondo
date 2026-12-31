import assert from "node:assert/strict";
import { test } from "node:test";
import {
  loadCms,
  sanitizeContent,
  contactLinks,
  locationLabel,
  formatTakenDate,
} from "../src/lib/microcms.ts";
const env = { SERVICE_ID: "test", CONTENTS_API_KEY: "test-secret" };
const mapId = "1HbjHdzVKvOiRPmZW6t2q56ydc4_Whw0";
const location = { id: "kyiv", name: "キーウ", country: "ウクライナ" };
const image = {
  url: "https://images.microcms-assets.io/photo.jpg",
  width: 4000,
  height: 3000,
};
const photo = {
  id: "photo",
  title: "写真",
  photo: image,
  photoAlt: "確認済みの説明",
  location: [{ id: "kyiv" }],
};
const report = {
  id: "report",
  title: "記事",
  location: [{ id: "kyiv" }],
  category: { id: "cat" },
  publishedAt: "2026-06-11T16:00:00Z",
  content: "<p>本文</p>",
};
function api(overrides = {}, calls = []) {
  const values = {
    reports: [report],
    gallery: Array.from({ length: 176 }, (_, i) => ({
      ...photo,
      id: `photo-${i}`,
    })),
    locations: [location],
    categories: [{ id: "cat", name: "分類" }],
    settings: {
      name: "確認済みの氏名",
      role: "Journalist",
      heroTitle: "一行目\n二行目",
      career: "確認済みの略歴",
      featuredPhotos: [
        { id: "photo-175" },
        { id: "draft-photo" },
        { id: "photo-0" },
      ],
    },
    ...overrides,
  };
  return async (input, options) => {
    const url = new URL(input);
    assert.equal(options.headers["X-MICROCMS-API-KEY"], "test-secret");
    const endpoint = url.pathname.split("/").at(-1);
    calls.push([endpoint, url.searchParams.get("offset")]);
    const data = values[endpoint];
    if (data instanceof Response) return data;
    if (endpoint === "settings") return Response.json(data);
    const offset = Number(url.searchParams.get("offset"));
    return Response.json({
      contents: data.slice(offset, offset + 100),
      totalCount: data.length,
      offset,
    });
  };
}
test("5 API・176写真の全件取得、参照解決、手動順序、JST日付", async () => {
  const calls = [];
  const data = await loadCms(env, api({}, calls));
  assert.equal(data.gallery.length, 176);
  assert.equal(data.profile.name, "RYOSUKE KONDO");
  assert.equal(data.profile.role, "Journalist");
  assert.ok(!Object.hasOwn(data.profile, "heroTitle"));
  assert.ok(!Object.hasOwn(data.profile, "heroIntroduction"));
  assert.equal(calls.filter(([name]) => name === "gallery").length, 2);
  assert.deepEqual(
    data.featuredPhotos.map((v) => v.id),
    ["photo-175", "photo-0"],
  );
  assert.deepEqual(data.gallery[0].locations, [location]);
  assert.equal(data.gallery[0].takenDate, "");
  assert.equal(data.reports[0].date, "2026.06.12");
  assert.equal(data.reports[0].category, "分類");
  assert.equal(data.reports[0].image, "");
  assert.deepEqual(data.regionGroups, [
    { country: "ウクライナ", regions: ["キーウ"] },
  ]);
});
test("記事の任意マイマップURLを正規化し、未入力の記事は地図なしで取得する", async () => {
  for (const path of ["edit", "viewer", "embed", "u/0/edit"]) {
    const data = await loadCms(
      env,
      api({
        reports: [
          {
            ...report,
            mapUrl: `https://www.google.com/maps/d/${path}?mid=${mapId}&usp=sharing`,
          },
        ],
      }),
    );
    assert.equal(
      data.reports[0].mapEmbedUrl,
      `https://www.google.com/maps/d/embed?mid=${mapId}`,
    );
  }
  for (const mapUrl of [undefined, null, "", "  "]) {
    const data = await loadCms(env, api({ reports: [{ ...report, mapUrl }] }));
    assert.equal(data.reports[0].mapEmbedUrl, "");
  }
});

test("記事の地図URLは外部サイト・通常地図・危険な値をiframeへ通さない", async () => {
  for (const mapUrl of [
    "javascript:alert(1)",
    `http://www.google.com/maps/d/embed?mid=${mapId}`,
    `https://www.google.com.evil.test/maps/d/embed?mid=${mapId}`,
    `https://user@www.google.com/maps/d/embed?mid=${mapId}`,
    `https://www.google.com:444/maps/d/embed?mid=${mapId}`,
    "https://maps.app.goo.gl/abcdef",
    "https://www.google.com/maps/embed?pb=abcdef",
    "https://www.google.com/maps/d/embed?mid=%22%3E%3Cscript%3E",
    "https://www.google.com/maps/d/edit",
  ]) {
    await assert.rejects(
      loadCms(env, api({ reports: [{ ...report, mapUrl }] })),
      /invalid Google My Maps URL/,
    );
  }
  await assert.rejects(
    loadCms(env, api({ reports: [{ ...report, mapUrl: 12 }] })),
    /invalid text/,
  );
});

test("空プロフィール・空リストは空状態、認証/応答不正は失敗させる", async () => {
  const empty = await loadCms(
    env,
    api({
      settings: new Response("", { status: 404 }),
      reports: [],
      gallery: [],
      locations: [],
      categories: [],
    }),
  );
  assert.equal(empty.profile.name, "RYOSUKE KONDO");
  assert.equal(empty.profile.role, "Journalist");
  assert.deepEqual(empty.contacts, []);
  assert.deepEqual(empty.featuredPhotos, []);
  await assert.rejects(
    loadCms(
      env,
      api({ gallery: new Response("secret response", { status: 403 }) }),
    ),
    /CMS gallery: HTTP 403/,
  );
  await assert.rejects(
    loadCms(
      env,
      api({
        gallery: [
          { ...photo, photo: { ...image, url: "javascript:alert(1)" } },
        ],
      }),
    ),
    /HTTPS/,
  );
  await assert.rejects(
    loadCms(env, api({ reports: [{ ...report, title: 12 }] })),
    /invalid text/,
  );
  await assert.rejects(loadCms({}, api()), /set MICROCMS/);
});
test("写真のキャプションが未登録でも取得でき、代替テキストは必須を保つ", async () => {
  const data = await loadCms(
    env,
    api({ gallery: [{ ...photo, title: null }] }),
  );
  assert.equal(data.gallery[0].title, "");
  await assert.rejects(
    loadCms(env, api({ gallery: [{ ...photo, title: null, photoAlt: "" }] })),
    /text/,
  );
});

test("空ページ・重複ID・総数変動で欠落を公開しない", async () => {
  const base = api();
  for (const response of [
    { contents: [], totalCount: 176, offset: 100 },
    { contents: Array(76).fill(photo), totalCount: 176, offset: 100 },
    { contents: [photo], totalCount: 101, offset: 100 },
  ]) {
    // Last case deliberately changes the total on the second page.
    await assert.rejects(
      loadCms(env, async (url, opts) =>
        url.includes("gallery?") && url.includes("offset=100")
          ? Response.json(response)
          : base(url, opts),
      ),
      /pagination|incomplete|duplicate/,
    );
  }
});
test("公開日時の時差・同時刻を安定順に並べる", async () => {
  const data = await loadCms(
    env,
    api({
      reports: [
        { ...report, id: "z", publishedAt: "2026-06-12T00:00:00+09:00" },
        { ...report, id: "b", publishedAt: "2026-06-11T16:00:00Z" },
        { ...report, id: "a", publishedAt: "2026-06-11T16:00:00Z" },
      ],
    }),
  );
  assert.deepEqual(
    data.reports.map((v) => v.id),
    ["a", "b", "z"],
  );
});
test("本文は装飾と写真を保ち、スクリプト・属性・危険URL・埋込を除く", () => {
  const html = sanitizeContent(
    '<h1>見出し</h1><p onclick="bad()"><strong>本文</strong><u>線</u><a href="javascript:alert(1)">危険</a></p><script>bad()</script><iframe src="https://evil.test"></iframe><figure><img src="https://example.com/photo.jpg" alt="写真" onerror="bad()"><figcaption>説明</figcaption></figure><table><tr><th>見出し</th><td>セル</td></tr></table>',
  );
  assert.ok(html.includes("<h2>見出し</h2>"));
  assert.ok(
    html.includes(
      '<img src="https://example.com/photo.jpg" alt="写真" loading="lazy" />',
    ),
  );
  assert.ok(html.includes("<figcaption>説明</figcaption>"));
  assert.ok(html.includes('<table tabindex="0"'));
  assert.doesNotMatch(html, /script|iframe|onclick|onerror|javascript|bad\(/);
  assert.doesNotMatch(
    sanitizeContent(
      '<img src="//evil.test/a"><a href="data:text/html,evil">x</a>',
    ),
    /src=|href=/,
  );
});
test("複数国の地名をまとめる", () => {
  assert.equal(
    locationLabel([
      location,
      { id: "other", name: "ワルシャワ", country: "ポーランド" },
    ]),
    "ウクライナ / キーウ / ポーランド / ワルシャワ",
  );
});

test("撮影日は年月日をスラッシュ形式へそろえ、年月・季節・不正な日付は補完しない", () => {
  for (const value of ["2026年5月1日", "2026-5-1", "2026/05/01", "2026.5.1"]) {
    assert.equal(formatTakenDate(value), "2026/05/01");
  }
  assert.equal(formatTakenDate("2024年2月29日"), "2024/02/29");
  for (const value of [
    "",
    "2026年4月",
    "2026年春",
    "2026年2月29日",
    "2026/04/31",
    "2026/13/01",
  ]) {
    assert.equal(formatTakenDate(value), value);
  }
});

test("Galleryは撮影時期の新しい順、同じ月の年月のみは日付付きの後、未確定は末尾に並べる", async () => {
  const dates = [
    ["unknown", ""],
    ["old", "2025年11月11日"],
    ["month", "2026年4月"],
    ["new", "2026年5月1日"],
    ["same-a", "2026年4月20日"],
    ["same-b", "2026/04/20"],
    ["invalid", "2026/04/31"],
    ["season", "2026年春"],
    ["bad-month", "2026年13月"],
  ];
  const data = await loadCms(
    env,
    api({
      gallery: dates.map(([id, takenDate]) => ({ ...photo, id, takenDate })),
      settings: { featuredPhotos: [{ id: "old" }, { id: "new" }] },
    }),
  );
  assert.deepEqual(
    data.gallery.map((v) => v.id),
    [
      "new",
      "same-a",
      "same-b",
      "month",
      "old",
      "unknown",
      "invalid",
      "season",
      "bad-month",
    ],
  );
  assert.deepEqual(
    data.featuredPhotos.map((v) => v.id),
    ["old", "new"],
  );
  assert.equal(
    data.gallery.find((v) => v.id === "month").takenDate,
    "2026年4月",
  );
});

test("本文・アイキャッチの同一CMS画像から掲載記事を重複なく公開順で求める", async () => {
  const source =
    "https://images.microcms-assets.io/assets/service/asset/photo.jpg";
  const data = await loadCms(
    env,
    api({
      reports: [
        {
          ...report,
          id: "body",
          title: "本文に掲載",
          content: `<figure><IMG ALT="写真" SRC='${source}?w=800&amp;fit=crop'></figure><p><img src="${source}?h=400" /></p>`,
        },
        {
          ...report,
          id: "cover",
          title: "表紙と本文に掲載",
          publishedAt: "2026-06-12T16:00:00Z",
          eyecatch: { ...image, url: `${source}?w=1200#cover` },
          content: `<img src="${source}">`,
        },
      ],
      gallery: [
        { ...photo, photo: { ...image, url: `${source}?w=1600&fit=max` } },
      ],
    }),
  );
  assert.deepEqual(data.gallery[0].relatedReports, [
    { id: "cover", title: "表紙と本文に掲載" },
    { id: "body", title: "本文に掲載" },
  ]);
});

test("同名ファイル・同じ地域・別アセット・本文中のURL文字列では掲載先を作らない", async () => {
  const source =
    "https://images.microcms-assets.io/assets/service/asset/photo.jpg";
  const data = await loadCms(
    env,
    api({
      reports: [
        {
          ...report,
          content: `<p>${source}</p><a href="${source}">画像へのリンク</a><img src="https://images.microcms-assets.io/assets/service/other/photo.jpg"><img src="https://images.microcms-assets.io.evil.test/assets/service/asset/photo.jpg"><img src="http://images.microcms-assets.io/assets/service/asset/photo.jpg"><script><img src="${source}"></script><p>&lt;img src="${source}"&gt;</p>`,
        },
      ],
      gallery: [
        {
          ...photo,
          photo: { ...image, url: source },
          relatedReports: [{ id: "report" }],
        },
      ],
    }),
  );
  assert.deepEqual(data.gallery[0].relatedReports, []);
});

test("記事での画像追加・削除に応じて変わり、記事0件・本文空欄でも扱える", async () => {
  const published = { ...report, content: `<img src="${image.url}">` };
  const load = (reports) => loadCms(env, api({ reports, gallery: [photo] }));
  assert.deepEqual((await load([published])).gallery[0].relatedReports, [
    { id: "report", title: "記事" },
  ]);
  for (const reports of [[], [{ ...published, content: "" }]]) {
    assert.deepEqual((await load(reports)).gallery[0].relatedReports, []);
  }
});

test("人物写真は任意で、画像を検証し代替テキストは指定値を使う", async () => {
  const absent = await loadCms(env, api());
  assert.equal(absent.portrait.url, "");
  const data = await loadCms(
    env,
    api({ settings: { portrait: image, portraitAlt: "本人の肖像" } }),
  );
  assert.equal(data.portrait.url, `${image.url}?w=1600&fit=max`);
  assert.equal(data.portrait.width, image.width);
  assert.equal(data.portrait.height, image.height);
  assert.equal(data.portrait.alt, "Portrait of RYOSUKE KONDO");
  const withoutAlt = await loadCms(env, api({ settings: { portrait: image } }));
  assert.equal(withoutAlt.portrait.alt, "Portrait of RYOSUKE KONDO");
  for (const profile of [
    {
      portrait: { ...image, url: "http://example.com/photo.jpg" },
      portraitAlt: "肖像",
    },
    { portrait: { ...image, width: 0 }, portraitAlt: "肖像" },
  ]) {
    await assert.rejects(
      loadCms(env, api({ settings: profile })),
      /text|HTTPS|dimensions/,
    );
  }
});

test("トップ画像はサイト設定の画像だけを使い、未設定なら記事画像で補わない", async () => {
  const selected = await loadCms(env, api({ settings: { heroImage: image } }));
  assert.equal(selected.heroImage.url, image.url + "?w=1600&fit=max");
  assert.equal(selected.heroImage.width, image.width);
  const empty = await loadCms(
    env,
    api({ reports: [{ ...report, eyecatch: image }] }),
  );
  assert.equal(empty.heroImage.url, "");
  await assert.rejects(
    loadCms(env, api({ settings: { heroImage: { ...image, width: 0 } } })),
    /invalid image dimensions/,
  );
});

test("連絡先はCMSの追加・並び替え・全件削除を反映し、旧値へ戻さない", async () => {
  const contacts = [
    {
      fieldId: "contactLink",
      label: "Instagram",
      value: "https://www.instagram.com/writer/",
    },
    { fieldId: "contactLink", label: "取材依頼", value: "writer@example.com" },
  ];
  const data = await loadCms(
    env,
    api({ settings: { contacts, contactEmail: "old@example.com" } }),
  );
  assert.deepEqual(data.contacts, [
    { label: "Instagram", href: "https://www.instagram.com/writer/" },
    { label: "取材依頼", href: "mailto:writer@example.com" },
  ]);
  assert.deepEqual(
    contactLinks({ contacts: [], contactEmail: "old@example.com" }),
    [],
  );
  assert.deepEqual(contactLinks({}), []);
  assert.deepEqual(contactLinks({ contacts: null }), []);
  assert.deepEqual(
    contactLinks({
      contactEmail: "old@example.com",
      xUrl: "https://x.com/old",
    }),
    [],
  );
});

test("連絡先の不正な形式・未入力・危険なリンクを拒否する", () => {
  for (const value of [
    "javascript:alert(1)",
    "http://example.com",
    "https://user:pass@example.com",
    "https://exam\nple.com",
    "writer@example.com?bcc=evil",
    "writer%0A@example.com",
  ]) {
    assert.throws(
      () =>
        contactLinks({
          contacts: [{ fieldId: "contactLink", label: "連絡先", value }],
        }),
      /invalid/,
    );
  }
  for (const contacts of [
    {},
    [null],
    [{ fieldId: "other", label: "X", value: "https://x.com/" }],
    [{ fieldId: "contactLink", label: " ", value: "https://x.com/" }],
    [{ fieldId: "contactLink", label: "X", value: 123 }],
  ]) {
    assert.throws(() => contactLinks({ contacts }), /CMS:/);
  }
});
