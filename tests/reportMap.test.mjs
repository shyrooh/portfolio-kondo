import assert from "node:assert/strict";
import { test } from "node:test";
import {
  REPORT_MAP_CITIES,
  reportMapCities,
  mapPoint,
} from "../src/lib/reportMap.ts";

const location = (id, name = "CMSの都市名") => ({
  id,
  name,
  country: "CMSの国名",
});
const report = (id, locations) => ({ id, title: id, locations });

test("都市IDの参照で記事を対応付け、複数都市・複数記事とCMSの表記を保持する", () => {
  const a = location(REPORT_MAP_CITIES[0].id);
  const b = location(REPORT_MAP_CITIES[1].id);
  const shared = report("shared", [a, b, a]);
  const cities = reportMapCities([shared, report("second", [b])]);
  assert.deepEqual(
    cities.map((city) => city.reports.map((item) => item.id)),
    [["shared"], ["shared", "second"]],
  );
  assert.equal(cities[0].location.name, "CMSの都市名");
  assert.deepEqual(
    cities.map((city) => city.number),
    [1, 2],
  );
});

test("未確認都市・位置参照なし・記事なしは推測で地図に追加しない", () => {
  assert.deepEqual(reportMapCities([]), []);
  assert.deepEqual(
    reportMapCities([
      report("missing", []),
      report("unknown", [location("unknown", "キーウ")]),
    ]),
    [],
  );
  const cities = reportMapCities([
    report("known", [location(REPORT_MAP_CITIES[6].id)]),
  ]);
  assert.deepEqual(
    cities.map((city) => city.number),
    [7],
  );
});

test("検証済み7都市は各図内に収まり、東西・南北と近接都市の位置関係を保つ", () => {
  assert.equal(new Set(REPORT_MAP_CITIES.map((city) => city.id)).size, 7);
  for (const city of REPORT_MAP_CITIES) {
    const { x, y } = mapPoint(city.longitude, city.latitude, city.panel);
    const [width, height] = city.panel === "kyiv" ? [400, 230] : [780, 576];
    assert.ok(x > 0 && x < width && y > 0 && y < height);
    assert.ok(x + city.dx > 18 && x + city.dx < width - 18);
    assert.ok(y + city.dy > 18 && y + city.dy < height - 18);
  }
  const [bucha, irpin, kyiv] = REPORT_MAP_CITIES.slice(3, 6).map((city) =>
    mapPoint(city.longitude, city.latitude, "kyiv"),
  );
  assert.ok(bucha.x < irpin.x && irpin.x < kyiv.x);
  assert.ok(bucha.y < irpin.y && irpin.y < kyiv.y);
});
