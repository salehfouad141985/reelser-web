require("./register.cjs");
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  buildActivityCsv,
  buildActivityExportFilename,
  buildActivityJson,
  escapeCsvCell,
} = require("../lib/activityExport.ts");

test("escapeCsvCell neutralizes spreadsheet formula injection and quotes special characters", () => {
  assert.equal(escapeCsvCell("=CMD|' /C calc'!A0"), "'=CMD|' /C calc'!A0");
  assert.equal(escapeCsvCell("+1+1"), "'+1+1");
  assert.equal(escapeCsvCell("-2+3"), "'-2+3");
  assert.equal(escapeCsvCell("@SUM(1,2)"), "\"'@SUM(1,2)\"");
  assert.equal(escapeCsvCell("   =HYPERLINK(\"http://evil\")"), "\"'   =HYPERLINK(\"\"http://evil\"\")\"");
  assert.equal(escapeCsvCell("hello, \"world\""), "\"hello, \"\"world\"\"\"");
  assert.equal(escapeCsvCell("line1\nline2\0"), "line1 line2");
  assert.equal(escapeCsvCell("https://www.instagram.com/reel/abc/"), "https://www.instagram.com/reel/abc/");
});

test("buildActivityCsv emits UTF-8 BOM, Arabic headers, and sanitized rows", () => {
  const csv = buildActivityCsv([
    {
      id: "act-1",
      type: "video",
      title: "تحميل فيديو MP4",
      url: "https://www.instagram.com/reel/ABC123/",
      timestamp: "2026-12-12T22:40:49.000Z",
      success: true,
    },
    {
      id: "act-2",
      type: "extract",
      title: "Media extraction",
      url: "=HYPERLINK(\"https://evil.test\")",
      timestamp: "2026-12-12T22:29:51.000Z",
      success: false,
      reason: "no_public_media",
    },
  ]);

  assert.equal(csv.startsWith("\uFEFF"), true);
  const lines = csv.slice(1).split("\r\n");
  assert.equal(lines.length, 3);
  assert.match(lines[0], /^التاريخ,الوقت \(24h\),النوع,العنوان,الحالة,السبب,الرابط,المعرف,الطابع الزمني \(UTC\)$/);
  assert.match(lines[1], /تحميل فيديو MP4,تحميل فيديو MP4,ناجح,,https:\/\/www\.instagram\.com\/reel\/ABC123\/,act-1,2026-12-12T22:40:49\.000Z$/);
  assert.match(lines[2], /استخراج بيانات الرابط,محاولة فحص واستخراج رابط,فشل,لا توجد وسائط عامة متاحة,"'=HYPERLINK\(""https:\/\/evil\.test""\)",act-2,2026-12-12T22:29:51\.000Z$/);
});

test("buildActivityJson produces structured export with metadata and summary", () => {
  const fixedDate = new Date("2026-12-13T00:00:00.000Z");
  const jsonText = buildActivityJson(
    [
      {
        id: "act-1",
        type: "image",
        title: "تحميل صورة HD",
        url: "https://www.instagram.com/p/Dg0dJA3giQH/",
        timestamp: "2026-12-12T20:24:53.000Z",
        success: true,
      },
    ],
    {
      filter: "image",
      search: "Dg0dJA3giQH",
      exportedAt: fixedDate,
      summary: {
        totalExtractions: 10,
        successfulExtractions: 8,
        failedExtractions: 2,
        totalDownloads: 5,
        videoDownloads: 2,
        audioDownloads: 1,
        photoDownloads: 2,
      },
    }
  );

  const parsed = JSON.parse(jsonText);
  assert.equal(parsed.source, "reelser.com");
  assert.equal(parsed.exportedAt, "2026-12-13T00:00:00.000Z");
  assert.equal(parsed.filter, "image");
  assert.equal(parsed.search, "Dg0dJA3giQH");
  assert.equal(parsed.exportedCount, 1);
  assert.equal(parsed.summary.photoDownloads, 2);
  assert.equal(parsed.activities.length, 1);
  assert.equal(parsed.activities[0].status, "success");
  assert.equal(parsed.activities[0].url, "https://www.instagram.com/p/Dg0dJA3giQH/");
});

test("buildActivityExportFilename builds safe date-stamped filenames", () => {
  const date = new Date(2026, 11, 13);
  assert.equal(buildActivityExportFilename("csv", "all", date), "reelser-activity-log-2026-12-13.csv");
  assert.equal(buildActivityExportFilename("json", "video", date), "reelser-activity-log-video-2026-12-13.json");
  assert.equal(buildActivityExportFilename("csv", "../evil", date), "reelser-activity-log-evil-2026-12-13.csv");
});
