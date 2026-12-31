import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import {
  planTranslation,
  saveTranslation,
  translationFields,
} from "../scripts/lib/translation.mjs";
import { onRequestPost } from "../functions/api/translate.js";
import { initialTranslation } from "../scripts/translateCms.mjs";

const env = {
  TRANSLATION_ENABLED: "true",
  MICROCMS_SERVICE_DOMAIN: "fixture",
  MICROCMS_TRANSLATION_API_KEY: "test-cms-key",
  MICROCMS_TRANSLATION_WEBHOOK_SECRET: "test-webhook-secret",
  AZURE_TRANSLATOR_KEY: "test-azure-key",
  AZURE_TRANSLATOR_REGION: "test-region",
};
const old = {
  id: "article",
  updatedAt: "1",
  title: "旧見出し",
  titleEn: "Edited title",
  content: "<p>本文</p>",
  contentEn: "<p>Edited body</p>",
};
const updated = { ...old, updatedAt: "2", title: "新見出し" };
const json = (value, status = 200) => Response.json(value, { status });
function event(after = updated, before = old, api = "reports") {
  return {
    service: "fixture",
    api,
    id: after.id,
    type: "edit",
    contents: {
      old: before ? { status: ["PUBLISH"], publishValue: before } : null,
      new: { status: ["PUBLISH"], publishValue: after },
    },
  };
}
function request(value, signed = true) {
  const body = JSON.stringify(value);
  return new Request("https://example.test/api/translate", {
    method: "POST",
    body,
    headers: {
      "x-microcms-signature": signed
        ? createHmac("sha256", env.MICROCMS_TRANSLATION_WEBHOOK_SECRET)
            .update(body)
            .digest("hex")
        : "bad",
    },
  });
}
function cmsMock(after, options = {}) {
  const calls = [];
  let reads = 0;
  const fetcher = async (url, init = {}) => {
    calls.push({ url, ...init });
    if (url.startsWith("https://api.cognitive.microsofttranslator.com/")) {
      if (options.azureStatus) return json({}, options.azureStatus);
      const input = JSON.parse(init.body);
      return json(
        input.map(({ Text }) => ({
          translations: [
            {
              to: "en",
              text: options.translate
                ? options.translate(Text)
                : `English: ${Text}`,
            },
          ],
        })),
      );
    }
    assert.ok(url.startsWith("https://fixture.microcms.io/api/v1/"));
    if (init.method === "PATCH") return json({ id: after.id });
    reads++;
    return json(reads > 1 && options.latest ? options.latest : after);
  };
  return { calls, fetcher };
}
const azureCalls = (mock) =>
  mock.calls.filter((call) => call.url.includes("microsofttranslator"));
const patches = (mock) =>
  mock.calls
    .filter((call) => call.method === "PATCH")
    .map((call) => JSON.parse(call.body));

test("only changed Japanese fields are translated; corrected English and images never trigger translation", () => {
  assert.deepEqual(
    planTranslation("reports", old, {
      ...old,
      titleEn: "Corrected",
      eyecatch: { url: "changed" },
    }),
    [],
  );
  assert.deepEqual(
    planTranslation("reports", old, updated).map((job) => job.field),
    ["title"],
  );
  assert.deepEqual(
    planTranslation("reports", old, { ...old, content: "" }).map((job) => [
      job.field,
      job.text,
    ]),
    [["content", ""]],
  );
  assert.equal(planTranslation("reports", null, old, true).length, 0);
});

test("translation field coverage matches all fourteen existing CMS English inputs", async () => {
  const { readFile } = await import("node:fs/promises");
  let count = 0;
  for (const [api, fields] of Object.entries(translationFields)) {
    const schema = JSON.parse(
      await readFile(new URL(`../cms/schemas/${api}.json`, import.meta.url)),
    );
    const english = schema.apiFields
      .filter((field) => field.fieldId.endsWith("En"))
      .map((field) => field.fieldId)
      .sort();
    assert.deepEqual(fields.map((field) => `${field}En`).sort(), english);
    count += fields.length;
  }
  assert.equal(count + 1, 14);
});

