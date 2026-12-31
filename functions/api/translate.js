import {
  cmsConfig,
  saveTranslation,
  translationFields,
} from "../../scripts/lib/translation.mjs";

async function validSignature(body, signature, secret) {
  if (!/^[a-f0-9]{64}$/.test(signature ?? "")) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  const bytes = Uint8Array.from(signature.match(/../g), (byte) =>
    Number.parseInt(byte, 16),
  );
  return crypto.subtle.verify("HMAC", key, bytes, body);
}

export async function onRequestPost({ request, env }, fetcher = fetch) {
  const reply = (status, result) =>
    Response.json(
      { result },
      { status, headers: { "Cache-Control": "no-store" } },
    );
  // Deploying the code alone must never enable paid calls or CMS writes.
  if (env.TRANSLATION_ENABLED !== "true") return reply(503, "disabled");
  if (!env.MICROCMS_TRANSLATION_WEBHOOK_SECRET)
    return reply(503, "not-configured");
  const reader = request.body?.getReader();
  if (!reader) return reply(400, "missing-body");
  const chunks = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 1024 * 1024) {
      await reader.cancel();
      return reply(413, "body-too-large");
    }
    chunks.push(value);
  }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.length;
  }
  if (
    !(await validSignature(
      body,
      request.headers.get("x-microcms-signature"),
      env.MICROCMS_TRANSLATION_WEBHOOK_SECRET,
    ))
  )
    return reply(401, "invalid-signature");
  let event;
  try {
    event = JSON.parse(new TextDecoder().decode(body));
  } catch {
    return reply(400, "invalid-json");
  }
  try {
    const { service } = cmsConfig(env);
    if (
      event?.service !== service ||
      !Object.hasOwn(translationFields, event?.api ?? "")
    )
      return reply(400, "unexpected-service-or-api");
    if (!["new", "edit"].includes(event.type)) return reply(200, "ignored");
    const next = event.contents?.new;
    // Translate at publication, never publish or send unpublished drafts to Azure.
    if (
      !next?.status?.includes("PUBLISH") ||
      next.status.includes("DRAFT") ||
      !next.publishValue
    )
      return reply(200, "unpublished");
    if (
      event.api !== "settings" &&
      (!event.id || next.publishValue.id !== event.id)
    )
      return reply(400, "invalid-content-id");
    const before = event.contents?.old?.publishValue ?? null;
    const result = await saveTranslation(
      {
        api: event.api,
        id: event.id,
        before,
        after: next.publishValue,
        initial: !before,
      },
      env,
      fetcher,
    );
    return reply(result === "stale" ? 409 : 200, result);
  } catch (error) {
    // Do not log raw requests, draft keys, API responses, or article text.
    console.error(
      "Translation failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return reply(502, "translation-failed");
  }
}
