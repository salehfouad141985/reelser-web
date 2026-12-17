import { fetchMedia, mediaKind, validateMediaUrl } from "./safeMedia";
import { SourceFetchError, sourceAttempt, type SourceStage } from "./sourceDiagnostics";
import { RequestError } from "./requestPolicy";

// Bounded source responses and real cancellation, including the response body.
async function fetchSource(url: string, options: RequestInit): Promise<Response> {
  let response: Response;
  try { response = await fetch(url, { ...options, redirect: "error" }); }
  catch (error) { throw new SourceFetchError("transport", "network_failure", undefined, error); }
  if (!response.ok) {
    await response.body?.cancel().catch(() => {});
    throw new SourceFetchError("http", "http_status", response.status);
  }
  if (!response.body) throw new SourceFetchError("body", "missing_body", response.status);
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      options.signal?.throwIfAborted();
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 2 * 1024 * 1024) {
        await reader.cancel().catch(() => {});
        throw new SourceFetchError("body", "response_too_large", response.status);
      }
      chunks.push(value);
    }
    return new Response(Buffer.concat(chunks), { status: response.status, headers: response.headers });
  } catch (error) {
    if (error instanceof SourceFetchError) throw error;
    throw new SourceFetchError("body", "body_read_failed", response.status, error);
  } finally { reader.releaseLock(); }
}

export interface MediaFormat {
  formatId: string;
  quality: string;
  ext: string;
  type: "video" | "audio" | "image";
  downloadUrl: string;
  note?: string;
}

export interface ProfileMediaItem {
  id: string;
  type: "video" | "image";
  thumbnail: string;
  downloadUrl: string;
  caption?: string;
  likes?: string;
  comments?: string;
  timestamp?: string;
  isVideo?: boolean;
}

export interface ProfileHighlightItem {
  id: string;
  title: string;
  cover: string;
}

export interface ProfileData {
  username: string;
  fullName: string;
  avatarUrl: string;
  hdAvatarUrl: string;
  avatarDownloadUrl?: string;
  postsCount: string;
  followersCount: string;
  followingCount: string;
  biography: string;
  isVerified?: boolean;
  posts: ProfileMediaItem[];
  stories: ProfileMediaItem[];
  highlights: ProfileHighlightItem[];
  reels: ProfileMediaItem[];
  mediaCoverage?: "partial";
  source?: "selfHosted";
  initialSection?: "posts" | "reels" | "stories";
  pagination?: Partial<Record<"posts" | "reels" | "stories", { loaded: boolean; cursor: string | null }>>;
}

export interface MediaResult {
  url: string;
  title: string;
  author: string;
  thumbnail: string;
  duration?: string;
  durationSeconds?: number;
  platform: "Instagram";
  formats: MediaFormat[];
  isProfile?: boolean;
  profileData?: ProfileData;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isValidExternalMediaUrl(raw?: string | null): boolean {
  if (!raw || typeof raw !== "string") return false;
  try {
    validateMediaUrl(raw.trim());
    return true;
  } catch {
    return false;
  }
}

export function isRestrictedInstagramEmbedHtml(html: string): boolean {
  if (!html) return false;
  const hasVideo = /"video_url"\s*:\s*"https?:\\/i.test(html) || /EmbeddedMediaVideo/i.test(html);
  if (hasVideo) return false;
  return (
    html.includes("WatchOnInstagram") ||
    html.includes("Watch on Instagram") ||
    html.includes("EmbedIsBroken")
  );
}

function isTrustedInstagramOrigin(url: URL): boolean {
  return (
    url.protocol === "https:" &&
    ["instagram.com", "www.instagram.com"].includes(url.hostname) &&
    !url.username &&
    !url.password &&
    !url.port
  );
}

export function extractInstagramShortcode(url: string): string | null {
  if (!url) return null;
  const match = normalizeInstagramMediaUrl(url).match(/(?:instagram\.com\/(?:p|reel|reels|tv|share)\/)([\w-]+)/i);
  return match ? match[1] : null;
}

function extractDirectEmbedShortcode(url: string): string | null {
  if (!url) return null;
  const match = normalizeInstagramMediaUrl(url).match(/(?:instagram\.com\/(?:p|reel|reels|tv)\/)([\w-]+)/i);
  return match ? match[1] : null;
}

// Instagram shares can include the account before the post/reel path, and visitors
// occasionally paste a second Instagram link into the query string without clearing
// the input box. Canonicalize only verified Instagram origins and complete paths.
export function normalizeInstagramMediaUrl(input: string): string {
  const trimmed = input.trim();
  try {
    const url = new URL(trimmed);
    if (!isTrustedInstagramOrigin(url)) return trimmed;
    if (/https?:\/\//i.test(url.search)) {
      url.search = "";
      url.hash = "";
    }
    const match = url.pathname.match(/^\/([a-zA-Z0-9._]{1,30})\/(p|reel|reels|tv)\/([\w-]+)\/?$/);
    if (match && !["stories", "share", "explore", "accounts", "direct", "p", "reel", "reels", "tv"].includes(match[1].toLowerCase())) {
      url.pathname = `/${match[2]}/${match[3]}/`;
    }
    return url.href;
  } catch { return trimmed; }
}

export function extractInstagramUsername(input: string): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (trimmed.includes("://")) {
    try { const parsed = new URL(trimmed); if (parsed.protocol !== "https:" || !["instagram.com", "www.instagram.com"].includes(parsed.hostname) || parsed.username || parsed.password || parsed.port) return null; } catch { return null; }
  }

