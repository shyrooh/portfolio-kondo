import assert from "node:assert/strict";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const cmsRoot = new URL("../cms/", import.meta.url);

export function validateSchemas(schemas) {
  const endpoints = new Set(schemas.map((schema) => schema.endpoint));
  assert.equal(endpoints.size, schemas.length, "Duplicate endpoints");
  for (const schema of schemas) {
    assert.match(schema.endpoint, /^[a-z0-9_-]{3,32}$/);
    assert.ok(["list", "object"].includes(schema.type));
    assert.ok(schema.name && schema.apiFields.length);
    const customIds = new Set(
      schema.customFields.map((field) => field.fieldId),
    );
    for (const fields of [
      schema.apiFields,
      ...schema.customFields.map((custom) => custom.fields),
    ]) {
      assert.equal(
        new Set(fields.map((field) => field.fieldId)).size,
        fields.length,
      );
      for (const field of fields) {
        assert.match(field.fieldId, /^[a-zA-Z0-9_-]{2,20}$/);
        assert.ok(
          !/^(id|createdAt|updatedAt|publishedAt|revisedAt|fieldId)$/i.test(
            field.fieldId,
          ),
        );
        assert.ok(field.name && field.kind);
        if (["relation", "relationList"].includes(field.kind)) {
          assert.ok(
            endpoints.has(field.referencedApiEndpoint),
            `Unknown reference: ${field.fieldId}`,
          );
        }
        if (field.kind === "repeater") {
          assert.ok(field.customFieldIds?.length);
          for (const id of field.customFieldIds)
            assert.ok(customIds.has(id), `Unknown custom field: ${id}`);
        }
      }
    }
  }
}

// GET responses include empty defaults that may be omitted in creation payloads.
function normalize(value) {
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .filter(
          ([key, item]) =>
            item !== null &&
            item !== false &&
            !(key === "listViewFieldId" && item === "DEFAULT") &&
            !(Array.isArray(item) && !item.length),
        )
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, item]) => [key, normalize(item)]),
    );
  }
  return value;
}

export function diffSchema(desired, actual) {
  const changes = [];
  for (const key of ["name", "type"]) {
    if (desired[key] !== actual[key])
      changes.push(`change ${key}: ${actual[key]} -> ${desired[key]}`);
  }
  for (const key of ["apiFields", "customFields"]) {
    const current = new Map(actual[key].map((field) => [field.fieldId, field]));
    for (const field of desired[key]) {
      const previous = current.get(field.fieldId);
      if (!previous) changes.push(`add ${key}.${field.fieldId}`);
      else if (
        JSON.stringify(normalize(field)) !== JSON.stringify(normalize(previous))
      ) {
        changes.push(`change ${key}.${field.fieldId}`);
      }
      current.delete(field.fieldId);
    }
    for (const id of current.keys()) changes.push(`remove ${key}.${id}`);
    if (
      JSON.stringify(desired[key].map((f) => f.fieldId)) !==
        JSON.stringify(actual[key].map((f) => f.fieldId)) &&
      !changes.some(
        (change) =>
          change.startsWith(`add ${key}.`) ||
          change.startsWith(`remove ${key}.`),
      )
    ) {
      changes.push(`reorder ${key}`);
    }
  }
  return changes;
}

async function main() {
  const args = process.argv.slice(2);
  assert.ok(
    args.every((arg) => ["--live", "--snapshot"].includes(arg)),
    "Use --live or --snapshot",
  );
  const live = args.includes("--live") || args.includes("--snapshot");
  const names = (await readdir(new URL("schemas/", cmsRoot)))
    .filter((name) => name.endsWith(".json"))
    .sort();
  const schemas = await Promise.all(
    names.map(async (name) =>
      JSON.parse(await readFile(new URL(`schemas/${name}`, cmsRoot), "utf8")),
    ),
  );
  validateSchemas(schemas);
  async function get(path) {
    const { SERVICE_ID: serviceId, MANAGEMENT_API_KEY: key } = process.env;
    assert.ok(
      serviceId && key,
      "Inject SERVICE_ID and MANAGEMENT_API_KEY from 1Password",
    );
    assert.equal(
      serviceId,
      "portfolio-kondo",
      "Unexpected service: expected portfolio-kondo",
    );
    const response = await fetch(
      `https://${serviceId}.microcms-management.io/api/v1/${path}`,
      {
        headers: { "X-MICROCMS-API-KEY": key },
        signal: AbortSignal.timeout(15000),
      },
    );
    if (!response.ok) throw new Error(`GET ${path}: HTTP ${response.status}`);
    return response.json();
  }
  const inventory = live
    ? await get("apis")
    : JSON.parse(
        await readFile(new URL("production/apis.json", cmsRoot), "utf8"),
      );
  assert.ok(Array.isArray(inventory.apis), "Invalid API inventory");
  const actual = new Map();
  for (const api of inventory.apis) {
    assert.match(api.endpoint, /^[a-z0-9_-]{3,32}$/);
    const data = live
      ? await get(`apis/${api.endpoint}`)
      : JSON.parse(
          await readFile(
            new URL(`production/${api.endpoint}.json`, cmsRoot),
            "utf8",
          ),
        );
    assert.ok(
      Array.isArray(data.apiFields) && Array.isArray(data.customFields),
      "Invalid API schema",
    );
    actual.set(api.endpoint, { ...api, ...data });
  }
  if (args.includes("--snapshot")) {
    for (const [endpoint, { apiFields, customFields }] of actual) {
      await writeFile(
        new URL(`production/${endpoint}.json`, cmsRoot),
        `${JSON.stringify({ apiFields, customFields }, null, 2)}\n`,
      );
    }
    await writeFile(
      new URL("production/apis.json", cmsRoot),
      `${JSON.stringify(inventory, null, 2)}\n`,
    );
  }
  let different = false;
  for (const schema of schemas) {
    const current = actual.get(schema.endpoint);
    const changes = current ? diffSchema(schema, current) : ["create API"];
    different ||= changes.length > 0;
    console.log(
      `${schema.endpoint}: ${changes.length ? changes.join(", ") : "in sync"}`,
    );
  }
  for (const endpoint of actual.keys()) {
    if (!schemas.some((schema) => schema.endpoint === endpoint)) {
      different = true;
      console.log(`${endpoint}: unmanaged API (kept)`);
    }
  }
  console.log(
    live
      ? "Compared with live portfolio-kondo; remote read only."
      : "Compared with saved snapshot; no network requests.",
  );
  process.exitCode = different ? 1 : 0;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 2;
  });
}
