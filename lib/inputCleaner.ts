const OTHER_PLATFORM_PATTERNS: Array<{ pattern: RegExp; name: string }> = [
  { pattern: /^https?:\/\/(?:www\.|m\.|web\.)?(?:facebook\.com|fb\.watch|fb\.com)\b/i, name: "Facebook" },
  { pattern: /^https?:\/\/(?:www\.|m\.|vm\.|vt\.)?tiktok\.com\b/i, name: "TikTok" },
  { pattern: /^https?:\/\/(?:www\.|m\.)?(?:youtube\.com|youtu\.be)\b/i, name: "YouTube" },
  { pattern: /^https?:\/\/(?:www\.|mobile\.)?(?:twitter\.com|x\.com)\b/i, name: "X / Twitter" },
  { pattern: /^https?:\/\/(?:www\.)?snapchat\.com\b/i, name: "Snapchat" },
  { pattern: /^https?:\/\/(?:www\.)?threads\.net\b/i, name: "Threads" },
];

/**
 * Cleans common visitor paste mistakes:
 * - Double-pasted Instagram URLs (e.g. `.../reel/ABC/?knvt=123https://www.instagram.com/reel/ABC/...`)
 * - Share captions containing an Instagram URL alongside text
 */
export function cleanInstagramInput(raw: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";

  const igStart = trimmed.search(/https?:\/\/(?:www\.)?instagram\.com\//i);
  if (igStart !== -1) {
    const tail = trimmed.slice(igStart);
    // Stop at whitespace or at a second embedded http(s):// (double-pasted URL).
    const secondHttp = tail.slice(8).search(/https?:\/\//i);
    let candidate = secondHttp !== -1 ? tail.slice(0, secondHttp + 8) : tail;
    const whitespaceIdx = candidate.search(/\s/);
    if (whitespaceIdx !== -1) candidate = candidate.slice(0, whitespaceIdx);

    // If a second URL was pasted inside the query string, drop the corrupted query.
    if (secondHttp !== -1) {
      const qIdx = candidate.indexOf("?");
      if (qIdx !== -1) candidate = candidate.slice(0, qIdx);
    }
    return candidate.trim();
  }

  return trimmed;
}

export type ClientInputCheck =
  | { ok: true; cleaned: string }
  | { ok: false; reason: "other_platform"; platform: string }
  | { ok: false; reason: "audio_library_page" }
  | { ok: false; reason: "spaces_in_username" };

export function validateClientInput(raw: string): ClientInputCheck {
  const cleaned = cleanInstagramInput(raw);
  if (!cleaned) return { ok: true, cleaned: "" };

  for (const item of OTHER_PLATFORM_PATTERNS) {
    if (item.pattern.test(cleaned)) {
      return { ok: false, reason: "other_platform", platform: item.name };
    }
  }

  // Instagram Audio Library pages (/reels/audio/<id>) cannot be downloaded directly;
  // users need to paste a Reel link that uses that audio to extract MP3.
  if (/^https?:\/\/(?:www\.|m\.)?(?:instagram\.com|instagr\.am)\/(?:reels\/)?audio\/\d+/i.test(cleaned)) {
    return { ok: false, reason: "audio_library_page" };
  }

  // User typed a display name with spaces (e.g. "Leonela celi" or "Dana Egyptian @")
  if (!cleaned.includes("://") && !/instagram\.com/i.test(cleaned) && /\s/.test(cleaned)) {
    return { ok: false, reason: "spaces_in_username" };
  }

  return { ok: true, cleaned };
}
