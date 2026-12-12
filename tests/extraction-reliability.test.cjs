require("./register.cjs");
const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  extractInstagramMedia,
  fetchInstagramEmbedFallback,
  normalizeInstagramMediaUrl,
  resolveInstagramShareUrl,
} = require("../lib/instagramExtractor.ts");
const { cleanInstagramInput, validateClientInput } = require("../lib/inputCleaner.ts");

test("double-pasted Instagram URLs are cleaned on both client and server", () => {
  const doubled =
    "https://www.instagram.com/reel/DeeBhu6uO3w/?knvt=MWNuNhttps://www.instagram.com/reel/DeeBhu6uO3w/?knvt=MWNuNTIyZHBieDJvaw==TIyZHBieDJvaw==";
  assert.equal(cleanInstagramInput(doubled), "https://www.instagram.com/reel/DeeBhu6uO3w/");
  assert.equal(normalizeInstagramMediaUrl(doubled), "https://www.instagram.com/reel/DeeBhu6uO3w/");

  const captioned = "Watch this! https://www.instagram.com/reel/Dg0VA9bAbJh/?bqrl=abc123 amazing";
  assert.equal(cleanInstagramInput(captioned), "https://www.instagram.com/reel/Dg0VA9bAbJh/?bqrl=abc123");
});

test("client validation blocks other platforms and spaced display names before calling API", () => {
  const fb = validateClientInput("https://www.facebook.com/share/v/1KzX84FUyk/?mibextid=wwXIfr");
  assert.deepEqual(fb, { ok: false, reason: "other_platform", platform: "Facebook" });

  const yt = validateClientInput("https://youtu.be/dQw4w9WgXcQ");
  assert.deepEqual(yt, { ok: false, reason: "other_platform", platform: "YouTube" });

  const spaced = validateClientInput("Leonela celi");
  assert.deepEqual(spaced, { ok: false, reason: "spaces_in_username" });

  const spacedAt = validateClientInput("Dana Egyptian @");
  assert.deepEqual(spacedAt, { ok: false, reason: "spaces_in_username" });

  const validUser = validateClientInput("@lt.moh2007");
  assert.deepEqual(validUser, { ok: true, cleaned: "@lt.moh2007" });

  const validReel = validateClientInput("https://www.instagram.com/reel/Dg0VA9bAbJh/");
  assert.deepEqual(validReel, { ok: true, cleaned: "https://www.instagram.com/reel/Dg0VA9bAbJh/" });
});

test("resolveInstagramShareUrl follows trusted Instagram redirects to canonical reel URL", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(options.redirect, "manual");
    if (String(url) === "https://www.instagram.com/share/BATrT8A4lc") {
      return new Response(null, {
        status: 302,
        headers: { location: "https://www.instagram.com/reel/DeTUk4sDSp-/?igsh=abc" },
      });
    }
    return new Response("", { status: 404 });
  });

  const resolved = await resolveInstagramShareUrl(
    "https://www.instagram.com/share/BATrT8A4lc",
    AbortSignal.timeout(5000)
  );
  assert.equal(resolved, "https://www.instagram.com/reel/DeTUk4sDSp-/");
});

test("resolveInstagramShareUrl recovers canonical path from Instagram login next parameter", async (t) => {
  t.mock.method(globalThis, "fetch", async () => {
    return new Response(null, {
      status: 302,
      headers: { location: "https://www.instagram.com/accounts/login/?next=%2Freel%2FDg0VA9bAbJh%2F" },
    });
  });

  const resolved = await resolveInstagramShareUrl(
    "https://www.instagram.com/share/Bq5a2p6kIj",
    AbortSignal.timeout(5000)
  );
  assert.equal(resolved, "https://www.instagram.com/reel/Dg0VA9bAbJh/");
});

test("resolveInstagramShareUrl refuses redirects to untrusted external hosts", async (t) => {
  const seen = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    seen.push(String(url));
    return new Response(null, {
      status: 302,
      headers: { location: "https://evil.example/reel/ABC123/" },
    });
  });

  const original = "https://www.instagram.com/share/BATrT8A4lc";
  const resolved = await resolveInstagramShareUrl(original, AbortSignal.timeout(5000));
  assert.equal(resolved, original);
  assert.deepEqual(seen, [original]);
});

test("resolved share link falls back to real embed shortcode when SnapSave fails", async (t) => {
  const embedHtml = `<script>window.__additionalDataLoaded('x',{"video_url":"https:\\/\\/scontent.cdninstagram.com\\/v\\/share_ok.mp4","display_url":"https:\\/\\/scontent.cdninstagram.com\\/v\\/share_thumb.jpg"});</script>`;
  const seen = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    const target = String(url);
    seen.push(target);
    if (target === "https://www.instagram.com/share/BATrT8A4lc") {
      return new Response(null, {
        status: 302,
        headers: { location: "https://www.instagram.com/reel/RealCode123/" },
      });
    }
    if (target.includes("snapsave.app")) {
      return new Response("unavailable", { status: 503 });
    }
    if (target === "https://www.instagram.com/p/RealCode123/embed/captioned/") {
      return new Response(embedHtml, { status: 200 });
    }
    return new Response("", { status: 404 });
  });

  const result = await extractInstagramMedia("https://www.instagram.com/share/BATrT8A4lc");
  assert.ok(result);
  assert.equal(result.formats[0].downloadUrl, "https://scontent.cdninstagram.com/v/share_ok.mp4");
  assert.equal(seen.includes("https://www.instagram.com/p/RealCode123/embed/captioned/"), true);
  assert.equal(seen.some((u) => u.includes("/p/BATrT8A4lc/embed/")), false);
});

test("fetchInstagramEmbedFallback enforces 2 MiB size limit and rejects external redirects", async (t) => {
  t.mock.method(globalThis, "fetch", async () => {
    return new Response(null, {
      status: 302,
      headers: { location: "https://evil.example/embed" },
    });
  });
  const redirectBlocked = await fetchInstagramEmbedFallback("RealCode123", AbortSignal.timeout(5000));
  assert.deepEqual(redirectBlocked, []);

  t.mock.method(globalThis, "fetch", async () => {
    return new Response("a".repeat(2 * 1024 * 1024 + 64), { status: 200 });
  });
  const oversized = await fetchInstagramEmbedFallback("RealCode123", AbortSignal.timeout(5000));
  assert.deepEqual(oversized, []);
});
