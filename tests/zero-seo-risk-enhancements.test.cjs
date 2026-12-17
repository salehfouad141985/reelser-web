require("./register.cjs");
const { test, after, afterEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const directory = fs.mkdtempSync(path.join(os.tmpdir(), "reelser-enhancements-tests-"));
process.env.REELSER_DATA_DIR = directory;
process.env.ADMIN_JWT_SECRET = "enhancements-test-secret-32-chars-minimum-value";

after(() => {
  mock.restoreAll();
  fs.rmSync(directory, { recursive: true, force: true });
});

afterEach(() => {
  mock.restoreAll();
});

const {
  clearExtractionCache,
  getCachedExtraction,
  getExtractionCacheSize,
  normalizeExtractCacheKey,
  setCachedExtraction,
} = require("../lib/extractCache.ts");
const {
  classifyActivityFailure,
  getAdminStats,
  recordExtractionStat,
} = require("../lib/adminStore.ts");
const { sanitizeAnalyticsParams, trackEvent } = require("../lib/analytics.ts");
const { saveMedia } = require("../lib/downloadClient.ts");
const { RequestError } = require("../lib/requestPolicy.ts");
const {
  extractInstagramMedia,
  extractInstagramProfile,
  isRestrictedInstagramEmbedHtml,
} = require("../lib/instagramExtractor.ts");
const { validateClientInput } = require("../lib/inputCleaner.ts");

function encodeSnapHtml(html) {
  const decoded = `getElementById("download-section").innerHTML = "${html}"; document.getElementById("inputData").remove(); `;
  const encoded = [...decoded]
    .map((ch) => ch.charCodeAt(0).toString(2).replaceAll("0", "a").replaceAll("1", "b") + "c")
    .join("");
  return `decodeURIComponent(escape(r))}("${encoded}",0,"abc",0,2,0))`;
}

test("normalizeExtractCacheKey strips tracking parameters and normalizes slashes and case", () => {
  const k1 = normalizeExtractCacheKey(
    "https://www.instagram.com/reel/ABC123/?igsh=xyz&utm_source=ig_web&hl=ar",
    "reels",
    "legacy"
  );
  const k2 = normalizeExtractCacheKey(
    "https://m.instagram.com/reel/ABC123",
    "reels",
    "legacy"
  );
  assert.equal(k1, k2);
  assert.notEqual(
    normalizeExtractCacheKey("https://www.instagram.com/stories/user1/", "story", "legacy"),
    normalizeExtractCacheKey("https://www.instagram.com/user1/", "profile", "legacy")
  );
});

test("extractCache caches cloned results, expires after TTL, and skips empty results", () => {
  clearExtractionCache();
  const sample = {
    url: "https://www.instagram.com/reel/ABC123/",
    title: "Test Reel",
    author: "@tester",
    thumbnail: "https://cdninstagram.com/thumb.jpg",
    platform: "Instagram",
    formats: [
      {
        formatId: "v1",
        quality: "HD",
        ext: "mp4",
        type: "video",
        downloadUrl: "https://cdninstagram.com/video.mp4",
      },
    ],
  };

  const key = normalizeExtractCacheKey(sample.url, "reels", "legacy");
  setCachedExtraction(key, sample, 1000, 10_000);
  assert.equal(getExtractionCacheSize(), 1);

  const hit = getCachedExtraction(key, 10_500);
  assert.equal(hit.title, "Test Reel");
  // Mutating returned object must not mutate cached copy
  hit.formats[0].downloadUrl = "/api/download?ticket=mutated";
  assert.equal(getCachedExtraction(key, 10_600).formats[0].downloadUrl, "https://cdninstagram.com/video.mp4");

  // Expired entry returns null and gets evicted
  assert.equal(getCachedExtraction(key, 11_001), null);
  assert.equal(getExtractionCacheSize(), 0);

  // Empty result is never cached
  setCachedExtraction("empty-key", { ...sample, formats: [] }, 60_000, 10_000);
  assert.equal(getExtractionCacheSize(), 0);
});

test("classifyActivityFailure maps errors to concise safe labels and persists in admin stats", async () => {
  assert.equal(classifyActivityFailure(new RequestError("No public media", 422)), "no_public_media");
  assert.equal(classifyActivityFailure(new RequestError("Only public profiles", 403)), "private_or_restricted");
  assert.equal(classifyActivityFailure(new RequestError("Busy", 429)), "rate_limited");
  assert.equal(classifyActivityFailure(new DOMException("aborted", "TimeoutError")), "timeout");
  assert.equal(classifyActivityFailure(new DOMException("aborted", "AbortError")), "cancelled");

  await recordExtractionStat(
    false,
    "2026-12-15T16:00:00.000Z",
    "https://www.instagram.com/reel/FAIL1/",
    "no_public_media"
  );
  await recordExtractionStat(
    true,
    "2026-12-15T16:01:00.000Z",
    "https://www.instagram.com/reel/OK1/",
    "should_be_ignored_on_success"
  );

  const stats = await getAdminStats();
  assert.equal(stats.recentActivities[0].success, true);
  assert.equal(stats.recentActivities[0].reason, undefined);
  assert.equal(stats.recentActivities[1].success, false);
  assert.equal(stats.recentActivities[1].reason, "no_public_media");
});

test("analytics helper sanitizes params, skips /admin, and routes to gtag or dataLayer", () => {
  assert.deepEqual(
    sanitizeAnalyticsParams({
      media_tab: "reels",
      formats_count: 2,
      raw_url: "https://www.instagram.com/reel/secret/",
      BadKey: "ignored",
    }),
    { media_tab: "reels", formats_count: 2 }
  );

  const prevWindow = globalThis.window;
  try {
    const calls = [];
    globalThis.window = {
      location: { pathname: "/es/visor-perfiles-instagram" },
      gtag: (...args) => calls.push(args),
      dataLayer: [],
    };
    trackEvent("extract_success", { media_tab: "profile", locale: "es", formats_count: 12 });
    assert.equal(calls.length, 1);
    assert.equal(calls[0][0], "event");
    assert.equal(calls[0][1], "extract_success");
    assert.deepEqual(calls[0][2], { media_tab: "profile", locale: "es", formats_count: 12 });

    // Admin routes are excluded from tracking
    globalThis.window.location.pathname = "/admin";
    trackEvent("extract_start", { media_tab: "reels" });
    assert.equal(calls.length, 1);

    // Fallback to dataLayer when gtag is not yet defined
    globalThis.window = { location: { pathname: "/ar" }, dataLayer: [] };
    trackEvent("download_click", { format_type: "video", format_ext: "mp4", locale: "ar" });
    assert.equal(globalThis.window.dataLayer.length, 1);
    assert.equal(globalThis.window.dataLayer[0].event, "download_click");
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  }
});

test("saveMedia reports streaming progress percentages when Content-Length is present", async () => {
  const prevDoc = globalThis.document;
  const link = { click: mock.fn(), remove: mock.fn() };
  globalThis.document = { createElement: () => link, body: { appendChild: mock.fn() } };
  try {
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array([255, 216]));
        controller.enqueue(new Uint8Array([255, 224]));
        controller.close();
      },
    });
    mock.method(globalThis, "fetch", async () =>
      new Response(stream, {
        headers: {
          "Content-Type": "image/jpeg",
          "Content-Length": "4",
        },
      })
    );
    mock.method(URL, "createObjectURL", () => "blob:progress");
    mock.method(URL, "revokeObjectURL", () => {});
    mock.method(globalThis, "setTimeout", (cb) => {
      cb();
      return 1;
    });

    const reported = [];
    await saveMedia("/api/download?ticket=prog", "sample", (pct) => reported.push(pct));
    assert.equal(reported[0], 0);
    assert.equal(reported.includes(50), true);
    assert.equal(reported.at(-1), 100);
    assert.equal(link.download, "sample.jpg");
  } finally {
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
  }
});

