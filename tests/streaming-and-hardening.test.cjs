require("./register.cjs");
const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const https = require("node:https");
const { EventEmitter } = require("node:events");
const { Readable } = require("node:stream");

const directory = fs.mkdtempSync(path.join(os.tmpdir(), "reelser-stream-tests-"));
process.env.REELSER_DATA_DIR = directory;
process.env.ADMIN_JWT_SECRET = "stream-test-secret-".repeat(3);
process.env.REELSER_ADMIN_PASS = "stream-test-password-long";
after(() => {
  fs.rmSync(directory, { recursive: true, force: true });
});

const media = require("../lib/safeMedia.ts");
const admin = require("../lib/adminStore.ts");
const { NextRequest } = require("next/server");

test("fetchMediaStream validates leading magic bytes and streams multi-chunk MP4 cleanly", async (t) => {
  const chunk1 = Buffer.from([0, 0, 0, 24, 102, 116, 121, 112, 105, 115, 111, 109]);
  const chunk2 = Buffer.from("video-payload-chunk-2");
  let finished = false;

  t.mock.method(https, "get", (_url, _options, callback) => {
    const req = new EventEmitter();
    req.destroy = () => {};
    queueMicrotask(() => {
      const res = Readable.from([chunk1, chunk2]);
      res.statusCode = 200;
      res.headers = { "content-length": String(chunk1.length + chunk2.length) };
      callback(res);
    });
    return req;
  });

  const handle = await media.fetchMediaStream(
    "https://scontent.cdninstagram.com/v/video.mp4",
    AbortSignal.timeout(2000),
    1024 * 1024,
    () => {
      finished = true;
    }
  );
  assert.equal(handle.kind.mime, "video/mp4");
  assert.equal(handle.kind.ext, "mp4");
  assert.equal(handle.contentLength, chunk1.length + chunk2.length);

  const collected = Buffer.from(await new Response(handle.stream).arrayBuffer());
  assert.deepEqual(collected, Buffer.concat([chunk1, chunk2]));
  assert.equal(finished, true);
});

test("fetchMediaStream rejects HTML responses with 415 before returning a stream", async (t) => {
  t.mock.method(https, "get", (_url, _options, callback) => {
    const req = new EventEmitter();
    req.destroy = () => {};
    queueMicrotask(() => {
      const res = Readable.from([Buffer.from("<html><body>blocked</body></html>")]);
      res.statusCode = 200;
      res.headers = {};
      callback(res);
    });
    return req;
  });

  await assert.rejects(
    () => media.fetchMediaStream("https://scontent.cdninstagram.com/v/fake.mp4", AbortSignal.timeout(2000)),
    (err) => err.status === 415
  );
});

test("indexnow admin route enforces same-origin CSRF check and authentication", async () => {
  const { POST } = require("../app/api/admin/indexnow/route.ts");
  const crossOrigin = new NextRequest("https://reelser.com/api/admin/indexnow", {
    method: "POST",
    headers: { origin: "https://evil.example" },
  });
  assert.equal((await POST(crossOrigin)).status, 403);

  const unauth = new NextRequest("https://reelser.com/api/admin/indexnow", {
    method: "POST",
    headers: { origin: "https://reelser.com" },
  });
  assert.equal((await POST(unauth)).status, 401);
});

test("rejected invalid download ticket does not pollute admin statistics", async () => {
  const before = (await admin.getAdminStats()).recentActivities.length;
  const { GET } = require("../app/api/download/route.ts");
  const response = await GET(new NextRequest("https://reelser.com/api/download?ticket=not-valid"));
  assert.equal(response.status, 403);
  const afterCount = (await admin.getAdminStats()).recentActivities.length;
  assert.equal(afterCount, before);
});

test("AdSense publisher and slot IDs are strictly validated and exposed to public site-settings", async () => {
  const token = await admin.createAdminToken();
  const { POST } = require("../app/api/admin/settings/route.ts");
  const { GET } = require("../app/api/site-settings/route.ts");

  const badClient = await POST(
    new NextRequest("https://reelser.com/api/admin/settings", {
      method: "POST",
      headers: {
        origin: "https://reelser.com",
        cookie: `reelser_admin_session=${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ adsense_client_id: "invalid-id" }),
    })
  );
  assert.equal(badClient.status, 400);

  const badSlot = await POST(
    new NextRequest("https://reelser.com/api/admin/settings", {
      method: "POST",
      headers: {
        origin: "https://reelser.com",
        cookie: `reelser_admin_session=${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ ad_top_slot_id: "abc" }),
    })
  );
  assert.equal(badSlot.status, 400);

  const validSave = await POST(
    new NextRequest("https://reelser.com/api/admin/settings", {
      method: "POST",
      headers: {
        origin: "https://reelser.com",
        cookie: `reelser_admin_session=${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        adsense_client_id: "ca-pub-1234567890123456",
        ad_top_banner_enabled: true,
        ad_top_slot_id: "1234567890",
      }),
    })
  );
  assert.equal(validSave.status, 200);

  const publicSettings = await (await GET()).json();
  assert.equal(publicSettings.adsenseClient, "ca-pub-1234567890123456");
  assert.equal(publicSettings.slots.top, "1234567890");
});

test("Google Analytics 4 measurement ID is strictly validated and exposed to public site-settings", async () => {
  const token = await admin.createAdminToken();
  const { POST } = require("../app/api/admin/settings/route.ts");
  const { GET } = require("../app/api/site-settings/route.ts");

  for (const invalid of ["UA-123456-1", "G-BAD!", "G-123", "<script>alert(1)</script>"]) {
    const res = await POST(
      new NextRequest("https://reelser.com/api/admin/settings", {
        method: "POST",
        headers: {
          origin: "https://reelser.com",
          cookie: `reelser_admin_session=${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({ ga_measurement_id: invalid }),
      })
    );
    assert.equal(res.status, 400);
  }

  const validGtm = await POST(
    new NextRequest("https://reelser.com/api/admin/settings", {
      method: "POST",
      headers: {
        origin: "https://reelser.com",
        cookie: `reelser_admin_session=${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ ga_measurement_id: "gtm-pwgts24d" }),
    })
  );
  assert.equal(validGtm.status, 200);
  assert.equal((await (await GET()).json()).gaMeasurementId, "GTM-PWGTS24D");

  const valid = await POST(
    new NextRequest("https://reelser.com/api/admin/settings", {
      method: "POST",
      headers: {
        origin: "https://reelser.com",
        cookie: `reelser_admin_session=${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ ga_measurement_id: "g-ab12cd34ef" }),
    })
  );
  assert.equal(valid.status, 200);

  const publicSettings = await (await GET()).json();
  assert.equal(publicSettings.gaMeasurementId, "G-AB12CD34EF");
});
