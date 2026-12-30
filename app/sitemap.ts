import { MetadataRoute } from "next";
import { REELSER_PSEO_PAGES } from "@/lib/pseo-data";
import { REELSER_AR_PSEO_PAGES } from "@/lib/pseo-ar-data";
import { REELSER_ES_PSEO_PAGES } from "@/lib/pseo-es-data";
import { REELSER_PT_PSEO_PAGES } from "@/lib/pseo-pt-data";
import { REELSER_FR_PSEO_PAGES } from "@/lib/pseo-fr-data";
import { REELSER_TR_PSEO_PAGES } from "@/lib/pseo-tr-data";
import { REELSER_ID_PSEO_PAGES } from "@/lib/pseo-id-data";
import { REELSER_DE_PSEO_PAGES } from "@/lib/pseo-de-data";
import { REELSER_RU_PSEO_PAGES } from "@/lib/pseo-ru-data";
import { EN_KEPT_PSEO_SLUGS } from "@/lib/seoConsolidation";

// Real content dates. Bump CONTENT_LAST_UPDATED (or a page's own date) only when
// that page's content actually changes: a lastmod that changes on every request
// teaches Google to ignore it.
const CONTENT_LAST_UPDATED = new Date("2026-10-28");
const PAGE_LAST_UPDATED: Record<string, Date> = {
  // Phase 1 consolidation (2026-12-30) updated these English destinations.
  "": new Date("2026-12-30"),
  "/reels": new Date("2026-12-30"),
  "/story-saver": new Date("2026-12-30"),
  "/audio-downloader": new Date("2026-12-30"),
  "/storiesig-viewer": new Date("2026-12-30"),
  "/instagram-story-download-with-music": new Date("2026-12-30"),
  "/instagram-photo-download": new Date("2026-12-30"),
  "/instagram-dp-download": new Date("2026-12-30"),
  "/terms": new Date("2026-09-28"),
  "/dmca": new Date("2026-09-28"),
  "/privacy": new Date("2026-12-15"),
};

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://reelser.com";

  const coreRoutes = [
    { path: "", priority: 1.0, changeFrequency: "weekly" as const },
    { path: "/ar", priority: 0.95, changeFrequency: "daily" as const },
    { path: "/es", priority: 0.95, changeFrequency: "daily" as const },
    { path: "/pt", priority: 0.95, changeFrequency: "daily" as const },
    { path: "/fr", priority: 0.95, changeFrequency: "daily" as const },
    { path: "/tr", priority: 0.95, changeFrequency: "daily" as const },
    { path: "/id", priority: 0.95, changeFrequency: "daily" as const },
    { path: "/de", priority: 0.95, changeFrequency: "daily" as const },
    { path: "/ru", priority: 0.95, changeFrequency: "daily" as const },
    { path: "/reels", priority: 0.95, changeFrequency: "weekly" as const },
    { path: "/story-saver", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/audio-downloader", priority: 0.85, changeFrequency: "weekly" as const },
    { path: "/terms", priority: 0.3, changeFrequency: "monthly" as const },
    { path: "/privacy", priority: 0.3, changeFrequency: "monthly" as const },
    { path: "/dmca", priority: 0.3, changeFrequency: "monthly" as const },
  ];

  const coreEntries: MetadataRoute.Sitemap = coreRoutes.map((r) => ({
    url: `${baseUrl}${r.path}`,
    lastModified: PAGE_LAST_UPDATED[r.path] ?? CONTENT_LAST_UPDATED,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));

  // Phase 1: only kept English pSEO pages stay in the sitemap; merged
  // synonym pages 301 to their destination and must not be listed.
  const pseoEntries: MetadataRoute.Sitemap = Object.keys(REELSER_PSEO_PAGES)
    .filter((slug) => EN_KEPT_PSEO_SLUGS.has(slug))
    .map((slug) => ({
    url: `${baseUrl}/${slug}`,
    lastModified: PAGE_LAST_UPDATED[`/${slug}`] ?? CONTENT_LAST_UPDATED,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const arPseoEntries: MetadataRoute.Sitemap = Object.keys(REELSER_AR_PSEO_PAGES).map((slug) => ({
    url: `${baseUrl}/ar/${slug}`,
    lastModified: CONTENT_LAST_UPDATED,
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }));

  const esPseoEntries: MetadataRoute.Sitemap = Object.keys(REELSER_ES_PSEO_PAGES).map((slug) => ({
    url: `${baseUrl}/es/${slug}`,
    lastModified: CONTENT_LAST_UPDATED,
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }));

  const ptPseoEntries: MetadataRoute.Sitemap = Object.keys(REELSER_PT_PSEO_PAGES).map((slug) => ({
    url: `${baseUrl}/pt/${slug}`,
    lastModified: CONTENT_LAST_UPDATED,
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }));

  const frPseoEntries: MetadataRoute.Sitemap = Object.keys(REELSER_FR_PSEO_PAGES).map((slug) => ({
    url: `${baseUrl}/fr/${slug}`,
    lastModified: CONTENT_LAST_UPDATED,
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }));

  const trPseoEntries: MetadataRoute.Sitemap = Object.keys(REELSER_TR_PSEO_PAGES).map((slug) => ({
    url: `${baseUrl}/tr/${slug}`,
    lastModified: CONTENT_LAST_UPDATED,
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }));

  const idPseoEntries: MetadataRoute.Sitemap = Object.keys(REELSER_ID_PSEO_PAGES).map((slug) => ({
    url: `${baseUrl}/id/${slug}`,
    lastModified: CONTENT_LAST_UPDATED,
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }));

  const dePseoEntries: MetadataRoute.Sitemap = Object.keys(REELSER_DE_PSEO_PAGES).map((slug) => ({
    url: `${baseUrl}/de/${slug}`,
    lastModified: CONTENT_LAST_UPDATED,
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }));

  const ruPseoEntries: MetadataRoute.Sitemap = Object.keys(REELSER_RU_PSEO_PAGES).map((slug) => ({
    url: `${baseUrl}/ru/${slug}`,
    lastModified: CONTENT_LAST_UPDATED,
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }));

  return [
    ...coreEntries,
    ...pseoEntries,
    ...arPseoEntries,
    ...esPseoEntries,
    ...ptPseoEntries,
    ...frPseoEntries,
    ...trPseoEntries,
    ...idPseoEntries,
    ...dePseoEntries,
    ...ruPseoEntries,
  ];
}
