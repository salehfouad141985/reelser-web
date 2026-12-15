"use client";

import React from "react";
import {
  Download,
  Film,
  Music,
  Image as ImageIcon,
  Activity,
  CheckCircle,
  Globe,
  RefreshCw,
  Cpu,
  HardDrive,
  Clock,
  Search,
  Trash2,
  Filter,
  Link2,
  ExternalLink,
  Copy,
  Check,
} from "lucide-react";
import { formatFailureReasonLabel, type ActivityExportFormat } from "@/lib/activityExport";
import {
  formatActivityTitle,
  formatExactActivityTime,
  formatUptime,
  isSafeInstagramLogUrl,
  type ActivityItem,
  type AdminData,
  type IndexNowStatus,
} from "./types";

interface AdminStatsTabProps {
  data: AdminData | null;
  stats: AdminData["stats"];
  filteredActivities: ActivityItem[];
  activityFilter: "all" | "video" | "audio" | "image" | "extract" | "failed";
  activitySearch: string;
  isClearingLogs: boolean;
  copiedActivityId: string | null;
  isSubmittingIndexNow: boolean;
  indexNowStatus: IndexNowStatus | null;
  onActivityFilterChange: (f: "all" | "video" | "audio" | "image" | "extract" | "failed") => void;
  onActivitySearchChange: (s: string) => void;
  onExportLog: (format: ActivityExportFormat) => void;
  onClearLogs: () => void;
  onCopyUrl: (id: string, url: string) => void;
  onIndexNowSubmit: () => void;
}

