"use client";

import React from "react";
import { DollarSign, CheckCircle, AlertTriangle, Eye, Save } from "lucide-react";

interface AdSlotConfig {
  id: "top" | "results" | "bottom";
  title: string;
  description: string;
  enabled: boolean;
  slotId: string;
  code: string;
  onToggle: (v: boolean) => void;
  onSlotIdChange: (v: string) => void;
  onCodeChange: (v: string) => void;
}

interface AdminAdsTabProps {
  adsenseClientId: string;
  onAdsenseClientIdChange: (v: string) => void;
  slots: AdSlotConfig[];
  previewAdSlot: "top" | "results" | "bottom" | null;
  onPreviewChange: (slot: "top" | "results" | "bottom" | null) => void;
  saveMessage: string | null;
  saveError: string | null;
  onDisableAll: () => void;
  onSave: () => void;
}

export function AdminAdsTab({
  adsenseClientId,
  onAdsenseClientIdChange,
  slots,
  previewAdSlot,
  onPreviewChange,
  saveMessage,
  saveError,
  onDisableAll,
  onSave,
}: AdminAdsTabProps) {
  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-yellow-400" />
              <span>إدارة Google AdSense والمساحات الإعلانية (Monetization)</span>
            </h3>
            <p className="text-slate-400 text-xs mt-1">
              يدعم تحميل Google AdSense رسمياً عبر معرّف الناشر ومعرّفات الوحدات (Ad Slot ID) بأمان كامل ومتوافق مع CSP
            </p>
          </div>

          <button
            type="button"
            onClick={onDisableAll}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 cursor-pointer"
          >
            إيقاف الكل مؤقتاً
          </button>
        </div>

        {saveMessage && (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>{saveMessage}</span>
          </div>
        )}

        {saveError && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{saveError}</span>
          </div>
        )}

        {/* Google AdSense Publisher ID */}
        <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/30 space-y-2">
          <label className="block text-sm font-bold text-white">
            معرّف ناشر Google AdSense (Publisher ID)
          </label>
          <p className="text-xs text-slate-400">
            يُحمّل سكربت AdSense تلقائياً عبر Next.js Script فور إدخال معرّف صالح (مثل <code className="text-emerald-300">ca-pub-1234567890123456</code>).
          </p>
          <input
            type="text"
            dir="ltr"
            value={adsenseClientId}
            onChange={(e) => onAdsenseClientIdChange(e.target.value)}
            placeholder="ca-pub-1234567890123456"
            className="w-full max-w-md px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>

        {slots.map((slot) => (
          <div key={slot.id} className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-white">{slot.title}</span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    slot.enabled ? "bg-emerald-500/20 text-emerald-300" : "bg-slate-700 text-slate-400"
                  }`}
                >
                  {slot.enabled ? "مفعّل" : "معطّل"}
                </span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={slot.enabled}
                  onChange={(e) => slot.onToggle(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-pink-600"></div>
              </label>
            </div>

            <p className="text-xs text-slate-400">{slot.description}</p>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                معرّف الوحدة الإعلانية في AdSense (Ad Slot ID — أرقام فقط، موصى به)
              </label>
              <input
                type="text"
                dir="ltr"
                value={slot.slotId}
                onChange={(e) => slot.onSlotIdChange(e.target.value)}
                placeholder="1234567890"
                className="w-full max-w-xs px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-pink-500"
              />
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>كود HTML ثابت اختياري (بديل معزول في iframe عند عدم تحديد Ad Slot ID)</span>
                <span className="font-mono">{slot.code.length} / 8000</span>
              </div>
              <textarea
                rows={2}
                value={slot.code}
                onChange={(e) => slot.onCodeChange(e.target.value)}
                dir="ltr"
                placeholder="<!-- اختياري: بانر HTML آمن بدون script -->"
                className="w-full p-3 bg-slate-900 border border-slate-700 rounded-xl text-xs font-mono text-slate-200 focus:outline-none focus:border-pink-500"
              />
            </div>

            {slot.code.trim() && (
              <div>
                <button
                  type="button"
                  onClick={() => onPreviewChange(previewAdSlot === slot.id ? null : slot.id)}
                  className="text-[11px] text-pink-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{previewAdSlot === slot.id ? "إخفاء المعاينة" : "معاينة البانر الثابت"}</span>
                </button>
                {previewAdSlot === slot.id && (
                  <iframe
                    title="معاينة الإعلان"
                    sandbox="allow-scripts allow-popups"
                    referrerPolicy="no-referrer"
                    srcDoc={slot.code}
                    className="mt-2 w-full h-28 rounded-xl bg-white border-0"
                  />
                )}
              </div>
            )}
          </div>
        ))}

        <button
          onClick={onSave}
          className="px-6 py-3 bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-pink-600/20 transition-all flex items-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>حفظ وتطبيق إعدادات الإعلانات</span>
        </button>
      </div>
    </div>
  );
}
