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
    diffSchema(desired, {
      ...before,
      name: desired.name,
      type: desired.type,
    }).filter((change) => !/^add apiFields\.\w+En$/.test(change)),
    [],
  );
});

test("サイト設定は本番定義と一致し、指定された固定情報を含めない", async () => {
  const current = JSON.parse(
    await readFile(
      new URL("../cms/production/settings.json", import.meta.url),
      "utf8",
    ),
  );
  const desired = schemas.find((schema) => schema.endpoint === "settings");
  const original = structuredClone(desired);
  original.apiFields = original.apiFields.filter(
    (field) => !field.fieldId.endsWith("En"),
  );
  original.customFields.forEach((field) => {
    field.fields = field.fields.filter((input) => input.fieldId !== "labelEn");
    field.fieldOrderByColumn = field.fieldOrderByColumn.map((row) =>
      row.filter((id) => id !== "labelEn"),
    );
  });
  assert.equal(desired.name, "サイト設定");
  assert.deepEqual(
    diffSchema(original, {
      ...current,
      name: desired.name,
      type: desired.type,
    }),
    [],
  );
  assert.deepEqual(
    original.apiFields.map((field) => field.fieldId),
    [
      "heroImage",
      "featuredPhotos",
      "contacts",
      "visionTitle",
      "visionBody",
      "portrait",
      "career",
    ],
  );
  assert.equal(
    desired.apiFields.find((field) => field.fieldId === "heroImage").kind,
    "media",
  );
});

test("all editable display text has optional English input, fixed identity and shared destinations stay unchanged", () => {
  let count = 0;
  for (const schema of schemas) {
    for (const field of schema.apiFields.filter(
      (field) =>
        !field.fieldId.endsWith("En") &&
        !(schema.endpoint === "reports" && field.fieldId === "mapUrl") &&
        ["text", "textArea", "richEditorV2"].includes(field.kind),
    )) {
      const translated = schema.apiFields.find(
        (input) => input.fieldId === field.fieldId + "En",
      );
      assert.equal(translated?.kind, field.kind);
      assert.equal(translated.required, false);
      count++;
    }
  }
  assert.equal(count, 13);
  const reports = schemas.find((schema) => schema.endpoint === "reports");
  assert.equal(
    reports.apiFields.find((field) => field.fieldId === "mapUrl").kind,
    "text",
  );
  assert.ok(!reports.apiFields.some((field) => field.fieldId === "mapUrlEn"));
  const settings = schemas.find((schema) => schema.endpoint === "settings");
  assert.equal(
    settings.customFields[0].fields.find((field) => field.fieldId === "labelEn")
      .required,
    false,
  );
  assert.ok(
    !settings.apiFields.some((field) =>
      ["nameEn", "roleEn", "portraitAltEn", "heroTitleEn"].includes(
        field.fieldId,
      ),
    ),
  );
});
