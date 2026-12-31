import { localizedPath } from "../src/lib/i18n.ts";

export function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (
    !["GET", "HEAD"].includes(request.method) ||
    /^\/(?:api|_astro|images|\.well-known)(?:\/|$)/.test(url.pathname) ||
    (/\.[^/]+$/.test(url.pathname) && !/\.html?$/i.test(url.pathname))
  )
    return next();

  const country = request.cf?.country;
  // Country data is unavailable locally and for some visitors; keep their URL.
  if (
    typeof country !== "string" ||
    !/^[A-Z]{2}$/.test(country) ||
    country === "XX"
  )
    return next();

  const pathname = localizedPath(url.pathname, country === "JP" ? "ja" : "en");
  if (pathname === url.pathname) return next();
  url.pathname = pathname;
  return new Response(null, {
    status: 302,
    headers: { Location: url.href, "Cache-Control": "private, no-store" },
  });
}
