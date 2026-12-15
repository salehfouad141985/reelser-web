export type ActivityExportType = "video" | "audio" | "image" | "extract";

export interface ActivityExportItem {
  id: string;
  type: ActivityExportType;
  title: string;
  url?: string;
  timestamp: string;
  success: boolean;
  reason?: string;
}

export interface ActivityExportSummary {
  totalExtractions: number;
  successfulExtractions: number;
  failedExtractions: number;
  totalDownloads: number;
  videoDownloads: number;
  audioDownloads: number;
  photoDownloads: number;
}

export type ActivityExportFormat = "csv" | "json";

const TYPE_LABELS: Record<ActivityExportType, string> = {
  video: "تحميل فيديو MP4",
  audio: "تحميل صوت MP3",
  image: "تحميل صورة HD",
  extract: "استخراج بيانات الرابط",
};

const REASON_LABELS: Record<string, string> = {
  timeout: "انتهت المهلة (Timeout)",
  cancelled: "ألغى المستخدم الطلب",
  private_or_restricted: "حساب خاص أو محتوى مقيّد",
  no_public_media: "لا توجد وسائط عامة متاحة",
  rate_limited: "تجاوز حد الطلبات / المزود مشغول",
  unsupported_media: "وسائط غير مدعومة",
  link_expired: "انتهت صلاحية الرابط المؤقت",
  invalid_input: "رابط أو اسم مستخدم غير صالح",
  provider_unavailable: "المزود غير متاح مؤقتاً",
  provider_error: "خطأ من المزود",
};

export function formatFailureReasonLabel(reason?: string): string {
  if (!reason) return "";
  return REASON_LABELS[reason] || reason;
}

export function formatActivityTypeLabel(type: ActivityExportType): string {
  return TYPE_LABELS[type] || type;
}

export function resolveExportTitle(item: ActivityExportItem): string {
  if (!item.title || /^Media (request|download|extraction)$/i.test(item.title)) {
    if (item.type === "video") return "محاولة تحميل فيديو MP4";
    if (item.type === "audio") return "محاولة تحميل صوت MP3";
    if (item.type === "image") return "محاولة تحميل صورة HD";
    return "محاولة فحص واستخراج رابط";
  }
  return item.title;
}

/**
 * Escapes a single CSV cell per RFC 4180 and neutralizes spreadsheet formula
 * injection (=, +, -, @, leading tab/CR) so exported logs are safe to open in
 * Excel or Google Sheets even when URLs come from untrusted user input.
 */
export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const cleaned = raw.replace(/\0/g, "").replace(/\r\n|\r|\n/g, " ");
  const safe =
    /^[=+\-@\t\r]/.test(cleaned) || /^\s+[=+\-@]/.test(cleaned)
      ? `'${cleaned}`
      : cleaned;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function splitTimestamp(rawTimestamp: string): { date: string; time24: string; iso: string } {
  const normalized = rawTimestamp.includes("T") ? rawTimestamp : rawTimestamp.replace(" ", "T") + "Z";
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) {
    return { date: "", time24: rawTimestamp, iso: rawTimestamp };
  }
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  const sec = String(d.getSeconds()).padStart(2, "0");
  return {
    date: `${yyyy}-${mm}-${dd}`,
    time24: `${hh}:${min}:${sec}`,
    iso: d.toISOString(),
  };
}

/**
 * Generates a UTF-8 CSV (with BOM for Excel Arabic support) of activity items.
 */
export function buildActivityCsv(items: ActivityExportItem[]): string {
  const headers = [
    "التاريخ",
    "الوقت (24h)",
    "النوع",
    "العنوان",
    "الحالة",
    "السبب",
    "الرابط",
    "المعرف",
    "الطابع الزمني (UTC)",
  ];
  const rows = items.map((item) => {
    const { date, time24, iso } = splitTimestamp(item.timestamp);
    return [
      date,
      time24,
      formatActivityTypeLabel(item.type),
      resolveExportTitle(item),
      item.success ? "ناجح" : "فشل",
      item.success ? "" : formatFailureReasonLabel(item.reason),
      item.url || "",
      item.id,
      iso,
    ]
      .map(escapeCsvCell)
      .join(",");
  });
  return "\uFEFF" + [headers.map(escapeCsvCell).join(","), ...rows].join("\r\n");
}

export function buildActivityJson(
  items: ActivityExportItem[],
  options: {
    filter?: string;
    search?: string;
    summary?: ActivityExportSummary;
    exportedAt?: Date;
  } = {}
): string {
  const exportedAt = (options.exportedAt ?? new Date()).toISOString();
  const payload = {
    source: "reelser.com",
    exportedAt,
    filter: options.filter || "all",
    search: (options.search || "").trim(),
    exportedCount: items.length,
    ...(options.summary ? { summary: options.summary } : {}),
    activities: items.map((item) => {
      const { date, time24, iso } = splitTimestamp(item.timestamp);
      return {
        id: item.id,
        type: item.type,
        typeLabel: formatActivityTypeLabel(item.type),
        title: resolveExportTitle(item),
        status: item.success ? "success" : "failed",
        success: item.success,
        reason: item.success ? null : item.reason || null,
        reasonLabel: item.success ? null : formatFailureReasonLabel(item.reason) || null,
        url: item.url || null,
        date,
        time24,
        timestampUtc: iso,
      };
    }),
  };
  return JSON.stringify(payload, null, 2);
}

export function buildActivityExportFilename(
  format: ActivityExportFormat,
  filter = "all",
  now: Date = new Date()
): string {
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const safeFilter = filter.replace(/[^a-z0-9_-]/gi, "").toLowerCase() || "all";
  const suffix = safeFilter === "all" ? "" : `-${safeFilter}`;
  return `reelser-activity-log${suffix}-${yyyy}-${mm}-${dd}.${format}`;
}
