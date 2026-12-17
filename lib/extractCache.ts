import type { MediaResult } from "./instagramExtractor";

const MAX_CACHE_ENTRIES = 200;
const DEFAULT_TTL_MS = 180_000; // 3 minutes — well within signed CDN URL lifetime
const INSTAGRAM_HOSTS = new Set(["instagram.com", "www.instagram.com", "m.instagram.com", "instagr.am"]);
const TRACKING_QUERY_PARAMS = new Set([
  "igsh",
  "igshid",
  "hl",
  "fbclid",
  "img_index",
  "taken-by",
]);

interface CacheEntry {
  value: MediaResult;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry>();

function resolveTtlMs(): number {
  const raw = process.env.REELSER_EXTRACT_CACHE_TTL_MS;
  if (raw === undefined || raw === "") return DEFAULT_TTL_MS;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  return Math.min(600_000, Math.floor(parsed));
}

function cloneResult(result: MediaResult): MediaResult {
  return structuredClone(result);
}

/**
 * Builds a canonical cache key for an Instagram extraction input.
 * Strips all query parameters on canonical Instagram hosts (including random
 * 4-letter share tracking params like fqnt/avpt/lqvp/bqrl/hvrq) and normalizes
 * host/case/trailing slashes so repeated requests hit the short-lived cache.
 */
export function normalizeExtractCacheKey(
  input: string,
  tab = "reels",
  mode: "legacy" | "selfHosted" = "legacy"
): string {
  const safeTab = (tab || "reels").trim().toLowerCase().slice(0, 20);
  const raw = input.trim();
  let normalizedTarget = raw.toLowerCase();

  try {
    const parsed = new URL(raw);
    const rawHost = parsed.hostname.toLowerCase();
    const host = rawHost.replace(/^m\./, "www.");
    const pathname = parsed.pathname.replace(/\/+$/, "") || "/";
    if (INSTAGRAM_HOSTS.has(rawHost)) {
      const canonicalHost = rawHost === "instagr.am" ? "www.instagram.com" : host;
      normalizedTarget = `https://${canonicalHost}${pathname}`;
    } else {
      // Keep only non-tracking query parameters (sorted for stability).
      const keptParams: [string, string][] = [];
      for (const [k, v] of parsed.searchParams.entries()) {
        const lowerKey = k.toLowerCase();
        if (lowerKey.startsWith("utm_") || TRACKING_QUERY_PARAMS.has(lowerKey)) continue;
        keptParams.push([lowerKey, v]);
      }
      keptParams.sort(([a], [b]) => a.localeCompare(b));
      const qs = keptParams.length > 0 ? `?${new URLSearchParams(keptParams).toString()}` : "";
      normalizedTarget = `https://${host}${pathname}${qs}`;
    }
  } catch {
    // Plain @username or non-URL string
    normalizedTarget = raw.replace(/^@+/, "").toLowerCase();
  }

  return `${mode}:${safeTab}:${normalizedTarget}`;
}

export function getCachedExtraction(key: string, now = Date.now()): MediaResult | null {
  if (resolveTtlMs() <= 0) return null;
  const entry = cache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= now) {
    cache.delete(key);
    return null;
  }
  // Refresh insertion order for LRU eviction.
  cache.delete(key);
  cache.set(key, entry);
  return cloneResult(entry.value);
}

export function setCachedExtraction(
  key: string,
  value: MediaResult,
  ttlMs = resolveTtlMs(),
  now = Date.now()
): void {
  if (ttlMs <= 0) return;
  // Never cache empty extractions.
  if (!value || (!value.formats.length && value.profileData?.source !== "selfHosted")) return;

  // Evict expired entries first when approaching capacity.
  if (cache.size >= MAX_CACHE_ENTRIES) {
    for (const [k, entry] of cache.entries()) {
      if (entry.expiresAt <= now) cache.delete(k);
    }
    while (cache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = cache.keys().next().value;
      if (!oldestKey) break;
      cache.delete(oldestKey);
    }
  }

  cache.delete(key);
  cache.set(key, { value: cloneResult(value), expiresAt: now + ttlMs });
}

export function clearExtractionCache(): void {
  cache.clear();
}

export function getExtractionCacheSize(): number {
  return cache.size;
}
