import type { Report } from "./microcms";

// shortcut: verified CMS cities only; add sourced WGS84 coordinates for new cities (docs/report-map.md).
export const REPORT_MAP_CITIES = [
  {
    id: "yhdsvauxv",
    latitude: 52.22977,
    longitude: 21.01178,
    panel: "overview",
    dx: 0,
    dy: -28,
  },
  {
    id: "ofpdz-hv0",
    latitude: 49.93774,
    longitude: 23.38355,
    panel: "overview",
    dx: -30,
    dy: -32,
  },
  {
    id: "crsgn55a22",
    latitude: 49.83826,
    longitude: 24.02324,
    panel: "overview",
    dx: 30,
    dy: 32,
  },
  {
    id: "qy1ecaqhnc35",
    latitude: 50.54741,
    longitude: 30.20879,
    panel: "kyiv",
    dx: -24,
    dy: -20,
  },
  {
    id: "9h0csz9ddxc",
    latitude: 50.516667,
    longitude: 30.25,
    panel: "kyiv",
    dx: 30,
    dy: 12,
  },
  {
    id: "im798lcx09i",
    latitude: 50.45466,
    longitude: 30.5238,
    panel: "kyiv",
    dx: 0,
    dy: 30,
  },
  {
    id: "0zxkd98qer5c",
    latitude: 49.98177,
    longitude: 36.25475,
    panel: "overview",
    dx: 0,
    dy: -28,
  },
] as const;

export function reportMapCities(
  reports: Pick<Report, "id" | "title" | "locations">[],
) {
  return REPORT_MAP_CITIES.flatMap((city, index) => {
    const matching = reports.filter((report) =>
      report.locations.some((location) => location.id === city.id),
    );
    const location = matching[0]?.locations.find(
      (location) => location.id === city.id,
    );
    return location
      ? [{ ...city, number: index + 1, location, reports: matching }]
      : [];
  });
}

export function mapPoint(longitude: number, latitude: number, panel: string) {
  return panel === "kyiv"
    ? { x: (longitude - 30.12) * 800, y: (50.62 - latitude) * 800 }
    : { x: (longitude - 14) * 30, y: (56 - latitude) * 48 };
}