  // If starts with @, e.g. @cristiano or @user.name
  if (trimmed.startsWith("@")) {
    const candidate = trimmed.slice(1).trim().toLowerCase();
    if (/^[a-zA-Z0-9._]{1,30}$/.test(candidate)) {
      return candidate;
    }
  }

  // If story URL like instagram.com/stories/username/
  const storyMatch = trimmed.match(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\/stories\/([a-zA-Z0-9._]{1,30})\/?(?:\?.*)?$/i);
  if (storyMatch) {
    return storyMatch[1].toLowerCase();
  }

  // If profile URL like instagram.com/username or https://www.instagram.com/username/
  const profileMatch = trimmed.match(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\/([a-zA-Z0-9._]{1,30})\/?(?:\?.*)?$/i);
  if (profileMatch) {
    const candidate = profileMatch[1].toLowerCase();
    const reserved = ["p", "reel", "reels", "tv", "stories", "share", "s", "explore", "accounts", "direct", "about", "developer"];
    if (!reserved.includes(candidate)) {
      return candidate;
    }
  }

  // Plain username: 2-30 characters, alphanumeric with dot or underscore, no spaces, slashes, or colons
  if (/^[a-zA-Z0-9._]{2,30}$/.test(trimmed) && !trimmed.includes("/") && !trimmed.includes(":") && !trimmed.includes(" ")) {
    return trimmed.toLowerCase();
  }

  return null;
}

export function isValidInstagramUrl(url: string): boolean {
  if (!url) return false;
  const trimmed = normalizeInstagramMediaUrl(url);
  if (trimmed.includes("://")) {
    try { const parsed = new URL(trimmed); if (parsed.protocol !== "https:" || !["instagram.com", "www.instagram.com"].includes(parsed.hostname) || parsed.username || parsed.password || parsed.port) return false; } catch { return false; }
  }
  if (/^https?:\/\/(?:www\.)?instagram\.com\/(?:p|reel|reels|tv|stories|share|s)\/([\w.-]+)/i.test(trimmed)) {
    return true;
  }
  if (extractInstagramUsername(trimmed) !== null) {
    return true;
  }
  return false;
}

function safeFromCodePoint(value: number, fallback: string): string {
  return Number.isInteger(value) && value >= 0 && value <= 0x10ffff ? String.fromCodePoint(value) : fallback;
}

function decodeHtmlEntities(str: string): string {
  if (!str) return "";
  return str
    .replace(/&#x([0-9a-fA-F]+);/g, (full, h) => safeFromCodePoint(parseInt(h, 16), full))
    .replace(/&#(\d+);/g, (full, d) => safeFromCodePoint(parseInt(d, 10), full))
    .replace(/&#064;/g, "@")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/[\u200e\u200f]/g, "")
    .trim();
}

export function createFallbackProfileResult(username: string): MediaResult {
  const clean = username.replace(/^@/, "").replace(/\/$/, "").trim();
  const defaultAvatar = "/icon.svg";

  return {
    url: `https://www.instagram.com/${clean}/`,
    title: `@${clean}`,
    author: `@${clean}`,
    thumbnail: defaultAvatar,
    platform: "Instagram",
    formats: [],
    isProfile: true,
    profileData: {
      username: clean,
      fullName: `@${clean}`,
      avatarUrl: defaultAvatar,
      hdAvatarUrl: "",
      postsCount: "0",
      followersCount: "Public",
      followingCount: "Instagram",
      biography: `Instagram Creator @${clean}`,
      isVerified: false,
      posts: [],
      stories: [],
      highlights: [],
      reels: [],
    },
  };
}

async function fetchPublicProfileMetadata(username: string, signal: AbortSignal): Promise<{
  username: string;
  fullName: string;
  avatarUrl: string;
  hdAvatarUrl: string;
  postsCount: string;
  followersCount: string;
  followingCount: string;
  biography: string;
  isVerified?: boolean;
} | null> {
  const clean = username.replace(/^@/, "").replace(/\/$/, "").trim();
  if (!clean) return null;

  const logFailure = sourceAttempt("profileViewer");
  try {
    const res = await fetchSource(`https://insta-stories-viewer.com/${encodeURIComponent(clean)}/`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
      signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]),
    });

    if (!res.ok) return null;

    const html = await res.text();
    const { load } = await import("cheerio");
    const $ = load(html);

    const rawAvatar = ($(".profile__avatar-pic").attr("src") || "").trim();
    const validAvatar =
      rawAvatar && !rawAvatar.includes("no-avatar") && isValidExternalMediaUrl(rawAvatar)
        ? rawAvatar
        : "";
    const postsCount = $(".profile__stats-posts").text().trim() || "";
    const followersCount = $(".profile__stats-followers").text().trim() || "";
    const followingCount = $(".profile__stats-follows").text().trim() || "";
    const bio = $(".profile__description").text().trim() || "";
    const nickname = $(".profile__nickname").text().replace(/\(Anonymous profile view\)/i, "").trim() || clean;
    const isVerified = $(".profile__nickname-is-verify").length > 0;

    let exactFollowers = "";
    let exactPosts = "";
    let exactFollowing = "";
    const chartMatch = html.match(/var\s+CHART_DATA\s*=\s*({[^;]+});/);
    if (chartMatch) {
      try {
        const chart = JSON.parse(chartMatch[1]);
        const keys = Object.keys(chart);
        if (keys.length > 0) {
          const latest = chart[keys[keys.length - 1]];
          if (latest.followers) exactFollowers = Number(latest.followers).toLocaleString();
          if (latest.posts) exactPosts = Number(latest.posts).toLocaleString();
          if (latest.followings) exactFollowing = Number(latest.followings).toLocaleString();
        }
      } catch {}
    }

    if (validAvatar || followersCount) {

      return {
        username: clean,
        fullName: nickname,
        avatarUrl: validAvatar,
        hdAvatarUrl: validAvatar,
        postsCount: exactPosts || postsCount || "0",
        followersCount: exactFollowers || followersCount || "Public",
        followingCount: exactFollowing || followingCount || "Instagram",
        biography: bio || `Instagram Creator @${clean}`,
        isVerified,
      };
    }
  } catch (error) {
    logFailure("metadata", "parse_failed", error, undefined, signal);
  }
  return null;
}

