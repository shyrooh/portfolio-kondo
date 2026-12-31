import sanitizeHtml from "sanitize-html";

export const translationFields = {
  reports: ["title", "content", "eyecatchAlt", "eyecatchCaption"],
  gallery: ["title", "photoAlt", "takenDate"],
  locations: ["name", "country"],
  categories: ["name"],
  settings: ["visionTitle", "visionBody", "career"],
};

const text = (value) => {
  if (value == null) return "";
  if (typeof value !== "string") throw new Error("Invalid text field");
  return value;
};
const rows = (value) => {
  if (value == null) return [];
  if (
    !Array.isArray(value) ||
    value.some((row) => !row || row.fieldId !== "contactLink")
  )
    throw new Error("Invalid contacts");
  return value;
};

export function planTranslation(api, before, after, initial = false) {
  if (!Object.hasOwn(translationFields, api))
    throw new Error("Unknown CMS API");
  const jobs = [];
  const add = (field, old, current, row = null) => {
    const source = text(current[field]);
    const target = text(current[`${field}En`]);
    if (
      initial ? target.trim() || !source.trim() : source === text(old?.[field])
    )
      return;
    jobs.push({
      field,
      row,
      text: source.trim() ? source : "",
      type: field === "content" ? "html" : "plain",
    });
  };
  for (const field of translationFields[api]) add(field, before, after);
  if (api === "settings") {
    const previous = rows(before?.contacts);
    const labels = (contacts) => contacts.map((row) => text(row.label));
    if (
      !initial &&
      JSON.stringify(labels(previous)) ===
        JSON.stringify(labels(rows(after.contacts)))
    )
      return jobs;
    rows(after.contacts).forEach((row, index) => {
      // Reordering or changing a destination alone must not retranslate a label.
      const sameDestination = previous.filter(
        (old) => text(old.value) === text(row.value),
      );
      const old =
        sameDestination.length === 1
          ? sameDestination[0]
          : previous.find((old) => text(old.label) === text(row.label));
      add("label", old, row, index);
    });
  }
  return jobs;
}

function version(api, value) {
  return JSON.stringify([
    value.updatedAt,
    value.revisedAt,
    ...translationFields[api].flatMap((field) => [
      text(value[field]),
      text(value[`${field}En`]),
    ]),
    api === "settings" ? rows(value.contacts) : null,
  ]);
}

// This is an editor round-trip, not the publication sanitizer in microcms.ts.
const editorHtml = {
  allowedTags: false,
  allowedAttributes: false,
  allowVulnerableTags: true,
  parseStyleAttributes: false,
};
function inspectHtml(html) {
  const tags = [];
  const attributes = [];
  sanitizeHtml(html, {
    ...editorHtml,
    onOpenTag(tag, attrs) {
      tags.push([
        tag,
        Object.entries(attrs)
          .filter(([name]) => !["alt", "title"].includes(name))
          .sort(([left], [right]) => left.localeCompare(right)),
      ]);
      for (const name of ["alt", "title"]) {
        if (attrs[name]?.trim())
          attributes.push({ index: tags.length - 1, name, text: attrs[name] });
      }
    },
  });
  return { tags, attributes };
}

async function azureBatch(inputs, type, env, fetcher) {
  if (!inputs.length) return [];
  if (!env.AZURE_TRANSLATOR_KEY)
    throw new Error("Missing Azure Translator key");
  // Reject oversized inputs instead of splitting HTML or silently truncating text.
  if (
    inputs.reduce((sum, input) => sum + [...input].length, 0) > 50000 ||
    inputs.length > 1000
  )
    throw new Error("Azure translation request too large");
  const headers = {
    "Content-Type": "application/json",
    "Ocp-Apim-Subscription-Key": env.AZURE_TRANSLATOR_KEY,
  };
  if (env.AZURE_TRANSLATOR_REGION)
    headers["Ocp-Apim-Subscription-Region"] = env.AZURE_TRANSLATOR_REGION;
  const response = await fetcher(
    `https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&from=ja&to=en&textType=${type}`,
    {
      method: "POST",
      headers,
      body: JSON.stringify(inputs.map((Text) => ({ Text }))),
      signal: AbortSignal.timeout(20000),
    },
  );
  if (!response.ok) throw new Error(`Azure Translator HTTP ${response.status}`);
  const data = await response.json();
  if (!Array.isArray(data) || data.length !== inputs.length)
    throw new Error("Invalid Azure response");
  return data.map((item) => {
    const translation = item?.translations?.find(
      (result) => result.to === "en",
    );
    if (typeof translation?.text !== "string" || !translation.text.trim())
      throw new Error("Missing English translation");
    return translation.text;
  });
}

