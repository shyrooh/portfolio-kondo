import assert from "node:assert/strict";
import { test } from "node:test";
import {
  loadCms,
  sanitizeContent,
  contactLinks,
  locationLabel,
} from "../src/lib/microcms.ts";
const env = { SERVICE_ID: "test", CONTENTS_API_KEY: "test-secret" };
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
    profile: {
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
    if (endpoint === "profile") return Response.json(data);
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
  assert.equal(data.profile.name, "確認済みの氏名");
  assert.equal(data.profile.heroTitle, "一行目\n二行目");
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
test("空プロフィール・空リストは空状態、認証/応答不正は失敗させる", async () => {
  const empty = await loadCms(
    env,
    api({
      profile: new Response("", { status: 404 }),
      reports: [],
      gallery: [],
      locations: [],
      categories: [],
    }),
  );
  assert.equal(empty.profile.name, "");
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
test("連絡先のURLを検証し、複数国の地名をまとめる", () => {
  assert.deepEqual(
    contactLinks({
      contactEmail: "writer@example.com",
      xUrl: "https://x.com/writer",
    }),
    [
      { label: "Email", href: "mailto:writer@example.com" },
      { label: "X", href: "https://x.com/writer" },
    ],
  );
  assert.throws(() => contactLinks({ xUrl: "javascript:alert(1)" }), /invalid/);
  assert.throws(
    () => contactLinks({ contactEmail: "writer@example.com?bcc=evil" }),
    /invalid/,
  );
  assert.equal(
    locationLabel([
      location,
      { id: "other", name: "ワルシャワ", country: "ポーランド" },
    ]),
    "ウクライナ / キーウ / ポーランド / ワルシャワ",
  );
});

test("English fields never silently fall back to Japanese; common contacts and IDs remain", async () => {
  const data = await loadCms(env, api(), "en");
  assert.equal(data.profile.name, "");
  assert.equal(data.reports[0].id, "report");
  assert.equal(data.reports[0].title, "");
  assert.equal(data.reports[0].content, "");
  assert.equal(data.reports[0].translated, false);
  assert.equal(data.reports[0].category, "");
  assert.deepEqual(data.locations, []);
  assert.deepEqual(data.gallery, []);
});

test("English content, metadata, images and sanitization use only confirmed English fields", async () => {
  const data = await loadCms(
    env,
    api({
      reports: [
        {
          ...report,
          titleEn: "English title",
          contentEn:
            '<p>English body<a href="/reports/other/">Related</a></p><script>bad()</script><table><tr><td>Cell</td></tr></table>',
          eyecatch: image,
          eyecatchAltEn: "Confirmed English description",
          eyecatchCaptionEn: "English caption",
        },
      ],
      gallery: [
        {
          ...photo,
          id: "photo-0",
          titleEn: "English photo",
          photoAltEn: "English alt",
          takenDateEn: "Spring 2026",
        },
      ],
      locations: [
        {
          ...location,
          nameEn: "Confirmed city",
          countryEn: "Confirmed country",
        },
      ],
      categories: [{ id: "cat", name: "分類", nameEn: "English category" }],
      profile: {
        name: "日本語名",
        nameEn: "English name",
        contactEmail: "writer@example.com",
        featuredPhotos: [{ id: "photo-0" }],
      },
    }),
    "en",
  );
  assert.equal(data.profile.name, "English name");
  assert.equal(data.contacts[0].href, "mailto:writer@example.com");
  assert.equal(data.reports[0].translated, true);
  assert.equal(data.reports[0].date, "12.06.2026");
  assert.equal(data.reports[0].category, "English category");
  assert.equal(data.reports[0].alt, "Confirmed English description");
  assert.equal(data.gallery[0].takenDate, "Spring 2026");
  assert.equal(data.featuredPhotos.length, 1);
  assert.equal(data.locations[0].name, "Confirmed city");
  assert.match(data.reports[0].content, /href="\/en\/reports\/other\/"/);
  assert.match(data.reports[0].content, /Table \(scroll horizontally\)/);
  assert.doesNotMatch(data.reports[0].content, /script|bad\(/);
});

test("Missing English image alt omits the image, incomplete or stripped body is not published", async () => {
  for (const contentEn of [
    "",
    "<script>bad()</script>",
    "<p>   </p>",
    "<p>&nbsp;</p>",
  ]) {
    const data = await loadCms(
      env,
      api({
        reports: [{ ...report, titleEn: "Title", contentEn, eyecatch: image }],
      }),
      "en",
    );
    assert.equal(data.reports[0].translated, false);
    assert.equal(data.reports[0].image, "");
  }
  await assert.rejects(
    loadCms(env, api({ reports: [{ ...report, titleEn: 123 }] }), "en"),
    /invalid text/,
  );
});