export async function extractInstagramProfile(username: string, signal: AbortSignal = AbortSignal.timeout(10000)): Promise<MediaResult | null> {
  const clean = username.replace(/^@/, "").replace(/\/$/, "").trim();
  if (!clean) return null;

  const logFailure = sourceAttempt("instagram");
  try {
    // 1. Fetch public profile metadata from residential viewer mirror
    const publicMetaPromise = fetchPublicProfileMetadata(clean, signal);

    // 2. Also attempt direct Instagram request (in case residential proxy / client IP is direct)
    const directPromise = (async () => {
      try {
        const chromeHeaders = {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.9",
          "Sec-Ch-Ua": '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
          "Sec-Ch-Ua-Mobile": "?0",
          "Sec-Ch-Ua-Platform": '"Windows"',
          "Sec-Fetch-Dest": "document",
          "Sec-Fetch-Mode": "navigate",
          "Sec-Fetch-Site": "none",
          "Sec-Fetch-User": "?1",
          "Upgrade-Insecure-Requests": "1",
        };

        const res = await fetchSource(`https://www.instagram.com/${clean}/`, {
          headers: chromeHeaders,
          cache: "no-store",
          signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
        });

        if (!res.ok) return null;
        const html = await res.text();
        const { load } = await import("cheerio");
        const $ = load(html);

        const ogImg =
          $('meta[property="og:image"]').attr("content") ||
          $('meta[name="og:image"]').attr("content") ||
          $('meta[name="twitter:image"]').attr("content") ||
          (html.match(/property="og:image"\s+content="([^"]+)"/) || [])[1] ||
          "";

        const ogTitle =
          $('meta[property="og:title"]').attr("content") ||
          $('meta[name="og:title"]').attr("content") ||
          $("title").text() ||
          "";

        const ogDesc =
          $('meta[property="og:description"]').attr("content") ||
          $('meta[name="description"]').attr("content") ||
          "";

        // Detect datacenter login block or placeholder
        const isLoginBlock =
          ogTitle.toLowerCase().includes("login") ||
          ogTitle.toLowerCase().includes("تسجيل الدخول") ||
          ogTitle.trim() === "Instagram" ||
          ogImg.includes("rsrc.php") ||
          ogImg.includes("static.cdninstagram.com");

        if (isLoginBlock || !ogImg) {
          return null;
        }

        const cleanImg = ogImg.replace(/&amp;/g, "&");
        const hdMatch = html.match(/"profile_pic_url_hd":"([^"]+)"/) || html.match(/"profile_pic_url":"([^"]+)"/);
        let hdImg = cleanImg;
        if (hdMatch) {
          try {
            hdImg = JSON.parse(`"${hdMatch[1]}"`);
          } catch {
            hdImg = hdMatch[1];
          }
        }

        const decodedTitle = decodeHtmlEntities(ogTitle);
        let displayName = clean;
        if (decodedTitle) {
          const matchName = decodedTitle.match(/^([^(]+)/);
          if (matchName && matchName[1].trim() && matchName[1].trim() !== "Instagram") {
            displayName = matchName[1].trim();
          }
        }

        const decodedDesc = decodeHtmlEntities(ogDesc);
        const followersCount = (decodedDesc.match(/([\d.,]+[KkMmBb]?)\s+Followers/i) || [])[1] || "Public";
        const followingCount = (decodedDesc.match(/([\d.,]+[KkMmBb]?)\s+Following/i) || [])[1] || "Instagram";
        const postsCount = (decodedDesc.match(/([\d.,]+[KkMmBb]?)\s+Posts/i) || [])[1] || "0";

        const bioText = decodedDesc
          ? decodedDesc
              .replace(/[\d.,]+[KkMmBb]?\s+Followers,\s+[\d.,]+[KkMmBb]?\s+Following,\s+[\d.,]+[KkMmBb]?\s+Posts\s*-\s*See\s+Instagram\s+photos\s+and\s+videos\s+from\s+/i, "")
              .replace(new RegExp(`^${escapeRegExp(displayName)}\\s*\\(@${escapeRegExp(clean)}\\)`, "i"), "")
              .trim()
          : "";

        return {
          username: clean,
          fullName: displayName,
          avatarUrl: hdImg || cleanImg,
          hdAvatarUrl: hdImg || cleanImg,
          postsCount,
          followersCount,
          followingCount,
          biography: bioText,
          isVerified: decodedTitle.includes("Verified") || html.includes('"is_verified":true'),
        };
      } catch {
        return null;
      }
    })();

    const [publicMeta, directMeta] = await Promise.all([publicMetaPromise, directPromise]);
    const chosen = directMeta || publicMeta;

    if (!chosen) {
      return null;
    }

    const fullName = directMeta?.fullName || publicMeta?.fullName || clean;
    let avatarUrl = directMeta?.avatarUrl || publicMeta?.avatarUrl || "";
    let hdAvatarUrl = directMeta?.hdAvatarUrl || publicMeta?.hdAvatarUrl || avatarUrl;
    // The public viewer sometimes publishes an avatar on a CDN that denies
    // downloads. Verify that fallback source before offering it to visitors.
    if (!directMeta && avatarUrl) {
      let isViewerCdn = false;
      try {
        const host = new URL(avatarUrl).hostname;
        isViewerCdn = host === "iqsaved.com" || host.endsWith(".iqsaved.com");
      } catch {}
      if (isViewerCdn) {
        try {
          const bytes = await fetchMedia(avatarUrl, AbortSignal.any([signal, AbortSignal.timeout(3500)]), 1024 * 1024);
          if (mediaKind(bytes).type !== "image") throw new Error("Invalid avatar image");
        } catch {
          signal.throwIfAborted();
          avatarUrl = "";
          hdAvatarUrl = "";
        }
      }
    }
    if (avatarUrl && !isValidExternalMediaUrl(avatarUrl)) avatarUrl = "";
    if (hdAvatarUrl && !isValidExternalMediaUrl(hdAvatarUrl)) hdAvatarUrl = "";
    avatarUrl ||= "/icon.svg";
    const postsCount = publicMeta?.postsCount || directMeta?.postsCount || "0";
    const followersCount = publicMeta?.followersCount || directMeta?.followersCount || "Public";
    const followingCount = publicMeta?.followingCount || directMeta?.followingCount || "Instagram";
    const biography = publicMeta?.biography || directMeta?.biography || `Instagram Creator @${clean}`;
    const isVerified = Boolean(directMeta?.isVerified || publicMeta?.isVerified);

    const formats: MediaFormat[] = hdAvatarUrl && isValidExternalMediaUrl(hdAvatarUrl) ? [
      {
        formatId: "ig-avatar-hd",
        quality: "Profile picture (available quality)",
        ext: "jpg",
        type: "image",
        downloadUrl: hdAvatarUrl,
        note: `Profile avatar of @${clean}`,
      },
    ] : [];

    if (avatarUrl !== "/icon.svg" && avatarUrl !== hdAvatarUrl && isValidExternalMediaUrl(avatarUrl)) {
      formats.push({
        formatId: "ig-avatar-sd",
        quality: "Standard Profile Picture (JPG)",
        ext: "jpg",
        type: "image",
        downloadUrl: avatarUrl,
        note: "Standard Quality",
      });
    }

    const profileData: ProfileData = {
      username: clean,
      fullName,
      avatarUrl,
      hdAvatarUrl,
      postsCount,
      followersCount,
      followingCount,
      biography,
      isVerified,
      posts: [],
      stories: [],
      highlights: [],
      reels: [],
    };

    return {
      url: `https://www.instagram.com/${clean}/`,
      title: `${fullName} (@${clean})`,
      author: `@${clean}`,
      thumbnail: avatarUrl,
      platform: "Instagram",
      formats,
      isProfile: true,
      profileData,
    };
  } catch (error) {
    logFailure("metadata", "parse_failed", error, undefined, signal);
    return null;
  }
}

function decodeSnapApp(args: string[]): string {
  const [h, , n, t, e] = args;
  const tNum = Number(t);
  const eNum = Number(e);
  if (!Number.isFinite(tNum) || !Number.isInteger(eNum) || eNum < 2 || eNum > 36 || n.length > 64 || !n[eNum]) throw new Error("Invalid source encoding");
  function decode(d: string, e: number, f: number) {
    const g = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ+/".split("");
    const hArr = g.slice(0, e);
    const iArr = g.slice(0, f);
    let j = d.split("").reverse().reduce((a, b, c) => {
      const idx = hArr.indexOf(b);
      if (idx !== -1) return a + idx * Math.pow(e, c);
      return a;
    }, 0);
    if (!Number.isFinite(j)) throw new Error("Invalid encoded value");
    let k = "";
    while (j > 0) {
      k = iArr[j % f] + k;
      j = Math.floor(j / f);
    }
    return k || "0";
  }
  let result = "";
  for (let i = 0, len = h.length; i < len;) {
    let s = "";
    while (i < len && h[i] !== n[eNum]) {
      s += h[i];
      i++;
      if (s.length > 32) throw new Error("Invalid encoded chunk");
    }
    i++;
    for (let j = 0; j < n.length; j++) s = s.split(n[j]).join(j.toString());
    result += String.fromCharCode(Number(decode(s, eNum, 10)) - tNum);
  }
  return result;
}

interface SnapsaveMediaItem {
  url: string;
  thumbnail: string;
  type: "video" | "image";
}

function canonicalSnapsaveUrl(input: string): string {
  try {
    const parsed = new URL(input);
    if (!["instagram.com", "www.instagram.com"].includes(parsed.hostname)) return input;
    const sMatch = parsed.pathname.match(/^\/s\/([A-Za-z0-9+/=_-]+)\/?$/);
    if (sMatch) {
      try {
        const decoded = Buffer.from(sMatch[1], "base64").toString("utf8");
        const hlMatch = decoded.match(/^highlight:(\d+)$/i);
        if (hlMatch) {
          return `https://www.instagram.com/stories/highlights/${hlMatch[1]}/`;
        }
      } catch {}
    }
    parsed.search = "";
    parsed.hash = "";
    return parsed.href;
  } catch {
    return input;
  }
}

/**
 * Resolves Instagram `/share/...` redirect links to their canonical `/reel/...` or `/p/...`
 * URL so both SnapSave and the embed fallback can extract the actual media.
 * Strictly validates every redirect hop to stay on verified `instagram.com` HTTPS origins.
 */
export async function resolveInstagramShareUrl(input: string, signal: AbortSignal): Promise<string> {
  let currentUrl: URL;
  try {
    currentUrl = new URL(input);
  } catch {
    return input;
  }
  if (!isTrustedInstagramOrigin(currentUrl) || !/^\/share\/[\w-]+/i.test(currentUrl.pathname)) {
    return input;
  }

  let current = currentUrl.href;
  for (let hop = 0; hop < 3; hop++) {
    if (signal.aborted) break;
    try {
      const response = await fetch(current, {
        method: "GET",
        redirect: "manual",
        headers: {
          "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        },
        signal: AbortSignal.any([signal, AbortSignal.timeout(4000)]),
      });
      await response.body?.cancel().catch(() => {});
      if (![301, 302, 303, 307, 308].includes(response.status)) break;
      const location = response.headers.get("location");
      if (!location) break;

      let nextUrl: URL;
      try {
        nextUrl = new URL(location, current);
      } catch {
        break;
      }
      if (!isTrustedInstagramOrigin(nextUrl)) break;

      // If Instagram redirects a share link via login wall with `?next=/reel/SHORTCODE/`,
      // recover the canonical media path without following the login redirect.
      if (nextUrl.pathname.startsWith("/accounts/login")) {
        const nextParam = nextUrl.searchParams.get("next") || "";
        const nextMatch = nextParam.match(/^\/(?:[a-zA-Z0-9._]{1,30}\/)?(p|reel|reels|tv)\/([\w-]+)\/?/i);
        if (nextMatch) {
          return `https://www.instagram.com/${nextMatch[1].toLowerCase()}/${nextMatch[2]}/`;
        }
        break;
      }

      const normalizedNext = normalizeInstagramMediaUrl(nextUrl.href);
      const parsedNext = new URL(normalizedNext);
      if (/^\/(?:p|reel|reels|tv)\/[\w-]+\/?$/i.test(parsedNext.pathname)) {
        parsedNext.search = "";
        parsedNext.hash = "";
        return parsedNext.href;
      }
      if (/^\/share\//i.test(parsedNext.pathname)) {
        current = parsedNext.href;
        continue;
      }
      break;
    } catch {
      break;
    }
  }
  return input;
}

async function fetchRawSnapsave(
  url: string,
  signal: AbortSignal,
  allowRetry = true,
  fallbackShortcode?: string | null
): Promise<SnapsaveMediaItem[]> {
  const canonical = canonicalSnapsaveUrl(url);
  const isHighlightShare = /^\/s\//i.test((() => { try { return new URL(url).pathname; } catch { return ""; } })());
  const firstTarget = isHighlightShare ? canonical : url;
  // Cap first attempt at 8.5s so retry + embed fallback fit comfortably inside the 25s budget.
  const first = await fetchRawSnapsaveOnce(firstTarget, signal, 8500);
  if (first.items.length > 0 || signal.aborted) {
    return first.items;
  }

  const retryUrl = canonical !== firstTarget ? canonical : url;
  const shouldRetrySnapsave = allowRetry && (retryUrl !== firstTarget || first.retryable);
  const shouldTryEmbed = Boolean(fallbackShortcode);

  if (!shouldRetrySnapsave && !shouldTryEmbed) {
    return [];
  }

  // Run SnapSave retry (with clean canonical URL) and Instagram embed fallback in parallel
  // so slow SnapSave responses do not burn the 25s deadline before the fallback can answer.
  const snapsaveRetryPromise = shouldRetrySnapsave
    ? (async () => {
        await new Promise((r) => setTimeout(r, 200));
        if (signal.aborted) return [];
        const second = await fetchRawSnapsaveOnce(retryUrl, signal, 7500);
        return second.items;
      })()
    : Promise.resolve<SnapsaveMediaItem[]>([]);

  const embedResult = { restricted: false };
  const embedPromise = shouldTryEmbed
    ? fetchInstagramEmbedFallback(fallbackShortcode!, signal, embedResult)
    : Promise.resolve<SnapsaveMediaItem[]>([]);

  const [retryItems, embedItems] = await Promise.all([snapsaveRetryPromise, embedPromise]);
  if (retryItems.length > 0) return retryItems;
  if (embedItems.length > 0) return embedItems;
  if (embedResult.restricted) {
    throw new RequestError(
      "This Instagram video is restricted by Instagram (login required / Watch on Instagram). / هذا الفيديو مقيّد من إنستغرام ويتطلب تسجيل الدخول",
      403
    );
  }
  return [];
}

async function fetchRawSnapsaveOnce(
  url: string,
  signal: AbortSignal,
  timeoutMs = 13000
): Promise<{ items: SnapsaveMediaItem[]; retryable: boolean }> {
  const logFailure = sourceAttempt("snapsave");
  let stage: SourceStage = "request";
  let httpStatus: number | undefined;
  let requestSignal = signal;
  try {
    const { load } = await import("cheerio");
    const formData = new URLSearchParams();
    formData.append("url", url);

    requestSignal = AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]);
    const response = await fetchSource("https://snapsave.app/action.php?lang=en", {
      method: "POST",
      headers: {
        "accept": "*/*",
        "content-type": "application/x-www-form-urlencoded",
        "origin": "https://snapsave.app",
        "referer": "https://snapsave.app/",
        "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
      body: formData,
      signal: requestSignal,
    });
    httpStatus = response.status;
    stage = "encoding";
    const raw = await response.text();
    const encodedParts = raw.split("decodeURIComponent(escape(r))}(")[1]?.split("))")[0]?.split(",")?.map((v: string) => v.replace(/"/g, "").trim());
    if (!encodedParts || encodedParts.length < 6) {
      logFailure(stage, "encoding_missing", undefined, httpStatus, requestSignal);
      return { items: [], retryable: false };
    }

    stage = "decode";
    const decoded = decodeSnapApp(encodedParts);
    stage = "html";
    const html = decoded.split('getElementById("download-section").innerHTML = "')[1]?.split('"; document.getElementById("inputData").remove(); ')[0]?.replace(/\\(\\)?/g, "");
    if (!html) {
      logFailure(stage, "html_missing", undefined, httpStatus, requestSignal);
      return { items: [], retryable: false };
    }

    stage = "media";
    const $ = load(html);
    const media: SnapsaveMediaItem[] = [];
    let skippedInvalidCount = 0;

    $(".download-items").each((i, el) => {
      const thumb = ($(el).find("img").attr("src") || "").trim();
      const isVideo = $(el).find(".icon-dlvideo").length > 0;
      const downloadUrl = ($(el).find(".download-items__btn a").attr("href") || "").trim();
      if (!downloadUrl) return;
      if (!isValidExternalMediaUrl(downloadUrl)) {
        skippedInvalidCount++;
        return;
      }
      if (media.length < 100) {
        const safeThumb = isValidExternalMediaUrl(thumb) ? thumb : downloadUrl;
        media.push({
          url: downloadUrl,
          thumbnail: safeThumb,
          type: isVideo ? "video" : "image",
        });
      }
    });

    if (!media.length) logFailure(stage, "no_media", undefined, httpStatus, requestSignal);
    return { items: media, retryable: !media.length && skippedInvalidCount > 0 };
  } catch (error) {
    logFailure(stage, "parse_failed", error, httpStatus, requestSignal);
    const isTimeout = requestSignal.aborted && !signal.aborted;
    return { items: [], retryable: isTimeout };
  }
}

function sanitizeExtractedMediaUrl(raw: string): string | null {
  const cleaned = raw
    .replace(/\\u0026/gi, "&")
    .replace(/\\\//g, "/")
    .replace(/&amp;/gi, "&")
    .trim();
  try {
    return validateMediaUrl(cleaned).href;
  } catch {
    return null;
  }
}

export async function fetchInstagramEmbedFallback(
  shortcode: string,
  signal: AbortSignal,
  state?: { restricted: boolean }
): Promise<SnapsaveMediaItem[]> {
  if (!shortcode || !/^[\w-]+$/.test(shortcode) || signal.aborted) return [];
  try {
    const requestSignal = AbortSignal.any([signal, AbortSignal.timeout(7500)]);
    let current = `https://www.instagram.com/p/${encodeURIComponent(shortcode)}/embed/captioned/`;
    let response: Response | null = null;
    for (let hop = 0; hop < 3; hop++) {
      requestSignal.throwIfAborted();
      const res = await fetch(current, {
        method: "GET",
        headers: {
          "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "accept-language": "en-US,en;q=0.9",
          "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        },
        redirect: "manual",
        signal: requestSignal,
      });
      if ([301, 302, 303, 307, 308].includes(res.status)) {
        const location = res.headers.get("location");
        if (!res.bodyUsed) await res.body?.cancel().catch(() => {});
        if (!location) return [];
        let nextUrl: URL;
        try { nextUrl = new URL(location, current); } catch { return []; }
        if (!isTrustedInstagramOrigin(nextUrl)) return [];
        current = nextUrl.href;
        continue;
      }
      response = res;
      break;
    }
    if (!response || !response.ok || response.bodyUsed || !response.body) return [];

    // Bounded body read (max 2 MiB) so an oversized HTML response cannot exhaust memory.
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    try {
      for (;;) {
        requestSignal.throwIfAborted();
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > 2 * 1024 * 1024) {
          await reader.cancel().catch(() => {});
          return [];
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
    const html = Buffer.concat(chunks).toString("utf8");
    if (!html) return [];
    if (isRestrictedInstagramEmbedHtml(html)) {
      if (state) state.restricted = true;
      return [];
    }

    const items: SnapsaveMediaItem[] = [];
    const seen = new Set<string>();

    const videoMatches = [...html.matchAll(/"video_url"\s*:\s*"([^"]+)"/g)];
    const displayMatches = [...html.matchAll(/"display_url"\s*:\s*"([^"]+)"/g)]
      .map((m) => sanitizeExtractedMediaUrl(m[1]))
      .filter((u): u is string => Boolean(u));

    for (let i = 0; i < videoMatches.length; i++) {
      const videoUrl = sanitizeExtractedMediaUrl(videoMatches[i][1]);
      if (videoUrl && !seen.has(videoUrl)) {
        seen.add(videoUrl);
        items.push({
          url: videoUrl,
          thumbnail: displayMatches[i] || displayMatches[0] || videoUrl,
          type: "video",
        });
      }
    }

    const domVideoMatch = html.match(/class="[^"]*EmbeddedMediaVideo[^"]*"[^>]*src="([^"]+)"/i)
      || html.match(/src="([^"]+)"[^>]*class="[^"]*EmbeddedMediaVideo[^"]*"/i);
    const domImgMatch = html.match(/class="[^"]*EmbeddedMediaImage[^"]*"[^>]*src="([^"]+)"/i)
      || html.match(/src="([^"]+)"[^>]*class="[^"]*EmbeddedMediaImage[^"]*"/i);

    const domThumb = domImgMatch ? sanitizeExtractedMediaUrl(domImgMatch[1]) : null;
    if (domVideoMatch) {
      const videoUrl = sanitizeExtractedMediaUrl(domVideoMatch[1]);
      if (videoUrl && !seen.has(videoUrl)) {
        seen.add(videoUrl);
        items.push({
          url: videoUrl,
          thumbnail: domThumb || displayMatches[0] || videoUrl,
          type: "video",
        });
      }
    }

    if (items.length === 0) {
      for (const imgUrl of displayMatches) {
        if (!seen.has(imgUrl)) {
          seen.add(imgUrl);
          items.push({
            url: imgUrl,
            thumbnail: imgUrl,
            type: "image",
          });
        }
      }
      if (items.length === 0 && domThumb && !seen.has(domThumb)) {
        seen.add(domThumb);
        items.push({
          url: domThumb,
          thumbnail: domThumb,
          type: "image",
        });
      }
    }

    return items.slice(0, 20);
  } catch {
    return [];
  }
}

export async function extractInstagramMedia(inputUrl: string, signal: AbortSignal = AbortSignal.timeout(25000)): Promise<MediaResult | null> {
  const cleanUrl = normalizeInstagramMediaUrl(inputUrl);
  if (!cleanUrl) return null;
  const logFailure = sourceAttempt("snapsave");

  // Check if the input is a pure username or a profile URL
  const username = extractInstagramUsername(cleanUrl);
  const isPostOrReel = /(?:instagram\.com\/(?:p|reel|reels|tv|share|s)\/)/i.test(cleanUrl);

  // If this is a profile or username lookup (not a single post/reel or direct story url)
  if (username && !isPostOrReel && !cleanUrl.includes("/stories/")) {
    const targetProfileUrl = `https://www.instagram.com/${username}/`;
    const targetStoryUrl = `https://www.instagram.com/stories/${username}/`;

    const [extractedProfile, postMedia, storyMedia] = await Promise.all([
      extractInstagramProfile(username, signal),
      fetchRawSnapsave(targetProfileUrl, signal, false),
      fetchRawSnapsave(targetStoryUrl, signal, false),
    ]);
    const profileResult = extractedProfile || createFallbackProfileResult(username);

    // Profile media and active stories are separate source lookups.
    try {
      const currentAvatar = profileResult.profileData?.avatarUrl || profileResult.thumbnail;
      const toItems = (items: SnapsaveMediaItem[], prefix: string): ProfileMediaItem[] =>
        items.map((m, i) => ({
          id: `${prefix}-${i}`,
          type: m.type === "video" || m.url.includes(".mp4") ? "video" : "image",
          thumbnail: m.thumbnail || m.url || currentAvatar,
          downloadUrl: m.url,
          caption: `@${username} ${prefix === "story" ? "Story" : "Media"} #${i + 1}`,
          isVideo: m.type === "video" || m.url.includes(".mp4"),
        }));
      const posts = toItems(postMedia, "post");
      const stories = toItems(storyMedia, "story");
      if (profileResult.profileData) {
        profileResult.profileData.posts = posts;
        profileResult.profileData.reels = posts.filter(item => item.isVideo);
        profileResult.profileData.stories = stories;
        profileResult.profileData.mediaCoverage = "partial";
        if (posts.length && (profileResult.profileData.postsCount === "0" || profileResult.profileData.postsCount === "Public")) {
          profileResult.profileData.postsCount = `${posts.length}`;
        }
      }
      for (const [kind, items] of [["post", postMedia], ["story", storyMedia]] as const) {
        items.forEach((item, idx) => {
          if (item.url) {
            const isVideo = item.type === "video" || item.url.includes(".mp4");
            profileResult!.formats.push({
              formatId: `ig-${kind}-${idx}`,
              quality: `${kind === "story" ? "Story" : isVideo ? "Video" : "Photo"} #${idx + 1} (${isVideo ? "MP4" : "HD JPG"})`,
              ext: isVideo ? "mp4" : "jpg",
              type: isVideo ? "video" : "image",
              downloadUrl: item.url,
              note: isVideo ? "Synchronized Audio & Video" : "Original Quality",
            });
          }
        });
      }
    } catch (error) {
      if (!signal.aborted) logFailure("media", "parse_failed", error);
    }

    signal.throwIfAborted();
    return profileResult.formats.length ? profileResult : null;
  }

  try {
    const initialTarget = cleanUrl.startsWith("@")
      ? `https://www.instagram.com/stories/${cleanUrl.slice(1)}/`
      : cleanUrl;
    const resolvedUrl = await resolveInstagramShareUrl(initialTarget, signal);
    const fallbackShortcode = extractDirectEmbedShortcode(resolvedUrl);
    const rawItems = await fetchRawSnapsave(resolvedUrl, signal, true, fallbackShortcode);
    signal.throwIfAborted();
    const mediaData = { media: rawItems, description: "", preview: "" };

    if (!mediaData || !Array.isArray(mediaData.media) || mediaData.media.length === 0) {
      if (username) {
        const [profileFallback, postFallback] = await Promise.all([
          extractInstagramProfile(username, signal),
          fetchRawSnapsave(`https://www.instagram.com/${username}/`, signal),
        ]);
        const profileResult = profileFallback || createFallbackProfileResult(username);
        if (postFallback.length > 0 && profileResult.profileData) {
          profileResult.profileData.posts = postFallback.map((m, i) => ({
            id: `post-${i}`,
            type: m.type === "video" || m.url.includes(".mp4") ? "video" : "image",
            thumbnail: m.thumbnail || m.url || profileResult.thumbnail,
            downloadUrl: m.url,
            caption: `@${username} Media #${i + 1}`,
            isVideo: m.type === "video" || m.url.includes(".mp4"),
          }));
          profileResult.profileData.reels = profileResult.profileData.posts.filter((item) => item.isVideo);
          postFallback.forEach((item, idx) => {
            if (item.url) {
              const isVideo = item.type === "video" || item.url.includes(".mp4");
              profileResult.formats.push({
                formatId: `ig-post-${idx}`,
                quality: `${isVideo ? "Video" : "Photo"} #${idx + 1} (${isVideo ? "MP4" : "HD JPG"})`,
                ext: isVideo ? "mp4" : "jpg",
                type: isVideo ? "video" : "image",
                downloadUrl: item.url,
                note: isVideo ? "Synchronized Audio & Video" : "Original Quality",
              });
            }
          });
        }
        return profileResult.formats.length ? profileResult : null;
      }
      return null;
    }

    const mediaList = mediaData.media;
    const shortcode = extractInstagramShortcode(resolvedUrl) || "reels";
    const title = (mediaData.description && mediaData.description.trim().length > 0)
      ? mediaData.description.trim().slice(0, 120)
      : `Instagram Reel #${shortcode}`;
    const author = "Instagram Creator";
    const thumbnail =
      mediaData.preview ||
      mediaList[0]?.thumbnail ||
      `https://www.instagram.com/p/${shortcode}/media/?size=l`;

    const formats: MediaFormat[] = [];

    mediaList.forEach((item, idx) => {
      if (item.url) {
        const isVideo = item.type === "video" || item.url.includes(".mp4");
        const ext = isVideo ? "mp4" : "jpg";
        const label = mediaList.length > 1
          ? `${isVideo ? "Video" : "Photo"} #${idx + 1}`
          : isVideo
          ? "Video (MP4)"
          : "High-Res Photo (JPG)";

        formats.push({
          formatId: `ig-${idx}`,
          quality: label,
          ext,
          type: isVideo ? "video" : "image",
          downloadUrl: item.url,
          note: isVideo ? "Synchronized Audio & Video" : "Original Quality",
        });

        // If it's a video, also offer an audio extraction option
        if (isVideo && idx === 0) {
          formats.push({
            formatId: `ig-audio-${idx}`,
            quality: "Original Audio (MP3 / M4A)",
            ext: "mp3",
            type: "audio",
            downloadUrl: item.url,
            note: "Clean Audio Stream",
          });
        }
      }
    });

    if (formats.length === 0) {
      if (username) {
        return await extractInstagramProfile(username, signal);
      }
      return null;
    }

    if (username) {
      const items: ProfileMediaItem[] = mediaList.map((m, i) => ({
        id: `story-${i}`,
        type: m.type === "video" || m.url.includes(".mp4") ? "video" : "image",
        thumbnail: m.thumbnail || m.url,
        downloadUrl: m.url,
        caption: `@${username} Story #${i + 1}`,
        isVideo: m.type === "video" || m.url.includes(".mp4"),
      }));

      return {
        url: cleanUrl,
        title: `@${username}`,
        author: `@${username}`,
        thumbnail: mediaData.preview || mediaList[0]?.thumbnail || mediaList[0]?.url,
        platform: "Instagram",
        formats,
        isProfile: true,
        profileData: {
          username,
          fullName: `@${username}`,
          avatarUrl: "/icon.svg",
          hdAvatarUrl: "",
          postsCount: "—",
          followersCount: "Public",
          followingCount: "Instagram",
          biography: `Instagram Creator @${username}`,
          isVerified: false,
          posts: [],
          stories: items,
          mediaCoverage: "partial",
          highlights: [],
          reels: [],
        },
      };
    }

    return {
      url: cleanUrl,
      title,
      author,
      thumbnail,
      platform: "Instagram",
      formats,
    };
  } catch (error) {
    if (error instanceof RequestError) throw error;
    // The source attempt has already recorded timeout/cancellation; do not
    // duplicate it at the outer extraction layer.
    if (!signal.aborted) logFailure("media", "parse_failed", error);
    signal.throwIfAborted();
    return null;
  }
}
