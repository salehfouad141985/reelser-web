"use client";

import React from "react";
import { Sparkles, RefreshCw, Play, Globe, ExternalLink } from "lucide-react";
import { LANGUAGE_HUBS_INFO, type DiagnosticResult, type IndexNowStatus } from "./types";

interface AdminSeoTabProps {
  diagUrl: string;
  diagType: "reels" | "story" | "photo" | "audio" | "profile";
  isRunningDiag: boolean;
  diagResult: DiagnosticResult | null;
  isSubmittingIndexNow: boolean;
  indexNowStatus: IndexNowStatus | null;
  onDiagUrlChange: (v: string) => void;
  onDiagTypeChange: (v: "reels" | "story" | "photo" | "audio" | "profile") => void;
  onRunDiagnostic: (e: React.FormEvent) => void;
  onIndexNowSubmit: () => void;
}

export function AdminSeoTab({
  diagUrl,
  diagType,
  isRunningDiag,
  diagResult,
  isSubmittingIndexNow,
  indexNowStatus,
  onDiagUrlChange,
  onDiagTypeChange,
  onRunDiagnostic,
  onIndexNowSubmit,
}: AdminSeoTabProps) {
  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-pink-400" />
            <span>فاحص الاستخراج الحي (Live Extractor Diagnostics)</span>
          </h3>
          <p className="text-slate-400 text-xs mt-0.5">
            اختبر سرعة واستجابة محرك استخراج إنستغرام مباشرة من داخل لوحة التحكم لأي رابط أو @username
          </p>
        </div>

        <form onSubmit={onRunDiagnostic} className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2">
            <input
              type="text"
              value={diagUrl}
              onChange={(e) => onDiagUrlChange(e.target.value)}
              placeholder="الصق رابط ريلز / ستوري أو اكتب @username..."
              dir="ltr"
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-pink-500"
            />
          </div>
          <div>
            <select
              value={diagType}
              onChange={(e) => onDiagTypeChange(e.target.value as typeof diagType)}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-pink-500"
            >
              <option value="reels">فحص ريلز وفيديو (Reels)</option>
              <option value="story">فحص ستوري (Story)</option>
              <option value="photo">فحص صور وألبوم (Photo)</option>
              <option value="audio">فحص صوت (Audio MP3)</option>
              <option value="profile">فحص بروفايل (@username)</option>
            </select>
          </div>
          <div>
            <button
              type="submit"
              disabled={isRunningDiag}
              className="w-full py-2.5 px-4 bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isRunningDiag ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>جاري الفحص...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  <span>تشغيل الفحص الحي</span>
                </>
              )}
            </button>
          </div>
        </form>

        {diagResult && (
          <div
            className={`p-4 rounded-xl border text-xs space-y-2 ${
              diagResult.ok
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                : "bg-rose-500/10 border-rose-500/30 text-rose-300"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-sm">
                {diagResult.ok ? "✓ نجح الاستخراج المباشر" : "✕ فشل الاستخراج"}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-950/60 font-mono text-[11px]">
                زمن الاستجابة: {diagResult.latencyMs} ms
              </span>
            </div>
            {diagResult.ok ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-slate-200">
                <div>
                  <span className="text-slate-400">العنوان: </span>
                  <span className="font-semibold">{diagResult.title || "—"}</span>
                </div>
                <div>
                  <span className="text-slate-400">الحساب: </span>
                  <span className="font-semibold">{diagResult.author || "—"}</span>
                </div>
                <div>
                  <span className="text-slate-400">الصيغ المستخرجة: </span>
                  <span className="font-bold text-emerald-400">
                    {diagResult.formatsCount} صيغة جاهزة للتحميل
                  </span>
                </div>
              </div>
            ) : (
              <p>{diagResult.error}</p>
            )}
          </div>
        )}
      </div>

      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Globe className="w-5 h-5 text-blue-400" />
              <span>خريطة البوابات اللغوية التسع (9-Way Hreflang Matrix — 172 صفحة)</span>
            </h3>
            <p className="text-slate-400 text-xs mt-0.5">
              جميع اللغات التسع في الموقع مفهرسة بالكامل ومرتبطة تبادلياً بوسوم hreflang وشريط روابط HTML مباشر
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-1.5"
            >
              <span>فتح Sitemap.xml</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={onIndexNowSubmit}
              disabled={isSubmittingIndexNow}
              className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSubmittingIndexNow ? "animate-spin" : ""}`} />
              <span>إرسال 172 رابطاً لـ IndexNow الآن</span>
            </button>
          </div>
        </div>

        {indexNowStatus && (
          <div
            className={`p-4 rounded-xl border text-xs space-y-2 ${
              indexNowStatus.ok
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                : "bg-rose-500/10 border-rose-500/30 text-rose-300"
            }`}
          >
            <p className="font-bold">{indexNowStatus.text}</p>
            {indexNowStatus.results && (
              <div className="flex flex-wrap gap-3 pt-1">
                {indexNowStatus.results.map((r) => (
                  <span key={r.endpoint} className="px-2.5 py-1 rounded-lg bg-slate-950/70 font-mono text-[11px]">
                    {new URL(r.endpoint).hostname}: {r.ok ? `✓ ${r.status}` : `✕ ${r.status || "Timeout"}`}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {LANGUAGE_HUBS_INFO.map((hub) => (
            <div
              key={hub.code}
              className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/90 hover:border-pink-500/40 transition-all flex items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{hub.flag}</span>
                  <span className="font-bold text-white text-sm">{hub.name}</span>
                </div>
                <p className="text-[11px] text-slate-400">السوق المستهدف: {hub.region}</p>
                <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-300 border border-blue-500/30">
                  {hub.pages} صفحة مفهرسة
                </span>
              </div>
              <a
                href={hub.path}
                target="_blank"
                rel="noreferrer"
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-pink-600 text-slate-300 hover:text-white transition-colors shrink-0"
                title={`فتح بوابة ${hub.name}`}
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