async function translateJobs(jobs, env, fetcher) {
  const result = new Map(
    jobs.filter((job) => !job.text).map((job) => [job, ""]),
  );
  const plain = jobs.filter((job) => job.text && job.type === "plain");
  const translated = await azureBatch(
    plain.map((job) => job.text),
    "plain",
    env,
    fetcher,
  );
  plain.forEach((job, index) => result.set(job, translated[index]));
  for (const job of jobs.filter((job) => job.text && job.type === "html")) {
    const source = inspectHtml(job.text);
    const [html] = await azureBatch([job.text], "html", env, fetcher);
    if (JSON.stringify(inspectHtml(html).tags) !== JSON.stringify(source.tags))
      throw new Error("Translation changed HTML structure or URLs");
    const descriptions = await azureBatch(
      source.attributes.map((attribute) => attribute.text),
      "plain",
      env,
      fetcher,
    );
    let index = -1;
    result.set(
      job,
      sanitizeHtml(html, {
        ...editorHtml,
        transformTags: {
          "*": (tagName, attribs) => {
            index++;
            source.attributes.forEach((attribute, item) => {
              if (attribute.index === index)
                attribs[attribute.name] = descriptions[item];
            });
            return { tagName, attribs };
          },
        },
      }),
    );
    if (
      JSON.stringify(inspectHtml(result.get(job)).tags) !==
      JSON.stringify(source.tags)
    )
      throw new Error("Translation changed HTML structure or URLs");
  }
  return result;
}

export function cmsConfig(env) {
  const service = env.MICROCMS_SERVICE_DOMAIN;
  if (
    !/^[a-z0-9][a-z0-9-]*$/.test(service ?? "") ||
    !env.MICROCMS_TRANSLATION_API_KEY
  )
    throw new Error("Missing CMS translation configuration");
  return { service, key: env.MICROCMS_TRANSLATION_API_KEY };
}

export async function cmsRequest(env, api, id, fetcher = fetch, patch) {
  if (
    !Object.hasOwn(translationFields, api) ||
    (api !== "settings" && !/^[a-zA-Z0-9_-]+$/.test(id ?? ""))
  )
    throw new Error("Invalid CMS path");
  const { service, key } = cmsConfig(env);
  const path = api === "settings" ? api : `${api}/${id}`;
  const response = await fetcher(
    `https://${service}.microcms.io/api/v1/${path}${patch ? "" : "?depth=0"}`,
    {
      method: patch ? "PATCH" : "GET",
      headers: {
        "X-MICROCMS-API-KEY": key,
        "Content-Type": "application/json",
        "Cache-Control": "no-cache",
      },
      ...(patch ? { body: JSON.stringify(patch) } : {}),
      signal: AbortSignal.timeout(15000),
    },
  );
  if (!response.ok) throw new Error(`CMS ${api} HTTP ${response.status}`);
  return response.json();
}

export async function saveTranslation(
  { api, id, before, after, initial = false },
  env,
  fetcher = fetch,
) {
  const jobs = planTranslation(api, before, after, initial);
  if (!jobs.length) return "unchanged";
  const current = await cmsRequest(env, api, id, fetcher);
  if (version(api, current) !== version(api, after)) return "stale";
  const translations = await translateJobs(jobs, env, fetcher);
  const latest = await cmsRequest(env, api, id, fetcher);
  if (version(api, latest) !== version(api, current)) return "stale";
  const patch = {};
  for (const job of jobs) {
    if (job.row === null) patch[`${job.field}En`] = translations.get(job);
    else {
      patch.contacts ??= rows(latest.contacts).map((row) => ({ ...row }));
      patch.contacts[job.row].labelEn = translations.get(job);
    }
  }
  // shortcut: microCMS has no conditional PATCH; avoid simultaneous editing during this final write.
  await cmsRequest(env, api, id, fetcher, patch);
  return "translated";
}
