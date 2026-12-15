export type AnalyticsEventName =
  | "extract_start"
  | "extract_success"
  | "extract_error"
  | "download_click"
  | "download_success"
  | "download_error";

export type AnalyticsParams = Record<string, string | number | boolean | undefined>;

const ALLOWED_KEY_PATTERN = /^[a-z][a-z0-9_]{0,39}$/;

export function sanitizeAnalyticsParams(params: AnalyticsParams = {}): Record<string, string | number | boolean> {
  const clean: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(params)) {
    if (!ALLOWED_KEY_PATTERN.test(key) || value === undefined) continue;
    if (typeof value === "string") {
      // Never send URLs or overly long free-form strings to analytics.
      if (/^https?:\/\//i.test(value.trim())) continue;
      clean[key] = value.trim().slice(0, 60);
    } else if (typeof value === "number" && Number.isFinite(value)) {
      clean[key] = value;
    } else if (typeof value === "boolean") {
      clean[key] = value;
    }
  }
  return clean;
}

/**
 * Emits a privacy-safe custom event to Google Tag (GA4 / GTM).
 * Never runs during SSR or on /admin routes, and never throws.
 */
export function trackEvent(eventName: AnalyticsEventName, params: AnalyticsParams = {}): void {
  if (typeof window === "undefined") return;
  try {
    if (window.location?.pathname?.startsWith("/admin")) return;
    const payload = sanitizeAnalyticsParams(params);
    const win = window as unknown as {
      gtag?: (...args: unknown[]) => void;
      dataLayer?: unknown[];
    };
    if (typeof win.gtag === "function") {
      win.gtag("event", eventName, payload);
      return;
    }
    win.dataLayer = win.dataLayer || [];
    win.dataLayer.push({ event: eventName, ...payload });
  } catch {
    // Analytics must never interrupt user actions.
  }
}
