"use client";

import React from "react";
import { Key, CheckCircle, AlertTriangle, Eye, EyeOff, ShieldCheck } from "lucide-react";

interface AdminSecurityTabProps {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  showPasswords: boolean;
  passwordStrength: { label: string; color: string; pct: number };
  pwMessage: string | null;
  pwError: string | null;
  activeSessionsCount: number;
  onCurrentPasswordChange: (v: string) => void;
  onNewPasswordChange: (v: string) => void;
  onConfirmPasswordChange: (v: string) => void;
  onToggleShowPasswords: () => void;
  onSubmitPassword: (e: React.FormEvent) => void;
  onRevokeOtherSessions: () => void;
}

export function AdminSecurityTab({
  currentPassword,
  newPassword,
  confirmPassword,
  showPasswords,
  passwordStrength,
  pwMessage,
  pwError,
  activeSessionsCount,
  onCurrentPasswordChange,
  onNewPasswordChange,
  onConfirmPasswordChange,
  onToggleShowPasswords,
  onSubmitPassword,
  onRevokeOtherSessions,
}: AdminSecurityTabProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-6">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Key className="w-5 h-5 text-purple-400" />
            <span>تغيير كلمة مرور المشرف (Admin)</span>
          </h3>
          <p className="text-slate-400 text-xs mt-1">
            تُشفر كلمة المرور بخوارزمية PBKDF2-SHA512 (210,000 دورة) وتُنهي جميع الجلسات السابقة تلقائياً
          </p>
        </div>

        {pwMessage && (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>{pwMessage}</span>
          </div>
        )}

        {pwError && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{pwError}</span>
          </div>
        )}

        <form onSubmit={onSubmitPassword} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">كلمة المرور الحالية</label>
            <input
              type={showPasswords ? "text" : "password"}
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => onCurrentPasswordChange(e.target.value)}
              placeholder="••••••••••••••••"
              className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:border-pink-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-300">
                كلمة المرور الجديدة (16 حرفاً على الأقل)
              </label>
              <button
                type="button"
                onClick={onToggleShowPasswords}
                className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
              >
                {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showPasswords ? "إخفاء" : "إظهار"}</span>
              </button>
            </div>
            <input
              type={showPasswords ? "text" : "password"}
              required
              minLength={16}
              value={newPassword}
              onChange={(e) => onNewPasswordChange(e.target.value)}
              placeholder="••••••••••••••••"
              className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:border-pink-500"
            />
            <div className="mt-2 space-y-1">
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div className={`h-full transition-all ${passwordStrength.color}`} style={{ width: `${passwordStrength.pct}%` }} />
              </div>
              <p className="text-[11px] text-slate-400">{passwordStrength.label}</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">تأكيد كلمة المرور الجديدة</label>
            <input
              type={showPasswords ? "text" : "password"}
              required
              minLength={16}
              value={confirmPassword}
              onChange={(e) => onConfirmPasswordChange(e.target.value)}
              placeholder="••••••••••••••••"
              className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:border-pink-500"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-pink-600/20 transition-all cursor-pointer"
          >
            تحديث كلمة المرور الآن
          </button>
        </form>
      </div>

      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-6 flex flex-col justify-between">
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <span>إدارة الجلسات النشطة وحماية اللوحة</span>
          </h3>
          <p className="text-slate-400 text-xs leading-relaxed">
            يتم تخزين جلسات المشرف بتوقيع HMAC-SHA256 مع صلاحية 24 ساعة لكل جلسة وحماية Same-Origin ضد هجمات CSRF.
          </p>

          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-400 block">الجلسات النشطة حالياً</span>
              <p className="text-2xl font-black text-emerald-400 mt-1">{activeSessionsCount} جلسة نشطة</p>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-xs font-bold">
              جلستك الحالية مؤمّنة
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onRevokeOtherSessions}
          className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-rose-400 border border-rose-500/30 font-bold text-sm rounded-xl transition-all cursor-pointer"
        >
          إنهاء جميع الجلسات الأخرى والاحتفاظ بجلستي الحالية فقط
        </button>
      </div>
    </div>
  );
}
