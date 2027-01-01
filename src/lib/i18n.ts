export type Locale = "ja" | "en";
export const localeFromPath = (path: string): Locale =>
  path === "/en" || path.startsWith("/en/") ? "en" : "ja";
export const localizedPath = (path: string, locale: Locale) => {
  const original = path.replace(/^\/en(?=\/|$)/, "") || "/";
  return locale === "en" ? `/en${original}` : original;
};