export function AdminStatsTab({
  data,
  stats,
  filteredActivities,
  activityFilter,
  activitySearch,
  isClearingLogs,
  copiedActivityId,
  isSubmittingIndexNow,
  indexNowStatus,
  onActivityFilterChange,
  onActivitySearchChange,
  onExportLog,
  onClearLogs,
  onCopyUrl,
  onIndexNowSubmit,
}: AdminStatsTabProps) {
  const successRate =
    stats.totalExtractions > 0
      ? ((stats.successfulExtractions / stats.totalExtractions) * 100).toFixed(1)
      : "100.0";
  const totalDl = Math.max(1, stats.totalDownloads);
  const videoPct = Math.round((stats.videoDownloads / totalDl) * 100);
  const audioPct = Math.round((stats.audioDownloads / totalDl) * 100);
  const photoPct = Math.round((stats.photoDownloads / totalDl) * 100);

  return (
    <div className="space-y-6">
      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>إجمالي التحميلات الفعلية</span>
            <Download className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-3xl font-black text-emerald-400 mt-2">{stats.totalDownloads.toLocaleString()}</p>
          <div className="flex flex-wrap items-center gap-2.5 mt-2.5 text-[11px] text-slate-400">
            <span className="flex items-center gap-1 text-pink-400 font-semibold">
              <Film className="w-3 h-3" /> {stats.videoDownloads} فيديو
            </span>
            <span>•</span>
            <span className="flex items-center gap-1 text-purple-400 font-semibold">
              <Music className="w-3 h-3" /> {stats.audioDownloads} صوت
            </span>
            <span>•</span>
            <span className="flex items-center gap-1 text-sky-400 font-semibold">
              <ImageIcon className="w-3 h-3" /> {stats.photoDownloads} صور
            </span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>عمليات فحص واستخراج الروابط</span>
            <Activity className="w-4 h-4 text-pink-400" />
          </div>
          <p className="text-3xl font-black text-white mt-2">{stats.totalExtractions.toLocaleString()}</p>
          <span className="text-[11px] text-pink-400 font-medium block mt-2">ريلز، فيديو، ستوري، صور، بروفايل</span>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>نسبة نجاح الاستخراج</span>
            <CheckCircle className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-3xl font-black text-emerald-400 mt-2">{successRate}%</p>
          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-2">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all"
              style={{ width: `${Math.min(100, Math.max(0, Number(successRate)))}%` }}
            />
          </div>
          <span className="text-[11px] text-emerald-500 font-medium block mt-1.5">
            {stats.successfulExtractions} ناجحة / {stats.failedExtractions} فاشلة
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>الصفحات المفهرسة (9 لغات)</span>
            <Globe className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-3xl font-black text-blue-400 mt-2">{data?.system?.indexedPages ?? 172} صفحة</p>
          <span className="text-[11px] text-blue-300 font-medium block">Google + Bing + Yandex Sitemap</span>
          <div className="mt-3 pt-2.5 border-t border-slate-800/80 space-y-1.5">
            <button
              type="button"
              onClick={onIndexNowSubmit}
              disabled={isSubmittingIndexNow}
              className="w-full py-1.5 px-2.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-300 text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${isSubmittingIndexNow ? "animate-spin" : ""}`} />
              <span>{isSubmittingIndexNow ? "جاري الإرسال..." : "إرسال فوري لـ IndexNow"}</span>
            </button>
            {indexNowStatus && (
              <p className={`text-[10px] font-semibold leading-snug ${indexNowStatus.ok ? "text-emerald-400" : "text-rose-400"}`}>
                {indexNowStatus.text}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* System Health & Media Breakdown Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <Cpu className="w-4 h-4 text-pink-400" />
              <span>حالة الخادم والموارد الحية (Server Telemetry)</span>
            </h3>
            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-semibold">
              يعمل بكفاءة • {data?.system?.nodeVersion || "Node.js"}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80">
              <span className="text-[11px] text-slate-400 block">مدة التشغيل (Uptime)</span>
              <p className="text-sm font-bold text-white mt-1">{formatUptime(data?.system?.uptime)}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80">
              <span className="text-[11px] text-slate-400 block">الذاكرة (RAM RSS / Heap)</span>
              <p className="text-sm font-bold text-emerald-400 mt-1">
                {data?.system?.memoryRssMB ?? "—"} MB{" "}
                <span className="text-xs text-slate-500">({data?.system?.memoryHeapMB ?? "—"} MB)</span>
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80">
              <span className="text-[11px] text-slate-400 block">عناوين IP النشطة (آخر ساعة)</span>
              <p className="text-sm font-bold text-amber-400 mt-1">{data?.system?.activeRateLimitIps ?? 0} عنوان IP</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80">
              <span className="text-[11px] text-slate-400 block">محرك الاستخراج الخلفي</span>
              <p className="text-sm font-bold text-blue-400 mt-1">
                {data?.system?.selfHostedConfigured ? "Self-Hosted + Fallback" : "Multi-Layer Cloud"}
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3.5">
          <h3 className="font-bold text-white text-sm flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-purple-400" />
            <span>توزيع التحميلات حسب الصيغة</span>
          </h3>

          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between text-slate-300 mb-1">
                <span className="flex items-center gap-1.5 font-semibold">
                  <Film className="w-3.5 h-3.5 text-pink-400" /> فيديو وريلز (MP4)
                </span>
                <span className="font-bold text-pink-400">
                  {stats.videoDownloads} ({stats.totalDownloads > 0 ? videoPct : 0}%)
                </span>
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-pink-500 rounded-full transition-all" style={{ width: `${stats.totalDownloads > 0 ? videoPct : 0}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-slate-300 mb-1">
                <span className="flex items-center gap-1.5 font-semibold">
                  <Music className="w-3.5 h-3.5 text-purple-400" /> صوت وموسيقى (MP3)
                </span>
                <span className="font-bold text-purple-400">
                  {stats.audioDownloads} ({stats.totalDownloads > 0 ? audioPct : 0}%)
                </span>
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-purple-500 rounded-full transition-all" style={{ width: `${stats.totalDownloads > 0 ? audioPct : 0}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-slate-300 mb-1">
                <span className="flex items-center gap-1.5 font-semibold">
                  <ImageIcon className="w-3.5 h-3.5 text-sky-400" /> صور وألبومات (JPG/HD)
                </span>
                <span className="font-bold text-sky-400">
                  {stats.photoDownloads} ({stats.totalDownloads > 0 ? photoPct : 0}%)
                </span>
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-sky-500 rounded-full transition-all" style={{ width: `${stats.totalDownloads > 0 ? photoPct : 0}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Live Activity Feed with Filters, Search & Export */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-white text-base flex items-center gap-2">
              <Clock className="w-4 h-4 text-pink-500" />
              <span>سجل النشاط المباشر ({filteredActivities.length} عملية)</span>
            </h3>
            <p className="text-slate-400 text-xs mt-0.5">
              يتم حفظ آخر 200 عملية تلقائياً مع إمكانية التصفية والتصدير بصيغتي CSV وJSON
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <input
                type="text"
                value={activitySearch}
                onChange={(e) => onActivitySearchChange(e.target.value)}
                placeholder="بحث في السجل..."
                className="pl-3 pr-8 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-pink-500"
              />
              <Search className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-2" />
            </div>

            {stats.recentActivities && stats.recentActivities.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => onExportLog("csv")}
                  disabled={filteredActivities.length === 0}
                  title={`تحميل السجل المصفّى (${filteredActivities.length} عملية) بصيغة CSV متوافقة مع Excel`}
                  className="px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تحميل CSV</span>
                </button>

                <button
                  type="button"
                  onClick={() => onExportLog("json")}
                  disabled={filteredActivities.length === 0}
                  title={`تحميل السجل المصفّى (${filteredActivities.length} عملية) مع ملخص الإحصائيات بصيغة JSON`}
                  className="px-3 py-1.5 bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/30 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تحميل JSON</span>
                </button>

                <button
                  type="button"
                  onClick={onClearLogs}
                  disabled={isClearingLogs}
                  className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>مسح السجل</span>
                </button>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] text-slate-400 flex items-center gap-1 ml-1">
            <Filter className="w-3 h-3" /> تصفية:
          </span>
          {(
            [
              { id: "all", label: "الكل" },
              { id: "video", label: "فيديو MP4" },
              { id: "audio", label: "صوت MP3" },
              { id: "image", label: "صور HD" },
              { id: "extract", label: "عمليات الفحص" },
              { id: "failed", label: "الفاشلة فقط" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => onActivityFilterChange(f.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                activityFilter === f.id ? "bg-pink-600 text-white" : "bg-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {filteredActivities.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-xs">لا توجد عمليات مطابقة للفلتر المحدد حالياً.</div>
        ) : (
          <div className="divide-y divide-slate-800 overflow-hidden rounded-xl border border-slate-800/80 max-h-[420px] overflow-y-auto">
            {filteredActivities.map((act) => {
              const isAudio = act.type === "audio";
              const isVideo = act.type === "video";
              const isImage = act.type === "image";
              const timeInfo = formatExactActivityTime(act.timestamp);
              const displayTitle = formatActivityTitle(act);

              return (
                <div
                  key={act.id}
                  className="p-3.5 bg-slate-900/60 hover:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs transition-colors"
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                    <span
                      className={`p-2 rounded-lg shrink-0 ${
                        isAudio
                          ? "bg-purple-500/20 text-purple-400 border border-purple-500/30"
                          : isVideo
                          ? "bg-pink-500/20 text-pink-400 border border-pink-500/30"
                          : isImage
                          ? "bg-sky-500/20 text-sky-400 border border-sky-500/30"
                          : "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                      }`}
                    >
                      {isAudio ? (
                        <Music className="w-3.5 h-3.5" />
                      ) : isVideo ? (
                        <Film className="w-3.5 h-3.5" />
                      ) : isImage ? (
                        <ImageIcon className="w-3.5 h-3.5" />
                      ) : (
                        <Activity className="w-3.5 h-3.5" />
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-white truncate">{displayTitle}</p>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-slate-400">
                        <span>
                          {isAudio
                            ? "تحميل صوت MP3"
                            : isVideo
                            ? "تحميل فيديو MP4"
                            : isImage
                            ? "تحميل صورة HD"
                            : "استخراج بيانات الرابط"}
                        </span>
                        <span className="text-slate-600">•</span>
                        <span className="text-pink-400/90 font-semibold">{timeInfo.relative}</span>
                      </div>
                      {act.url && (
                        <div className="mt-1.5 flex items-center gap-1.5 min-w-0">
                          <div
                            dir="ltr"
                            className="inline-flex items-center gap-1.5 min-w-0 max-w-full px-2 py-1 rounded-lg bg-slate-950/80 border border-slate-800/90 text-[11px] font-mono"
                          >
                            <Link2 className="w-3 h-3 text-sky-400 shrink-0" />
                            {isSafeInstagramLogUrl(act.url) ? (
                              <a
                                href={act.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={act.url}
                                className="text-sky-300 hover:text-sky-200 hover:underline truncate max-w-[260px] sm:max-w-[440px] lg:max-w-[560px]"
                              >
                                {act.url}
                              </a>
                            ) : (
                              <span
                                title={act.url}
                                className="text-slate-300 truncate max-w-[260px] sm:max-w-[440px] lg:max-w-[560px]"
                              >
                                {act.url}
                              </span>
                            )}
                            {isSafeInstagramLogUrl(act.url) && (
                              <ExternalLink className="w-2.5 h-2.5 text-slate-500 shrink-0" />
                            )}
                          </div>
                          <button
                            type="button"
                            title="نسخ الرابط"
                            onClick={() => onCopyUrl(act.id, act.url!)}
                            className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/70 transition-colors shrink-0 cursor-pointer"
                          >
                            {copiedActivityId === act.id ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        act.success
                          ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                          : "bg-red-500/10 text-red-400 border border-red-500/20"
                      }`}
                    >
                      {act.success ? "ناجح ✓" : "فشل ✕"}
                    </span>
                    {!act.success && act.reason && (
                      <span
                        title={act.reason}
                        className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-amber-500/10 text-amber-300 border border-amber-500/25"
                      >
                        {formatFailureReasonLabel(act.reason)}
                      </span>
                    )}

                    <div
                      dir="ltr"
                      title={act.timestamp}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/90 border border-slate-800 text-[11px] font-mono text-slate-200"
                    >
                      <Clock className="w-3 h-3 text-pink-400 shrink-0" />
                      <span className="text-slate-400">{timeInfo.dateStr}</span>
                      <span className="text-slate-600">|</span>
                      <span className="font-bold text-white">{timeInfo.time24}</span>
                      {timeInfo.time12 && <span className="text-[10px] text-slate-400">({timeInfo.time12})</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
