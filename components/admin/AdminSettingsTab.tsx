"use client";

import React from "react";
import { Sliders, CheckCircle, AlertTriangle, Save, RefreshCw } from "lucide-react";

interface AdminSettingsTabProps {
  maintenanceMode: boolean;
  maxPerHour: number;
  activeRateLimitIps: number;
  saveMessage: string | null;
  saveError: string | null;
  onMaintenanceChange: (v: boolean) => void;
  onMaxPerHourChange: (v: number) => void;
  onSave: () => void;
  onResetRateLimits: () => void;
}

export function AdminSettingsTab({
  maintenanceMode,
  maxPerHour,
  activeRateLimitIps,
  saveMessage,
  saveError,
  onMaintenanceChange,
  onMaxPerHourChange,
  onSave,
  onResetRateLimits,
}: AdminSettingsTabProps) {
  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-6">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Sliders className="w-5 h-5 text-pink-400" />
            <span>إعدادات النظام والحماية من الهجمات</span>
          </h3>
          <p className="text-slate-400 text-xs mt-1">
            التحكم في وضع الصيانة، سقف الطلبات لكل زائر، وتصفير الحصص المؤقتة
          </p>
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

        <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/60 flex items-center justify-between">
          <div>
            <span className="text-sm font-bold text-white">وضع الصيانة (Maintenance Mode)</span>
            <p className="text-slate-400 text-xs mt-0.5">
              عند التفعيل، يعرض الموقع رسالة صيانة مؤقتة للزوار ويوقف عمليات التحميل والاستخراج.
            </p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={maintenanceMode}
              onChange={(e) => onMaintenanceChange(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-pink-600"></div>
          </label>
        </div>

        <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-3">
          <div>
            <span className="text-sm font-bold text-white">الحد الأقصى للتحميل لكل عنوان IP في الساعة</span>
            <p className="text-slate-400 text-xs mt-0.5">
              حماية السيرفر من الروبوتات والاستخدام الجائر (المسموح بين 1 و 600 عملية/ساعة).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="number"
              min={1}
              max={600}
              value={maxPerHour}
              onChange={(e) => onMaxPerHourChange(Number(e.target.value))}
              className="w-28 p-2.5 bg-slate-900 border border-slate-700 rounded-xl text-white text-sm font-bold focus:outline-none focus:border-pink-500"
            />
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { val: 30, label: "30 (صارم)" },
                { val: 60, label: "60 (متوازن)" },
                { val: 120, label: "120 (مرن)" },
                { val: 300, label: "300 (مرتفع)" },
              ].map((preset) => (
                <button
                  key={preset.val}
                  type="button"
                  onClick={() => onMaxPerHourChange(preset.val)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    maxPerHour === preset.val
                      ? "bg-pink-600/20 border-pink-500 text-pink-300"
                      : "bg-slate-900 border-slate-700 text-slate-400 hover:text-white"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={onSave}
            className="px-6 py-3 bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-pink-600/20 transition-all flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>حفظ التعديلات</span>
          </button>

          <button
            type="button"
            onClick={onResetRateLimits}
            className="px-5 py-3 bg-slate-800 hover:bg-slate-700 text-amber-400 border border-amber-500/30 font-bold text-sm rounded-xl transition-all flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>تصفير قيود الطلبات والحصص المؤقتة ({activeRateLimitIps} IP)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
