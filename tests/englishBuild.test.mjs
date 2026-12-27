import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

test("static bilingual pages render translations, stubs, links, hreflang and localized 404", () => {
  const temporary = mkdtempSync(join(tmpdir(), "portfolio-en-"));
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
        '<p>English body</p><a href="/reports/">All reports</a><script>bad()</script>',
      publishedAt: "2026-06-11T16:00:00Z",
      location: [{ id: "place" }],
      eyecatch: image,
      eyecatchAltEn: "English image",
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
      profile: {
        name: "日本語名",
        nameEn: "English name",
        roleEn: "Test role",
        heroTitleEn: "English home",
        heroIntroductionEn: "English introduction",
        visionTitleEn: "English vision",
        visionBodyEn: "English vision body",
        careerEn: "English career",
        portrait: image,
        portraitAlt: "日本語肖像",
        portraitAltEn: "Confirmed English portrait",
        contactEmail: "test@example.test",
        featuredPhotos: [{ id: "photo" }],
      },
    };
    const preload = join(temporary, "cms.mjs");
    writeFileSync(
      preload,
      `const values = ${JSON.stringify(values)}; globalThis.fetch = async input => { const url = new URL(input); const endpoint = url.pathname.split('/').at(-1); if (!(endpoint in values)) throw Error('Unexpected request'); const data = values[endpoint]; return Response.json(endpoint === 'profile' ? data : { contents: data, offset: 0, totalCount: data.length }); };`,
    );
    const output = join(temporary, "dist");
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
    const ready = html("en/reports/ready/index.html");
    assert.match(ready, /<html lang="en">/);
    assert.match(ready, /English body/);
    assert.match(ready, /alt="English image"/);
    assert.match(ready, /href="\/en\/reports\/"/);
    assert.match(ready, /hreflang="en"/);
    assert.doesNotMatch(ready, /日本語記事|日本語本文|bad\(\)/);
    const missing = html("en/reports/missing/index.html");
    assert.match(missing, /not yet available in English/);
    assert.match(missing, /href="\/reports\/missing\/"/);
    assert.doesNotMatch(missing, /hreflang=|日本語本文/);
    assert.doesNotMatch(
      html("en/reports/index.html"),
      /href="\/en\/reports\/missing\//,
    );
    for (const [path, text] of [
      ["index", "English home"],
      ["about/index", "English career"],
      ["vision/index", "English vision body"],
      ["contact/index", "mailto:test@example.test"],
      ["gallery/index", "English photo"],
    ]) {
      assert.match(html(`en/${path}.html`), new RegExp(text));
    }
    const album = html("en/gallery/place/index.html");
    assert.match(album, /Test city/);
    assert.match(album, /href="\/en\/reports\/ready\/"/);
    assert.doesNotMatch(album, /href="\/en\/reports\/missing\/"/);
    assert.match(album, /Read related report/);
    assert.match(
      html("en/about/index.html"),
      /alt="Confirmed English portrait"/,
    );
    assert.match(html("about/index.html"), /alt="日本語肖像"/);
    assert.match(html("en/404.html"), /<html lang="en">/);
    assert.match(html("en/404.html"), /could not be found/);
    assert.match(html("reports/ready/index.html"), /日本語本文/);
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
});
