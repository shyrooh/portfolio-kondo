import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { test } from "node:test";
import { diffSchema, validateSchemas } from "../scripts/cmsSchema.mjs";

const root = new URL("../cms/schemas/", import.meta.url);
const schemas = await Promise.all(
  (await readdir(root)).map(async (name) =>
    JSON.parse(await readFile(new URL(name, root), "utf8")),
  ),
);

test("local schemas have valid IDs and resolvable API/custom references", () => {
  validateSchemas(schemas);
  const broken = structuredClone(schemas);
  broken
    .find((schema) => schema.endpoint === "gallery")
    .apiFields.find(
      (field) => field.fieldId === "location",
    ).referencedApiEndpoint = "missing";
  assert.throws(() => validateSchemas(broken), /Unknown reference/);
});

test("current article content and relation definitions are retained", async () => {
  const before = JSON.parse(
    await readFile(
      new URL("../cms/production/reports.json", import.meta.url),
      "utf8",
    ),
  );
  const desired = schemas.find((schema) => schema.endpoint === "reports");
  const changes = diffSchema(desired, {
    ...before,
    name: desired.name,
    type: desired.type,
  });
  assert.deepEqual(
    changes.filter((change) => !change.startsWith("add apiFields.")),
    [],
  );
  assert.ok(!desired.apiFields.some((field) => field.fieldId === "body"));
});

test("diff reports destructive changes, required changes and ordering; ignores empty GET defaults", () => {
  const current = {
    name: "Test",
    type: "list",
    apiFields: [
      {
        fieldId: "title",
        name: "Title",
        kind: "text",
        required: false,
        description: null,
        isUnique: false,
      },
      { fieldId: "content", name: "Content", kind: "richEditorV2" },
    ],
    customFields: [],
  };
  const desired = structuredClone(current);
  delete desired.apiFields[0].description;
  delete desired.apiFields[0].isUnique;
  assert.deepEqual(diffSchema(desired, current), []);
  desired.apiFields[0].required = true;
  desired.apiFields.pop();
  assert.deepEqual(diffSchema(desired, current), [
    "change apiFields.title",
    "remove apiFields.content",
  ]);
  const reordered = structuredClone(current);
  reordered.apiFields.reverse();
  assert.deepEqual(diffSchema(reordered, current), ["reorder apiFields"]);
});

test("Galleryは本番スキーマを維持し、掲載記事用の手動参照を追加しない", async () => {
  const before = JSON.parse(
    await readFile(
      new URL("../cms/production/gallery.json", import.meta.url),
      "utf8",
    ),
  );
  const desired = schemas.find((schema) => schema.endpoint === "gallery");
  assert.deepEqual(
    diffSchema(desired, { ...before, name: desired.name, type: desired.type }),
    [],
  );
});

test("サイト設定は必要な項目を保持し、廃止したトップ原稿を含めない", async () => {
  const current = JSON.parse(
    await readFile(
      new URL("../cms/production/settings.json", import.meta.url),
      "utf8",
    ),
  );
  const desired = schemas.find((schema) => schema.endpoint === "settings");
  assert.equal(desired.name, "サイト設定");
  for (const fieldId of [
    "heroTitle",
    "heroIntroduction",
    "name",
    "role",
    "portraitAlt",
  ]) {
    assert.ok(!current.apiFields.some((field) => field.fieldId === fieldId));
  }
  assert.deepEqual(
    desired.apiFields.map((field) => field.fieldId),
    [
      "visionTitle",
      "visionBody",
      "featuredPhotos",
      "career",
      "contactEmail",
      "linkedinUrl",
      "xUrl",
      "portrait",
      "heroImage",
    ],
  );
  assert.equal(
    desired.apiFields.find((field) => field.fieldId === "heroImage").kind,
    "media",
  );
});
