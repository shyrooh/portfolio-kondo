import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

test("Japanese pages remain Japanese while English routes localize only the interface", () => {
  const dir = mkdtempSync(join(tmpdir(), "portfolio-ui-languages-"));
  try {
    const image = {
      url: "https://images.microcms-assets.io/fixture/photo.jpg",
      width: 800,
      height: 600,
    };
    const location = {
      id: "city",
      name: "日本語の地域名",
      country: "ウクライナ",
    };
    const values = {
      locations: [location],
      categories: [],
      reports: [
        {
          id: "report-a",
          title: "日本語の記事見出し",
          publishedAt: "2026-06-11T16:00:00Z",
          location: [{ id: "city" }],
          content:
            '<p>日本語の本文を保持する。</p><table><tr><td>日本語の表</td></tr></table><pre>example code</pre><a href="/reports/report-b/">本文リンク</a>',
          eyecatch: image,
          eyecatchAlt: "CMSの画像説明",
          mapUrl: "https://www.google.com/maps/d/viewer?mid=fixture-map",
        },
        {
          id: "report-b",
          title: "日本語の別記事",
          publishedAt: "2026-06-10T16:00:00Z",
          location: [{ id: "city" }],
          content: "",
        },
      ],
      gallery: Array.from({ length: 8 }, (_, index) => ({
        id: "photo-" + index,
        title: "日本語の写真説明",
        photo: image,
        photoAlt: "CMSの画像説明",
        location: [{ id: "city" }],
      })),
      settings: {
        career: "日本語の略歴を保持する。",
        visionTitle: "日本語の見出し",
        visionBody: "日本語の取材姿勢を保持する。",
        portrait: {
          ...image,
          url: "https://images.microcms-assets.io/fixture/portrait.jpg",
        },
        heroImage: image,
        featuredPhotos: [{ id: "photo-0" }, { id: "photo-1" }],
        contacts: [
          {
            fieldId: "contactLink",
            label: "日本語の連絡先名",
            value: "test@example.test",
          },
        ],
      },
    };
    const preload = join(dir, "cms.mjs");
    writeFileSync(
      preload,
      `const values=${JSON.stringify(values)};globalThis.fetch=async input=>{const endpoint=new URL(input).pathname.split('/').at(-1);if(!(endpoint in values))throw Error('Unexpected CMS API');const value=values[endpoint];return Response.json(endpoint==='settings'?value:{contents:value,offset:0,totalCount:value.length});};`,
    );
    const output = join(dir, "dist");
    const result = spawnSync(
      process.execPath,
      [
        "--import",
        preload,
        "node_modules/astro/bin/astro.mjs",
        "build",
        "--outDir",
        output,
      ],
      {
        cwd: new URL("../", import.meta.url),
        encoding: "utf8",
        env: {
          ...process.env,
          MICROCMS_SERVICE_DOMAIN: "fixture",
          MICROCMS_API_KEY: "fixture",
          SITE_URL: "https://example.test",
        },
      },
    );
    assert.equal(result.status, 0, result.stdout + result.stderr);
    const html = (path) => readFileSync(join(output, path), "utf8");
    for (const prefix of ["", "en/"]) {
      const en = !!prefix;
      const home = html(prefix + "index.html");
      assert.match(home, new RegExp(`<html lang="${en ? "en" : "ja"}">`));
      assert.match(home, /日本語の記事見出し/);
      assert.match(home, /日本語の連絡先名/);
      assert.match(home, en ? /Read report/ : /記事を読む/);
      assert.match(home, new RegExp(`href="/${prefix}#contact"`));
      assert.doesNotMatch(home, /hreflang=/);
      const report = html(prefix + "reports/report-a/index.html");
      assert.match(report, /日本語の本文を保持する/);
      assert.match(report, /class="article-body prose" lang="ja"/);
      assert.match(report, new RegExp(`href="/${prefix}reports/report-b/"`));
      assert.match(report, en ? /Reporting locations/ : /今回の取材地の地図/);
      assert.match(
        report,
        en ? /Table \(scroll horizontally\)/ : /表（横にスクロールできます）/,
      );
      assert.match(report, /maps\/d\/embed\?mid=fixture-map/);
      assert.doesNotMatch(
        report,
        /Translation unavailable|not yet available in English|hreflang=/,
      );
      const empty = html(prefix + "reports/report-b/index.html");
      assert.match(
        empty,
        en ? /The report text is not available yet/ : /本文は準備中です/,
      );
      const about = html(prefix + "about/index.html");
      assert.match(about, /日本語の略歴を保持する/);
      assert.match(
        about,
        en ? /Portrait of RYOSUKE KONDO/ : /RYOSUKE KONDOの人物写真/,
      );
      assert.match(
        html(prefix + "reports/index.html"),
        en ? /2 reports</ : /2件のレポート/,
      );
      assert.match(
        html(prefix + "gallery/index.html"),
        en ? /8 photos</ : /8枚/,
      );
      const album = html(prefix + "gallery/city/index.html");
      assert.match(album, /日本語の写真説明/);
      assert.match(album, new RegExp(`href="/${prefix}reports/report-a/"`));
      assert.match(
        album,
        en
          ? /Read the report featuring this photo/
          : /この写真のレポートを読む/,
      );
      const notFound = html(prefix + "404.html");
      assert.match(
        notFound,
        en
          ? /The page you requested could not be found/
          : /お探しのページは見つかりませんでした/,
      );
    }
    assert.match(
      html("reports/report-a/index.html"),
      /data-language-switch href="\/en\/reports\/report-a\/"/,
    );
    assert.match(
      html("en/reports/report-a/index.html"),
      /data-language-switch href="\/reports\/report-a\/"/,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
