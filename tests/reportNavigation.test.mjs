import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { test } from "node:test";
import ts from "typescript";
import { localeFromPath } from "../src/lib/i18n.ts";

const frontmatter = readFileSync(
  new URL("../src/pages/reports/[id].astro", import.meta.url),
  "utf8",
).split("---")[1];
async function paths(reports) {
  const code = frontmatter
    .replace(/^import .*\n/gm, "")
    .replace("export const getStaticPaths", "const getStaticPaths");
  const context = vm.createContext({
    getCms: async () => ({ reports }),
    Astro: { props: {}, url: { pathname: "/reports/test/" } },
    localeFromPath,
  });
  vm.runInContext(
    ts.transpileModule(`${code}\nglobalThis.result = getStaticPaths();`, {
      compilerOptions: { target: ts.ScriptTarget.ES2022 },
    }).outputText,
    context,
  );
  return context.result;
}
test("最新・中間・最古の記事から、一覧と同じ公開順で前後へ移動できる", async () => {
  const reports = [{ id: "newest" }, { id: "middle" }, { id: "oldest" }];
  const result = await paths(reports);
  assert.equal(result[0].props.previous.id, "middle");
  assert.equal(result[0].props.next, undefined);
  assert.equal(result[1].props.previous.id, "oldest");
  assert.equal(result[1].props.next.id, "newest");
  assert.equal(result[2].props.previous, undefined);
  assert.equal(result[2].props.next.id, "middle");
  assert.equal(result[1].params.id, "middle");
});
test("記事0件・1件で存在しない移動先を作らない", async () => {
  assert.equal((await paths([])).length, 0);
  const result = await paths([{ id: "only" }]);
  assert.equal(result[0].props.previous, undefined);
  assert.equal(result[0].props.next, undefined);
});
