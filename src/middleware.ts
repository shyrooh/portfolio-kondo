import { defineMiddleware } from "astro:middleware";
import { localeFromPath } from "./lib/i18n";

export const onRequest = defineMiddleware((context, next) => {
  context.locals.locale = localeFromPath(context.url.pathname);
  return next();
});