test("PWA PNG icons exist with valid PNG headers and expected dimensions", () => {
  const specs = [
    ["icon-192.png", 192],
    ["icon-512.png", 512],
    ["icon-maskable-512.png", 512],
  ];
  for (const [name, expectedSize] of specs) {
    const buf = fs.readFileSync(path.join(process.cwd(), "public", "icons", name));
    assert.deepEqual([...buf.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
    assert.equal(buf.readUInt32BE(16), expectedSize);
    assert.equal(buf.readUInt32BE(20), expectedSize);
  }
});

test("normalizeExtractCacheKey strips Instagram random 4-letter share tracking params", () => {
  const k1 = normalizeExtractCacheKey(
    "https://www.instagram.com/reel/Ddjd-qIhPA8/?utm_source=ig_web_copy_link&hvrq=NTc4MTIwNjQ2YQ==",
    "reels",
    "legacy"
  );
  const k2 = normalizeExtractCacheKey(
    "https://www.instagram.com/reel/Ddjd-qIhPA8/?utm_source=ig_web_copy_link&bqrl=NTc4MTIwNjQ2YQ==&avpt=MzRlODBiNWFlZA==",
    "reels",
    "legacy"
  );
  assert.equal(k1, k2);
  assert.equal(k1, "legacy:reels:https://www.instagram.com/reel/Ddjd-qIhPA8");
});

test("validateClientInput catches Instagram audio library pages clearly", () => {
  const check = validateClientInput(
    "https://www.instagram.com/reels/audio/1167016541440566?gwpx=OWxoOXh0bnVtY3Ex"
  );
  assert.equal(check.ok, false);
  assert.equal(check.reason, "audio_library_page");
});

test("broken SnapSave href='&dl=1' triggers embed fallback and detects WatchOnInstagram restriction", async () => {
  const brokenSnapHtml =
    '<div class="download-items"><img src="https://d.rapidcdn.app/thumb?token=abc"><span class="icon-dlvideo"></span><div class="download-items__btn"><a href="&dl=1">Download</a></div></div>';

  // Case 1: Embed fallback recovers the real video when SnapSave returns broken '&dl=1'
  let snapsaveCalls = 0;
  mock.method(globalThis, "fetch", async (url) => {
    const target = String(url);
    if (target.includes("snapsave.app")) {
      snapsaveCalls++;
      return new Response(encodeSnapHtml(brokenSnapHtml));
    }
    if (target.includes("/embed/captioned/")) {
      return new Response('{"video_url":"https:\\/\\/scontent.cdninstagram.com\\/v\\/ok.mp4","display_url":"https:\\/\\/scontent.cdninstagram.com\\/v\\/thumb.jpg"}');
    }
    return new Response("", { status: 404 });
  });
  const recovered = await extractInstagramMedia("https://www.instagram.com/reel/TestOk123/");
  assert.equal(snapsaveCalls, 2);
  assert.ok(recovered);
  assert.equal(recovered.formats[0].downloadUrl, "https://scontent.cdninstagram.com/v/ok.mp4");

  mock.restoreAll();

  // Case 2: Embed confirms WatchOnInstagram restriction -> throws 403 RequestError instead of unsupported_media
  assert.equal(isRestrictedInstagramEmbedHtml('<div class="WatchOnInstagram">Watch on Instagram</div>'), true);
  assert.equal(
    isRestrictedInstagramEmbedHtml('{"video_url":"https:\\/\\/scontent.cdninstagram.com\\/a.mp4"} WatchOnInstagram'),
    false
  );
  mock.method(globalThis, "fetch", async (url) => {
    const target = String(url);
    if (target.includes("snapsave.app")) {
      return new Response(encodeSnapHtml(brokenSnapHtml));
    }
    if (target.includes("/embed/captioned/")) {
      return new Response('<div class="WatchOnInstagram">Watch on Instagram</div>');
    }
    return new Response("", { status: 404 });
  });
  await assert.rejects(
    extractInstagramMedia("https://www.instagram.com/reel/DdcKh36xMr6/"),
    (err) => err instanceof RequestError && err.status === 403
  );
});

test("extractInstagramProfile ignores relative /static/images/no-avatar.png placeholders", async () => {
  mock.method(globalThis, "fetch", async (url) => {
    const target = String(url);
    if (target.includes("insta-stories-viewer.com")) {
      return new Response(
        '<html><img class="profile__avatar-pic" src="/static/images/no-avatar.png" /><span class="profile__nickname">private_user</span></html>'
      );
    }
    return new Response("<title>Login • Instagram</title>", { status: 200 });
  });
  const profile = await extractInstagramProfile("m3t.z09");
  assert.equal(profile, null);
});
