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

test("Galleryは英語欄の追加だけで、掲載記事用の手動参照を追加しない", async () => {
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

test("every translatable input has an optional English field of the same kind", () => {
  const shared = new Set(["contactEmail", "linkedinUrl", "xUrl"]);
  let added = 0;
  for (const schema of schemas) {
    for (const field of schema.apiFields) {
      if (
        field.fieldId.endsWith("En") ||
        shared.has(field.fieldId) ||
        !["text", "textArea", "richEditorV2"].includes(field.kind)
      )
        continue;
      const english = schema.apiFields.find(
        (candidate) => candidate.fieldId === `${field.fieldId}En`,
      );
      assert.ok(english, `${schema.endpoint}.${field.fieldId}`);
      assert.equal(english.kind, field.kind);
      assert.equal(english.required, false);
      added++;
    }
  }
  assert.equal(added, 18);
});