test("contact reordering and destination edits preserve corrected labels; a changed Japanese label only updates its own row", async () => {
  const before = {
    contacts: [
      {
        fieldId: "contactLink",
        label: "メール",
        labelEn: "Corrected email",
        value: "a@example.test",
      },
      {
        fieldId: "contactLink",
        label: "サイト",
        labelEn: "My site",
        value: "https://example.test",
      },
    ],
  };
  const reordered = { contacts: [...before.contacts].reverse() };
  assert.equal(planTranslation("settings", before, reordered).length, 0);
  assert.equal(
    planTranslation("settings", before, {
      contacts: [
        { ...before.contacts[0], value: "b@example.test" },
        before.contacts[1],
      ],
    }).length,
    0,
  );
  assert.equal(
    planTranslation("settings", before, {
      contacts: before.contacts.map((row, index) => ({
        ...row,
        value: before.contacts[1 - index].value,
      })),
    }).length,
    0,
  );
  assert.equal(
    planTranslation("settings", before, {
      contacts: before.contacts.map((row, index) => ({
        ...row,
        label: before.contacts[1 - index].label,
      })),
    }).length,
    2,
  );
  const after = {
    contacts: [
      { ...before.contacts[1], label: "公式サイト" },
      before.contacts[0],
    ],
  };
  const mock = cmsMock(after);
  assert.equal(
    await saveTranslation(
      { api: "settings", before, after },
      env,
      mock.fetcher,
    ),
    "translated",
  );
  assert.deepEqual(patches(mock), [
    {
      contacts: [
        { ...after.contacts[0], labelEn: "English: 公式サイト" },
        before.contacts[0],
      ],
    },
  ]);
});

test("valid signed webhook replaces only the changed English field", async () => {
  const mock = cmsMock(updated);
  const response = await onRequestPost(
    { request: request(event()), env },
    mock.fetcher,
  );
  assert.equal(response.status, 200);
  assert.deepEqual(patches(mock), [{ titleEn: "English: 新見出し" }]);
  assert.equal(azureCalls(mock).length, 1);
  assert.equal(
    azureCalls(mock)[0].headers["Ocp-Apim-Subscription-Region"],
    "test-region",
  );
  assert.ok(!mock.calls[0].headers["Ocp-Apim-Subscription-Key"]);
});

test("English-only edits and the recursive translation save notification make no requests", async () => {
  const after = { ...updated, titleEn: "Corrected again" };
  const mock = cmsMock(after);
  const response = await onRequestPost(
    { request: request(event(after, updated)), env },
    mock.fetcher,
  );
  assert.equal(response.status, 200);
  assert.equal(mock.calls.length, 0);
});

test("disabled deployment, forged signatures, and wrong CMS service cannot translate or write", async () => {
  const mock = cmsMock(updated);
  assert.equal(
    (
      await onRequestPost(
        {
          request: request(event()),
          env: { ...env, TRANSLATION_ENABLED: "false" },
        },
        mock.fetcher,
      )
    ).status,
    503,
  );
  assert.equal(
    (
      await onRequestPost(
        { request: request(event(), false), env },
        mock.fetcher,
      )
    ).status,
    401,
  );
  assert.equal(
    (
      await onRequestPost(
        { request: request({ ...event(), service: "another" }), env },
        mock.fetcher,
      )
    ).status,
    400,
  );
  assert.equal(mock.calls.length, 0);
});

test("drafts and deleted contents are not translated or published", async () => {
  const mock = cmsMock(updated);
  const draft = event();
  draft.contents.new.status = ["PUBLISH", "DRAFT"];
  assert.equal(
    (await onRequestPost({ request: request(draft), env }, mock.fetcher))
      .status,
    200,
  );
  assert.equal(
    (
      await onRequestPost(
        {
          request: request({
            ...event(),
            type: "delete",
            contents: { new: null },
          }),
          env,
        },
        mock.fetcher,
      )
    ).status,
    200,
  );
  assert.equal(mock.calls.length, 0);
});

