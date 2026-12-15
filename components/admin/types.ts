export interface ActivityItem {
  id: string;
  type: "video" | "audio" | "image" | "extract";
  title: string;
  url?: string;
  timestamp: string;
  success: boolean;
  reason?: string;
}

export interface AdminData {
  success: boolean;
  user: { username: string; role: string };
  settings: {
    maintenance_mode: boolean;
    ga_measurement_id?: string;
    adsense_client_id?: string;
    ad_top_banner_enabled: boolean;
    ad_top_banner_code: string;
    ad_top_slot_id?: string;
    ad_results_banner_enabled: boolean;
    ad_results_banner_code: string;
    ad_results_slot_id?: string;
    ad_bottom_banner_enabled: boolean;
    ad_bottom_banner_code: string;
    ad_bottom_slot_id?: string;
    max_downloads_per_ip_hour: number;
  };
  stats: {
    totalExtractions: number;
    successfulExtractions: number;
    failedExtractions: number;
    totalDownloads: number;
    videoDownloads: number;
    audioDownloads: number;
    photoDownloads: number;
    lastUpdated: string;
    recentActivities: ActivityItem[];
  };
  system: {
    platform: string;
    nodeVersion: string;
    uptime: number;
    timestamp: string;
    indexedPages?: number;
    memoryRssMB?: number;
    memoryHeapMB?: number;
    activeSessionsCount?: number;
    activeRateLimitIps?: number;
    selfHostedConfigured?: boolean;
  };
}

export interface DiagnosticResult {
  ok: boolean;
  latencyMs: number;
  title?: string;
  author?: string;
  formatsCount?: number;
  hasProfileData?: boolean;
  error?: string;
}

export interface IndexNowStatus {
  ok: boolean;
  text: string;
  results?: { endpoint: string; status: number; ok: boolean }[];
}

export const LANGUAGE_HUBS_INFO = [
  { code: "en", name: "الإنجليزية (English)", flag: "🇺🇸", path: "/", pages: 52, region: "Global / US / UK" },
  { code: "ar", name: "العربية (Arabic)", flag: "🇸🇦", path: "/ar", pages: 16, region: "MENA & Gulf" },
  { code: "es", name: "الإسبانية (Español)", flag: "🇪🇸", path: "/es", pages: 16, region: "Spain & LATAM" },
  { code: "pt", name: "البرتغالية (Português)", flag: "🇧🇷", path: "/pt", pages: 16, region: "Brazil & Portugal" },
  { code: "fr", name: "الفرنسية (Français)", flag: "🇫🇷", path: "/fr", pages: 16, region: "France, Canada & Africa" },
  { code: "de", name: "الألمانية (Deutsch)", flag: "🇩🇪", path: "/de", pages: 16, region: "Germany, Austria & Switzerland" },
  { code: "tr", name: "التركية (Türkçe)", flag: "🇹🇷", path: "/tr", pages: 16, region: "Turkey & Europe" },
  { code: "id", name: "الإندونيسية (Indonesia)", flag: "🇮🇩", path: "/id", pages: 16, region: "Indonesia & SE Asia" },
  { code: "ru", name: "الروسية (Русский)", flag: "🇷🇺", path: "/ru", pages: 16, region: "CIS & Eastern Europe" },
];

export function formatUptime(seconds?: number): string {
  if (!seconds || !Number.isFinite(seconds)) return "—";
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d} يوم و ${h} ساعة`;
  if (h > 0) return `${h} ساعة و ${m} دقيقة`;
  return `${Math.max(1, m)} دقيقة`;
}

export function formatExactActivityTime(rawTimestamp: string) {
  const normalized = rawTimestamp.includes("T") ? rawTimestamp : rawTimestamp.replace(" ", "T") + "Z";
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) {
    return { dateStr: "—", time24: rawTimestamp, time12: "", relative: "" };
  }
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh24 = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  const sec = String(d.getSeconds()).padStart(2, "0");
  const hours12 = d.getHours() % 12 || 12;
  const ampm = d.getHours() >= 12 ? "PM" : "AM";
  const time12 = `${String(hours12).padStart(2, "0")}:${min}:${sec} ${ampm}`;

  const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
  let relative = "الآن";
  if (diffSec >= 86400) {
    const days = Math.floor(diffSec / 86400);
    relative = days === 1 ? "منذ يوم واحد" : days === 2 ? "منذ يومين" : `منذ ${days} أيام`;
  } else if (diffSec >= 3600) {
    const hours = Math.floor(diffSec / 3600);
    const mins = Math.floor((diffSec % 3600) / 60);
    relative = mins > 0 ? `منذ ${hours} س و ${mins} د` : `منذ ${hours} ساعة`;
  } else if (diffSec >= 60) {
    const mins = Math.floor(diffSec / 60);
    const secs = diffSec % 60;
    relative = secs > 0 && mins < 10 ? `منذ ${mins} د و ${secs} ث` : `منذ ${mins} دقيقة`;
  } else if (diffSec > 0) {
    relative = `منذ ${diffSec} ثانية`;
  }

  return {
    dateStr: `${yyyy}-${mm}-${dd}`,
    time24: `${hh24}:${min}:${sec}`,
    time12,
    relative,
  };
}

export function isSafeInstagramLogUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      ["instagram.com", "www.instagram.com"].includes(parsed.hostname.toLowerCase()) &&
      !parsed.username &&
      !parsed.password &&
      !parsed.port
    );
  } catch {
    return false;
  }
}

export function formatActivityTitle(act: ActivityItem): string {
  if (!act.title || /^Media (request|download|extraction)$/i.test(act.title)) {
    if (act.type === "video") return "محاولة تحميل فيديو MP4";
    if (act.type === "audio") return "محاولة تحميل صوت MP3";
    if (act.type === "image") return "محاولة تحميل صورة HD";
    return "محاولة فحص واستخراج رابط";
  }
  return act.title;
}
