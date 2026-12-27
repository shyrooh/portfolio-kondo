export type Locale = "ja" | "en";
export const localeFromPath = (path: string): Locale =>
  path === "/en" || path.startsWith("/en/") ? "en" : "ja";
export const localizedPath = (path: string, locale: Locale) => {
  const original = path.replace(/^\/en(?=\/|$)/, "") || "/";
  return locale === "en" ? `/en${original}` : original;
};

export function translationAvailable(
  path: string,
  data: {
    profile: Record<string, string>;
    reports: { id: string; translated?: boolean }[];
    gallery: { locations?: { id: string }[] }[];
    contacts: unknown[];
  },
) {
  const original = localizedPath(path, "ja").replace(/\/$/, "") || "/";
  const { profile } = data;
  if (original === "/")
    return !!(profile.heroTitle && profile.heroIntroduction);
  if (original === "/vision")
    return !!(profile.visionTitle && profile.visionBody);
  if (original === "/about")
    return !!(profile.name && profile.role && profile.career);
  if (original === "/contact") return data.contacts.length > 0;
  if (original === "/gallery")
    return data.gallery.some((photo) => photo.locations?.length);
  if (original.startsWith("/gallery/"))
    return data.gallery.some((photo) =>
      photo.locations?.some(
        (location) => original === `/gallery/${location.id}`,
      ),
    );
  if (original === "/reports")
    return data.reports.some((report) => report.translated);
  return data.reports.some(
    (report) => original === `/reports/${report.id}` && report.translated,
  );
}