test("settings object webhook works without a content ID", async () => {
  const before = { career: "略歴", careerEn: "Edited career" };
  const after = { ...before, career: "新しい略歴" };
  const mock = cmsMock(after);
  assert.equal(
    (
      await onRequestPost(
        { request: request(event(after, before, "settings")), env },
        mock.fetcher,
      )
    ).status,
    200,
  );
  assert.deepEqual(patches(mock), [{ careerEn: "English: 新しい略歴" }]);
});

test("replayed or outdated notifications do not invoke Azure", async () => {
  const mock = cmsMock({
    ...updated,
    updatedAt: "3",
    titleEn: "Already translated and corrected",
  });
  const response = await onRequestPost(
    { request: request(event()), env },
    mock.fetcher,
  );
  assert.equal(response.status, 409);
  assert.equal(azureCalls(mock).length, 0);
  assert.equal(patches(mock).length, 0);
});

test("an edit during translation cancels the save", async () => {
  const mock = cmsMock(updated, {
    latest: { ...updated, titleEn: "Concurrent correction" },
  });
  assert.equal(
    await saveTranslation(
      { api: "reports", id: "article", before: old, after: updated },
      env,
      mock.fetcher,
    ),
    "stale",
  );
  assert.equal(patches(mock).length, 0);
});

test("clearing a Japanese field clears its English counterpart without an Azure request", async () => {
  const after = { ...old, content: "" };
  const mock = cmsMock(after);
  await saveTranslation(
    { api: "reports", id: "article", before: old, after },
    env,
    mock.fetcher,
  );
  assert.deepEqual(patches(mock), [{ contentEn: "" }]);
  assert.equal(azureCalls(mock).length, 0);
});

test("Azure failure preserves all existing English fields", async () => {
  const mock = cmsMock(updated, { azureStatus: 429 });
  await assert.rejects(
    saveTranslation(
      { api: "reports", id: "article", before: old, after: updated },
      env,
      mock.fetcher,
    ),
    /Azure Translator HTTP 429/,
  );
  assert.equal(patches(mock).length, 0);
});

test("HTML translation preserves images, links, and empty alt while translating existing alt and title", async () => {
  const content =
    '<p><span style="color: rgb(0, 0, 0);">本文</span></p><figure><img src="https://images.microcms-assets.io/fixture/a.jpg" alt="写真の説明" /><figcaption>写真説明</figcaption></figure><a href="/reports/example/" title="リンク説明">記事</a><img src="https://images.microcms-assets.io/fixture/b.jpg" alt="" />';
  const after = { ...old, content };
  const mock = cmsMock(after, {
    translate: (value) =>
      value
        .replaceAll("本文", "Body")
        .replaceAll("写真の説明", "Photo alt")
        .replaceAll("写真説明", "Caption")
        .replaceAll("リンク説明", "Link title")
        .replaceAll("記事", "Report"),
  });
  await saveTranslation(
    { api: "reports", id: "article", before: old, after },
    env,
    mock.fetcher,
  );
  const translated = patches(mock)[0].contentEn;
  assert.match(translated, /alt="Photo alt"/);
  assert.match(translated, /alt=""/);
  assert.match(translated, /title="Link title"/);
  assert.match(translated, /href="\/reports\/example\/"/);
  assert.match(translated, /<figcaption>Caption<\/figcaption>/);
  assert.ok(
    azureCalls(mock).some((call) => call.url.includes("textType=html")),
  );
});

test("changed asset URLs in a translation are rejected", async () => {
  const after = {
    ...old,
    content: '<p>本文</p><img src="https://example.test/source.jpg" />',
  };
  const mock = cmsMock(after, {
    translate: (value) => value.replace("source.jpg", "other.jpg"),
  });
  await assert.rejects(
    saveTranslation(
      { api: "reports", id: "article", before: old, after },
      env,
      mock.fetcher,
    ),
    /HTML structure or URLs/,
  );
  assert.equal(patches(mock).length, 0);
});

