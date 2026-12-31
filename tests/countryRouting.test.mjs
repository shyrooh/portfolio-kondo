import assert from "node:assert/strict";
import { test } from "node:test";
import { onRequest } from "../functions/_middleware.js";

async function route(path, country, options = {}) {
  const request = new Request(`https://example.test${path}`, options);
  Object.defineProperty(request, "cf", { value: { country } });
  let forwarded = 0;
  const response = await onRequest({
    request,
    next() {
      forwarded++;
      return new Response("original page");
    },
  });
  return { response, forwarded };
}

test("Japan receives Japanese URLs and other countries receive English URLs", async () => {
  for (const [path, country, destination] of [
    ["/", "US", "/en/"],
    [
      "/reports/story/?country=Japan&page=2",
      "GB",
      "/en/reports/story/?country=Japan&page=2",
    ],
    ["/en/gallery/city/?page=2", "JP", "/gallery/city/?page=2"],
    ["/en/", "JP", "/"],
    ["/missing/", "FR", "/en/missing/"],
  ]) {
    const { response, forwarded } = await route(path, country);
    assert.equal(response.status, 302);
    assert.equal(
      response.headers.get("Location"),
      `https://example.test${destination}`,
    );
    assert.equal(response.headers.get("Cache-Control"), "private, no-store");
    assert.equal(forwarded, 0);
  }
});

test("correct language paths are served directly without redirect loops", async () => {
  for (const [path, country] of [
    ["/", "JP"],
    ["/reports/story/", "JP"],
    ["/en/", "US"],
    ["/en/gallery/city/", "DE"],
  ]) {
    const { response, forwarded } = await route(path, country);
    assert.equal(response.status, 200);
    assert.equal(forwarded, 1);
  }
  const head = await route("/about/", "US", { method: "HEAD" });
  assert.equal(head.response.status, 302);
});

test("missing or unknown country data never guesses a country or trusts caller headers", async () => {
  for (const country of [undefined, null, "XX", "T1", "", "us"]) {
    const { response, forwarded } = await route("/", country, {
      headers: { "CF-IPCountry": "US", "Accept-Language": "en" },
    });
    assert.equal(response.status, 200);
    assert.equal(forwarded, 1);
  }
  const japanese = await route("/", "JP", {
    headers: { "CF-IPCountry": "US", "Accept-Language": "en" },
  });
  assert.equal(japanese.response.status, 200);
});

test("assets, APIs, domain verification, and mutations are not redirected", async () => {
  for (const path of [
    "/_astro/site.js",
    "/images/photo.jpg",
    "/api/update",
    "/api",
    "/.well-known/acme-challenge/token",
    "/favicon.ico",
    "/robots.txt",
    "/manual.pdf",
  ]) {
    const { response, forwarded } = await route(path, "US");
    assert.equal(response.status, 200, path);
    assert.equal(forwarded, 1);
  }
  const mutation = await route("/reports/", "US", {
    method: "POST",
    body: "data",
  });
  assert.equal(mutation.response.status, 200);
});
