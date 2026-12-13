"use client";

import React from "react";
import { ShieldAlert, AlertTriangle, User, Lock, RefreshCw } from "lucide-react";

interface AdminLoginViewProps {
  usernameInput: string;
  passwordInput: string;
  loginError: string;
  isLoggingIn: boolean;
  onUsernameChange: (v: string) => void;
  onPasswordChange: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function AdminLoginView({
  usernameInput,
  passwordInput,
  loginError,
  isLoggingIn,
  onUsernameChange,
  onPasswordChange,
  onSubmit,
}: AdminLoginViewProps) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4 py-12" dir="rtl">
      <div className="w-full max-w-md bg-slate-900/90 border border-slate-800 rounded-3xl p-8 shadow-2xl backdrop-blur-xl">
        <div className="text-center mb-8">
          <div className="inline-flex p-3 rounded-2xl bg-gradient-to-tr from-yellow-500 via-pink-600 to-purple-700 text-white shadow-lg mb-3">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-white">لوحة تحكم Reelser.com</h1>
          <p className="text-slate-400 text-sm mt-1">سجل الدخول لإدارة الموقع والإعلانات والإحصائيات الحية</p>
        </div>

        {loginError && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span>{loginError}</span>
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">اسم المستخدم</label>
            <div className="relative">
              <input
                type="text"
                required
                value={usernameInput}
                onChange={(e) => onUsernameChange(e.target.value)}
                placeholder="admin"
                className="w-full pl-4 pr-10 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-pink-500"
              />
              <User className="w-5 h-5 text-slate-500 absolute right-3 top-3.5" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">كلمة المرور</label>
            <div className="relative">
              <input
                type="password"
                required
                value={passwordInput}
                onChange={(e) => onPasswordChange(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-4 pr-10 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-pink-500"
              />
              <Lock className="w-5 h-5 text-slate-500 absolute right-3 top-3.5" />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoggingIn}
            className="w-full py-3.5 bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-bold rounded-xl shadow-lg shadow-pink-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isLoggingIn ? <RefreshCw className="w-5 h-5 animate-spin" /> : "تسجيل الدخول"}
          </button>
        </form>
      </div>
    </div>
  );
}
