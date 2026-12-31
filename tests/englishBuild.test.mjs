import assert from "node:assert/strict";
import {
  mkdtempSync,
  writeFileSync,
  readFileSync,
  rmSync,
  existsSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

test("current bilingual routes retain Home Contact, consolidated About, sorting and photo books", () => {
  const temporary = mkdtempSync(join(tmpdir(), "portfolio-current-en-"));
  try {
    const image = {
      url: "https://images.microcms-assets.io/fixture/photo.jpg",
      width: 800,
      height: 600,
    };
    const location = {
      id: "place",
      name: "日本語都市",
      country: "日本語国",
      nameEn: "Test city",
      countryEn: "Test country",
    };
    const report = {
      id: "ready",
      title: "日本語記事",
      titleEn: "English report",
      content: "<p>日本語本文</p>",
      contentEn:
        '<p>English body</p><a href="/#contact">Contact</a><script>bad()</script>',
      publishedAt: "2026-06-11T16:00:00Z",
      location: [{ id: "place" }],
      eyecatch: image,
      eyecatchAltEn: "English image",
      mapUrl: "https://www.google.com/maps/d/viewer?mid=test-map",
    };
    const values = {
      locations: [location],
      categories: [],
      reports: [
        report,
        { ...report, id: "missing", titleEn: "", contentEn: "" },
      ],
      gallery: [
        {
          id: "photo",
          photo: image,
          photoAlt: "日本語alt",
          photoAltEn: "English photo",
          titleEn: "English caption",
          location: [{ id: "place" }],
        },
      ],
      settings: {
        heroImage: image,
        portrait: image,
        career: "日本語略歴",
        visionTitle: "日本語理念",
        visionBody: "日本語Vision本文",
        careerEn: "English career",
        visionTitleEn: "English vision",
        visionBodyEn: "English vision body",
        featuredPhotos: [{ id: "photo" }],
        contacts: [
          {
            fieldId: "contactLink",
            label: "仕事",
            labelEn: "Work enquiries",
            value: "writer@example.test",
          },
        ],
      },
    };
    const preload = join(temporary, "cms.mjs");
    const writeFixture = () =>
      writeFileSync(
        preload,
        `const values=${JSON.stringify(values)};globalThis.fetch=async input=>{const endpoint=new URL(input).pathname.split('/').at(-1);if(!(endpoint in values))throw Error('Unexpected endpoint');const data=values[endpoint];return Response.json(endpoint==='settings'?data:{contents:data,offset:0,totalCount:data.length});};`,
      );
    const output = join(temporary, "dist");
    const build = () =>
      spawnSync(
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
    writeFixture();
    const result = build();
    assert.equal(result.status, 0, result.stdout + result.stderr);
    const html = (path) => readFileSync(join(output, path), "utf8");
    const home = html("en/index.html");
    assert.match(home, /<html lang="en">/);
    assert.match(home, /id="contact"/);
    assert.match(home, /Work enquiries/);
    assert.match(home, /href="\/en\/#contact"/);
    assert.doesNotMatch(
      home,
      /View Vision|heroIntroduction|scroll-header|mobile-footer-contact/,
    );
    const about = html("en/about/index.html");
    assert.match(about, /English vision body/);
    assert.match(about, /English career/);
    assert.match(about, /Portrait of RYOSUKE KONDO/);
    assert.match(html("about/index.html"), /日本語Vision本文/);
    const ready = html("en/reports/ready/index.html");
    assert.match(ready, /English body/);
    assert.match(ready, /Map of this reporting trip/);
    assert.match(ready, /maps\/d\/embed\?mid=test-map/);
    assert.match(html("reports/ready/index.html"), /今回の取材地の地図/);
    assert.match(ready, /href="\/en\/#contact"/);
    assert.doesNotMatch(ready, /日本語本文|bad\(\)/);
    assert.match(ready, /hreflang="en"/);
    const missing = html("en/reports/missing/index.html");
    assert.match(missing, /not yet available in English/);
    assert.match(missing, /href="\/reports\/missing\/"/);
    assert.doesNotMatch(missing, /hreflang=|日本語本文|id="report-map"/);
    const reports = html("en/reports/index.html");
    assert.match(reports, /Newest first/);
    assert.match(reports, /Oldest first/);
    assert.match(reports, /data-published-at=/);
    assert.match(reports, /1 report</);
    assert.doesNotMatch(reports, /report-map/);
    assert.match(html("en/gallery/index.html"), /1 photo</);
    const album = html("en/gallery/place/index.html");
    assert.match(album, /Read related report/);
    assert.match(album, /href="\/en\/reports\/ready\/"/);
    assert.doesNotMatch(album, /href="\/en\/reports\/missing\/"/);
    assert.match(
      html("en/gallery/index.html"),
      /href="\/en\/gallery\/place\/"/,
    );
    assert.match(html("en/404.html"), /could not be found/);
    assert.match(html("en/vision/index.html"), /\/en\/about\//);
    assert.equal(existsSync(join(output, "en/contact/index.html")), false);
    values.reports[0].eyecatchAltEn = "";
    values.settings.careerEn = "";
    values.settings.visionTitleEn = "";
    values.settings.visionBodyEn = "";
    values.locations[0].nameEn = "";
    values.locations[0].countryEn = "";
    writeFixture();
    const untranslated = build();
    assert.equal(
      untranslated.status,
      0,
      untranslated.stdout + untranslated.stderr,
    );
    assert.match(html("en/index.html"), /English report/);
    assert.doesNotMatch(
      html("en/index.html"),
      /No English reports are available yet/,
    );
    assert.match(html("en/about/index.html"), /not yet available in English/);
    assert.doesNotMatch(
      html("en/about/index.html"),
      /日本語略歴|日本語Vision本文|hreflang=/,
    );
    assert.match(
      html("en/gallery/place/index.html"),
      /not yet available in English/,
    );
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
});
