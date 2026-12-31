import { pathToFileURL } from "node:url";
import {
  cmsConfig,
  cmsRequest,
  planTranslation,
  saveTranslation,
  translationFields,
} from "./lib/translation.mjs";

export async function initialTranslation(
  env,
  { apply = false, fetcher = fetch, log = console.log } = {},
) {
  const { service, key } = cmsConfig(env);
  if (
    apply &&
    (env.TRANSLATION_ENABLED !== "true" || !env.AZURE_TRANSLATOR_KEY)
  )
    throw new Error(
      "Applying translations requires TRANSLATION_ENABLED=true and Azure credentials",
    );
  let fields = 0;
  let records = 0;
  for (const api of Object.keys(translationFields)) {
    const contents = [];
    if (api === "settings")
      contents.push(await cmsRequest(env, api, null, fetcher));
    else {
      let total;
      do {
        const response = await fetcher(
          `https://${service}.microcms.io/api/v1/${api}?depth=0&limit=100&offset=${contents.length}&orders=id`,
          {
            headers: { "X-MICROCMS-API-KEY": key },
            signal: AbortSignal.timeout(15000),
          },
        );
        if (!response.ok) throw new Error(`CMS ${api} HTTP ${response.status}`);
        const page = await response.json();
        if (
          !Array.isArray(page.contents) ||
          !Number.isInteger(page.totalCount) ||
          page.totalCount < 0 ||
          page.offset !== contents.length ||
          (total !== undefined && total !== page.totalCount) ||
          (!page.contents.length && contents.length < page.totalCount) ||
          contents.length + page.contents.length > page.totalCount
        )
          throw new Error(`Invalid CMS pagination: ${api}`);
        total = page.totalCount;
        contents.push(...page.contents);
      } while (contents.length < total);
      if (new Set(contents.map((item) => item.id)).size !== contents.length)
        throw new Error(`Duplicate CMS IDs: ${api}`);
    }
    for (const after of contents) {
      const jobs = planTranslation(api, null, after, true);
      if (!jobs.length) continue;
      fields += jobs.length;
      records++;
      const result = apply
        ? await saveTranslation(
            { api, id: after.id, after, initial: true },
            env,
            fetcher,
          )
        : "dry-run";
      log(`${api}/${after.id ?? ""}: ${jobs.length} fields, ${result}`);
      if (result === "stale")
        throw new Error(
          "Content changed during initial translation; rerun after editing finishes",
        );
    }
  }
  return { records, fields, applied: apply };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    if (process.argv.slice(2).some((arg) => arg !== "--apply"))
      throw new Error("Use --apply or no arguments (dry-run)");
    console.log(
      await initialTranslation(process.env, {
        apply: process.argv.includes("--apply"),
      }),
    );
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
