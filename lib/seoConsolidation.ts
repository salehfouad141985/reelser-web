// SEO consolidation phase 1 (2026-12-30): English synonym pages merged into
// one kept page per intent. Redirects live in next.config.ts; this module is
// the shared source of truth for sitemap and internal-link filtering.

/** English pSEO slugs that stay indexable after phase 1. */
export const EN_KEPT_PSEO_SLUGS: ReadonlySet<string> = new Set([
  "storiesig-viewer",
  "instagram-story-download-with-music",
  "instagram-photo-download",
  "instagram-dp-download",
]);

/** Merged English slug -> kept destination path (301 in next.config.ts). */
export const EN_MERGED_SLUG_DESTINATIONS: Record<string, string> = {
  "instagram-reels-download": "/reels",
  "download-instagram-reels": "/reels",
  "reels-downloader": "/reels",
  "save-instagram-reels": "/reels",
  "instagram-reels-video-download": "/reels",
  "instagram-reels-without-watermark": "/reels",
  "instagram-reels-download-online": "/reels",
  "reels-download-hd": "/reels",
  "download-reels-by-link": "/reels",
  "instagram-video-download": "/reels",
  "download-instagram-video": "/reels",
  "instagram-video-downloader": "/reels",
  "save-instagram-video": "/reels",
  "instagram-video-download-hd": "/reels",
  "instagram-video-without-watermark": "/reels",
  "instagram-to-mp4": "/reels",
  "download-instagram-video-by-link": "/reels",
  "saveinsta-alternative": "/reels",
  "ssinstagram-alternative": "/reels",
  "snapinsta-alternative": "/reels",
  "snaptik-instagram": "/reels",
  "fastsave-instagram": "/reels",
  "indown-alternative": "/reels",
  "instagram-story-download": "/story-saver",
  "instagram-highlights-download": "/story-saver",
  "anonymous-instagram-story-viewer": "/storiesig-viewer",
  "photo-downloader": "/instagram-photo-download",
  "download-instagram-post": "/instagram-photo-download",
  "instagram-carousel-download": "/instagram-photo-download",
  "instagram-audio-download": "/audio-downloader",
  "instagram-reels-song-download": "/audio-downloader",
  "profile-downloader": "/instagram-dp-download",
  "instagram-profile-picture-viewer": "/instagram-dp-download",
  "video-downloader": "/reels",
  "ig-video-downloader": "/reels",
  "download-ig-stories": "/story-saver",
  "instagram-reels-downloader": "/reels",
};