test("oversized translation text is rejected without invoking Azure or writing CMS", async () => {
  const after = { ...old, title: "あ".repeat(50001) };
  const mock = cmsMock(after);
  await assert.rejects(
    saveTranslation(
      { api: "reports", id: "article", before: old, after },
      env,
      mock.fetcher,
    ),
    /too large/,
  );
  assert.equal(azureCalls(mock).length, 0);
  assert.equal(patches(mock).length, 0);
});

test("initial bulk defaults to read-only and does not overwrite existing English", async () => {
  const calls = [];
  const fetcher = async (url, init) => {
    calls.push({ url, init });
    const api = new URL(url).pathname.split("/")[3];
    if (api === "settings")
      return json({ career: "略歴", careerEn: "Corrected" });
    const contents = api === "reports" ? [{ ...old, contentEn: "" }] : [];
    return json({ contents, offset: 0, totalCount: contents.length });
  };
  const result = await initialTranslation(env, { fetcher, log() {} });
  assert.deepEqual(result, { records: 1, fields: 1, applied: false });
  assert.equal(calls.length, 5);
  assert.ok(
    calls.every(
      (call) =>
        !call.url.includes("microsofttranslator") &&
        call.init.method !== "PATCH",
    ),
  );
  await assert.rejects(
    initialTranslation(
      { ...env, TRANSLATION_ENABLED: "false" },
      { apply: true, fetcher },
    ),
    /requires/,
  );
});

test("first publication fills missing English fields but preserves an already corrected title", async () => {
  const after = { ...old, contentEn: "" };
  const mock = cmsMock(after, {
    translate: (value) => value.replace("本文", "Body"),
  });
  const response = await onRequestPost(
    { request: request(event(after, null)), env },
    mock.fetcher,
  );
  assert.equal(response.status, 200);
  assert.deepEqual(patches(mock), [{ contentEn: "<p>Body</p>" }]);
});

test("payloads above one MiB are rejected before signature verification or external requests", async () => {
  const mock = cmsMock(updated);
  const response = await onRequestPost(
    { request: request({ text: "a".repeat(1024 * 1024) }), env },
    mock.fetcher,
  );
  assert.equal(response.status, 413);
  assert.equal(mock.calls.length, 0);
});

test("a changed non-text HTML attribute is rejected before CMS write", async () => {
  const after = { ...old, content: '<p class="original">本文</p>' };
  const mock = cmsMock(after, {
    translate: (value) => value.replace('class="original"', 'class="changed"'),
  });
  await assert.rejects(
    saveTranslation(
      { api: "reports", id: "article", before: old, after },
      env,
      mock.fetcher,
    ),
    /HTML structure or URLs/,
  );
  assert.equal(patches(mock).length, 0);
});

test("initial apply saves only missing English and is safe to rerun", async () => {
  let record = {
    id: "photo",
    photoAlt: "日本語の説明",
    photoAltEn: "",
    title: "説明",
    titleEn: "Corrected caption",
  };
  const writes = [];
  const fetcher = async (url, init = {}) => {
    if (url.includes("microsofttranslator"))
      return json(
        JSON.parse(init.body).map(() => ({
          translations: [{ text: "English description", to: "en" }],
        })),
      );
    const path = new URL(url).pathname;
    if (path === "/api/v1/settings") return json({});
    if (path === "/api/v1/gallery/photo") {
      if (init.method === "PATCH") {
        const patch = JSON.parse(init.body);
        writes.push(patch);
        record = { ...record, ...patch };
      }
      return json(record);
    }
    const contents = path === "/api/v1/gallery" ? [record] : [];
    return json({ contents, totalCount: contents.length, offset: 0 });
  };
  assert.deepEqual(
    await initialTranslation(env, { apply: true, fetcher, log() {} }),
    { records: 1, fields: 1, applied: true },
  );
  assert.deepEqual(writes, [{ photoAltEn: "English description" }]);
  assert.deepEqual(
    await initialTranslation(env, { apply: true, fetcher, log() {} }),
    { records: 0, fields: 0, applied: true },
  );
});
