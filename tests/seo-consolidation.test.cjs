require("./register.cjs");
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const { EN_KEPT_PSEO_SLUGS, EN_MERGED_SLUG_DESTINATIONS } = require("../lib/seoConsolidation.ts");
const { REELSER_PSEO_PAGES } = require("../lib/pseo-data.ts");
const { TRANSLATED_SLUG_MATRIX } = require("../lib/localeRoutes.ts");

const read = (p) => fs.readFileSync(path.join(__dirname, "..", p), "utf8");

test("phase 1 keeps exactly the four winning English pSEO pages", () => {
  assert.deepEqual([...EN_KEPT_PSEO_SLUGS].sort(), [
    "instagram-dp-download",
    "instagram-photo-download",
    "instagram-story-download-with-music",
    "storiesig-viewer",
  ]);
  for (const slug of EN_KEPT_PSEO_SLUGS) {
    assert.ok(REELSER_PSEO_PAGES[slug], `kept slug missing from data: ${slug}`);
    assert.ok(!(slug in EN_MERGED_SLUG_DESTINATIONS), `kept slug also merged: ${slug}`);
  }
});

test("every merged English slug redirects in next.config and leaves the sitemap", () => {
  const config = read("next.config.ts");
  const sitemap = read("app/sitemap.ts");
  assert.match(sitemap, /EN_KEPT_PSEO_SLUGS\.has\(slug\)/);
  assert.ok(!sitemap.includes('"/photo-downloader"'));
  assert.ok(!sitemap.includes('"/profile-downloader"'));
  for (const [slug, destination] of Object.entries(EN_MERGED_SLUG_DESTINATIONS)) {
    assert.ok(
      config.includes(`source: "/${slug}"`) || config.includes(`source: "/${slug}/"`),
      `missing redirect for /${slug}`,
    );
    assert.ok(config.includes(`destination: "${destination}"`), `missing destination ${destination}`);
  }
});

test("hreflang English alternates point at kept pages only", () => {
  const keptPaths = new Set([
    "reels",
    "story-saver",
    "audio-downloader",
    ...EN_KEPT_PSEO_SLUGS,
  ]);
  for (const row of TRANSLATED_SLUG_MATRIX) {
    assert.ok(keptPaths.has(row.en), `hreflang en alternate is not a kept page: ${row.en}`);
  }
});

test("kept English pages only link to kept related pages", () => {
  for (const slug of EN_KEPT_PSEO_SLUGS) {
    for (const related of REELSER_PSEO_PAGES[slug].relatedSlugs) {
      assert.ok(EN_KEPT_PSEO_SLUGS.has(related), `${slug} links to merged page ${related}`);
    }
  }
});
