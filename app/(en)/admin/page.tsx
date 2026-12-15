"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Activity,
  Settings,
  DollarSign,
  Key,
  ExternalLink,
  LogOut,
  RefreshCw,
  Radio,
  Globe,
} from "lucide-react";
import {
  buildActivityCsv,
  buildActivityExportFilename,
  buildActivityJson,
  type ActivityExportFormat,
} from "@/lib/activityExport";
import {
  formatActivityTitle,
  formatExactActivityTime,
  type AdminData,
  type DiagnosticResult,
  type IndexNowStatus,
} from "@/components/admin/types";
import { AdminLoginView } from "@/components/admin/AdminLoginView";
import { AdminStatsTab } from "@/components/admin/AdminStatsTab";
import { AdminSeoTab } from "@/components/admin/AdminSeoTab";
import { AdminAdsTab } from "@/components/admin/AdminAdsTab";
import { AdminSettingsTab } from "@/components/admin/AdminSettingsTab";
import { AdminSecurityTab } from "@/components/admin/AdminSecurityTab";

export default function ReelserAdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [usernameInput, setUsernameInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<"stats" | "seo" | "ads" | "settings" | "security">("stats");
  const [data, setData] = useState<AdminData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Activity filter & search
  const [activityFilter, setActivityFilter] = useState<"all" | "video" | "audio" | "image" | "extract" | "failed">("all");
  const [activitySearch, setActivitySearch] = useState("");
  const [isClearingLogs, setIsClearingLogs] = useState(false);
  const [copiedActivityId, setCopiedActivityId] = useState<string | null>(null);

  // Settings, Analytics & AdSense form
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [gaMeasurementId, setGaMeasurementId] = useState("");
  const [maxPerHour, setMaxPerHour] = useState(60);
  const [adsenseClientId, setAdsenseClientId] = useState("");
  const [adTopEnabled, setAdTopEnabled] = useState(false);
  const [adTopSlotId, setAdTopSlotId] = useState("");
  const [adTopCode, setAdTopCode] = useState("");
  const [adResultsEnabled, setAdResultsEnabled] = useState(false);
  const [adResultsSlotId, setAdResultsSlotId] = useState("");
  const [adResultsCode, setAdResultsCode] = useState("");
  const [adBottomEnabled, setAdBottomEnabled] = useState(false);
  const [adBottomSlotId, setAdBottomSlotId] = useState("");
  const [adBottomCode, setAdBottomCode] = useState("");
  const [previewAdSlot, setPreviewAdSlot] = useState<"top" | "results" | "bottom" | null>(null);

  // Password & sessions
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [pwMessage, setPwMessage] = useState<string | null>(null);
  const [pwError, setPwError] = useState<string | null>(null);

  // IndexNow & Live Extractor Diagnostic
  const [isSubmittingIndexNow, setIsSubmittingIndexNow] = useState(false);
  const [indexNowStatus, setIndexNowStatus] = useState<IndexNowStatus | null>(null);
  const [diagUrl, setDiagUrl] = useState("https://www.instagram.com/instagram/");
  const [diagType, setDiagType] = useState<"reels" | "story" | "photo" | "audio" | "profile">("profile");
  const [isRunningDiag, setIsRunningDiag] = useState(false);
  const [diagResult, setDiagResult] = useState<DiagnosticResult | null>(null);

  const loadData = useCallback((syncForm = true) => {
    return fetch("/api/admin/data", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unavailable");
        const json: AdminData = await response.json();
        if (!json.success) throw new Error("Unauthorized");
        setIsAuthenticated(true);
        setData(json);
        if (syncForm) {
          setMaintenanceMode(json.settings.maintenance_mode);
          setGaMeasurementId(json.settings.ga_measurement_id || "");
          setMaxPerHour(json.settings.max_downloads_per_ip_hour);
          setAdsenseClientId(json.settings.adsense_client_id || "");
          setAdTopEnabled(json.settings.ad_top_banner_enabled);
          setAdTopSlotId(json.settings.ad_top_slot_id || "");
          setAdTopCode(json.settings.ad_top_banner_code);
          setAdResultsEnabled(json.settings.ad_results_banner_enabled);
          setAdResultsSlotId(json.settings.ad_results_slot_id || "");
          setAdResultsCode(json.settings.ad_results_banner_code);
          setAdBottomEnabled(json.settings.ad_bottom_banner_enabled);
          setAdBottomSlotId(json.settings.ad_bottom_slot_id || "");
          setAdBottomCode(json.settings.ad_bottom_banner_code);
        }
      })
      .catch(() => setIsAuthenticated(false))
      .finally(() => {
        setIsLoading(false);
        setIsRefreshing(false);
      });
  }, []);

  useEffect(() => {
    void loadData(true);
  }, [loadData]);

  useEffect(() => {
    if (!autoRefresh || !isAuthenticated) return;
    const interval = setInterval(() => {
      void loadData(false);
    }, 15000);
    return () => clearInterval(interval);
  }, [autoRefresh, isAuthenticated, loadData]);

  const handleIndexNowSubmit = async () => {
    setIsSubmittingIndexNow(true);
    setIndexNowStatus(null);
    try {
      const res = await fetch("/api/admin/indexnow", { method: "POST" });
      const json = await res.json();
      setIndexNowStatus({
        ok: Boolean(res.ok && json.success),
        text: json.message || json.error || (res.ok ? `تم إرسال ${json.totalUrls} صفحة بنجاح` : "فشل الإرسال"),
        results: json.results,
      });
    } catch {
      setIndexNowStatus({ ok: false, text: "تعذر الاتصال بالخادم" });
    } finally {
      setIsSubmittingIndexNow(false);
    }
  };

  const handleRunDiagnostic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!diagUrl.trim()) return;
    setIsRunningDiag(true);
    setDiagResult(null);
    const start = performance.now();
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: diagUrl.trim(), tab: diagType }),
      });
      const latencyMs = Math.round(performance.now() - start);
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        setDiagResult({
          ok: true,
          latencyMs,
          title: json.data.title,
          author: json.data.author,
          formatsCount: Array.isArray(json.data.formats) ? json.data.formats.length : 0,
          hasProfileData: Boolean(json.data.profileData),
        });
        void loadData(false);
      } else {
        setDiagResult({ ok: false, latencyMs, error: json.error || `HTTP ${res.status}` });
      }
    } catch {
      setDiagResult({
        ok: false,
        latencyMs: Math.round(performance.now() - start),
        error: "تعذر الاتصال بنقطة الاستخراج /api/extract",
      });
    } finally {
      setIsRunningDiag(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setLoginError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: usernameInput, password: passwordInput }),
      });
      const result = await res.json();
      if (res.ok && result.success) {
        setIsAuthenticated(true);
        void loadData(true);
      } else {
        setLoginError(result.error || "بيانات الدخول غير صحيحة");
      }
    } catch {
      setLoginError("تعذر الاتصال بالسيرفر");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    setIsAuthenticated(false);
    setData(null);
  };

  const handleSaveSettings = async () => {
    setSaveMessage(null);
    setSaveError(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maintenance_mode: maintenanceMode,
          ga_measurement_id: gaMeasurementId,
          max_downloads_per_ip_hour: maxPerHour,
          adsense_client_id: adsenseClientId,
          ad_top_banner_enabled: adTopEnabled,
          ad_top_slot_id: adTopSlotId,
          ad_top_banner_code: adTopCode,
          ad_results_banner_enabled: adResultsEnabled,
          ad_results_slot_id: adResultsSlotId,
          ad_results_banner_code: adResultsCode,
          ad_bottom_banner_enabled: adBottomEnabled,
          ad_bottom_slot_id: adBottomSlotId,
          ad_bottom_banner_code: adBottomCode,
        }),
      });
      const result = await res.json();
      if (res.ok && result.success) {
        setSaveMessage("تم حفظ وتطبيق التغييرات بنجاح!");
        void loadData(false);
        setTimeout(() => setSaveMessage(null), 4000);
      } else {
        setSaveError(result.error || "حدث خطأ أثناء الحفظ");
      }
    } catch {
      setSaveError("تعذر الاتصال بالسيرفر");
    }
  };

  const handleResetRateLimits = async () => {
    setSaveMessage(null);
    setSaveError(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_rate_limits" }),
      });
      const result = await res.json();
      if (res.ok && result.success) {
        setSaveMessage(result.message || "تم تصفير قيود الطلبات بنجاح!");
        void loadData(false);
        setTimeout(() => setSaveMessage(null), 4000);
      } else {
        setSaveError(result.error || "فشل تصفير قيود الطلبات");
      }
    } catch {
      setSaveError("تعذر الاتصال بالسيرفر");
    }
  };

  const handleClearActivityLogs = async () => {
    setIsClearingLogs(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "clear_activity_logs" }),
      });
      const result = await res.json();
      if (res.ok && result.success) void loadData(false);
    } finally {
      setIsClearingLogs(false);
    }
  };

  const handleRevokeOtherSessions = async () => {
    setPwMessage(null);
    setPwError(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "revoke_other_sessions" }),
      });
      const result = await res.json();
      if (res.ok && result.success) {
        setPwMessage(result.message || "تم إنهاء جميع الجلسات الأخرى بنجاح.");
        void loadData(false);
        setTimeout(() => setPwMessage(null), 5000);
      } else {
        setPwError(result.error || "فشل إنهاء الجلسات");
      }
    } catch {
      setPwError("تعذر الاتصال بالسيرفر");
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMessage(null);
    setPwError(null);
    if (!currentPassword) return setPwError("أدخل كلمة المرور الحالية");
    if (newPassword !== confirmPassword) return setPwError("كلمتا المرور غير متطابقتين");
    if (newPassword.length < 16) return setPwError("كلمة المرور يجب أن لا تقل عن 16 حرفاً");

    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "change_password", currentPassword, newPassword }),
      });
      const result = await res.json();
      if (res.ok && result.success) {
        setIsAuthenticated(false);
        setLoginError("تم تغيير كلمة المرور. سجّل الدخول مجدداً.");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        setPwError(result.error || "فشل تغيير كلمة المرور");
      }
    } catch {
      setPwError("تعذر الاتصال بالسيرفر");
    }
  };

  const stats = data?.stats || {
    totalExtractions: 0,
    successfulExtractions: 0,
    failedExtractions: 0,
    totalDownloads: 0,
    videoDownloads: 0,
    audioDownloads: 0,
    photoDownloads: 0,
    lastUpdated: "",
    recentActivities: [],
  };

  const filteredActivities = useMemo(() => {
    const list = stats.recentActivities || [];
    return list.filter((item) => {
      if (activityFilter === "failed" && item.success) return false;
      if (activityFilter !== "all" && activityFilter !== "failed" && item.type !== activityFilter) return false;
      if (activitySearch.trim()) {
        const q = activitySearch.trim().toLowerCase();
        const t = formatExactActivityTime(item.timestamp);
        const title = formatActivityTitle(item).toLowerCase();
        return (
          title.includes(q) ||
          (item.title || "").toLowerCase().includes(q) ||
          (item.url || "").toLowerCase().includes(q) ||
          item.type.toLowerCase().includes(q) ||
          t.dateStr.toLowerCase().includes(q) ||
          t.time24.toLowerCase().includes(q) ||
          t.time12.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [stats.recentActivities, activityFilter, activitySearch]);

  const handleExportActivityLog = (format: ActivityExportFormat) => {
    if (!filteredActivities.length) return;
    const now = new Date();
    const content =
      format === "csv"
        ? buildActivityCsv(filteredActivities)
        : buildActivityJson(filteredActivities, {
            filter: activityFilter,
            search: activitySearch,
            summary: {
              totalExtractions: stats.totalExtractions,
              successfulExtractions: stats.successfulExtractions,
              failedExtractions: stats.failedExtractions,
              totalDownloads: stats.totalDownloads,
              videoDownloads: stats.videoDownloads,
              audioDownloads: stats.audioDownloads,
              photoDownloads: stats.photoDownloads,
            },
            exportedAt: now,
          });
    const mimeType = format === "csv" ? "text/csv;charset=utf-8;" : "application/json;charset=utf-8;";
    const blob = new Blob([content], { type: mimeType });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = buildActivityExportFilename(format, activityFilter, now);
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    setSaveMessage(`تم تحميل سجل التحميلات (${filteredActivities.length} عملية) بصيغة ${format.toUpperCase()} بنجاح.`);
    setTimeout(() => setSaveMessage(null), 4000);
  };

  if (isLoading && isAuthenticated === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        <RefreshCw className="w-8 h-8 animate-spin text-pink-500" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <AdminLoginView
        usernameInput={usernameInput}
        passwordInput={passwordInput}
        loginError={loginError}
        isLoggingIn={isLoggingIn}
        onUsernameChange={setUsernameInput}
        onPasswordChange={setPasswordInput}
        onSubmit={handleLogin}
      />
    );
  }

  const activeAdsCount = [adTopEnabled, adResultsEnabled, adBottomEnabled].filter(Boolean).length;
  const passwordStrength =
    newPassword.length === 0
      ? { label: "لم يتم الإدخال", color: "bg-slate-700", pct: 0 }
      : newPassword.length < 16
      ? { label: `قصيرة (${newPassword.length}/16 حرفاً كحد أدنى)`, color: "bg-red-500", pct: 30 }
      : newPassword.length < 24
      ? { label: "قوية (مقبولة)", color: "bg-amber-500", pct: 70 }
      : { label: "قوية جداً ومشفرة بـ PBKDF2-SHA512", color: "bg-emerald-500", pct: 100 };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100" dir="rtl">
      <header className="sticky top-0 z-30 bg-slate-900/95 border-b border-slate-800 backdrop-blur-md px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-tr from-yellow-500 via-pink-600 to-purple-700 text-white shadow-md shadow-pink-600/20">
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-white text-base sm:text-lg flex flex-wrap items-center gap-2">
              <span>مركز قيادة Reelser.com</span>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-pink-500/20 text-pink-400 border border-pink-500/30">
                v2.6 Pro
              </span>
              {maintenanceMode && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse">
                  ⚠️ وضع الصيانة مفعّل
                </span>
              )}
            </h1>
            <p className="text-xs text-slate-400">
              إدارة شاملة للإحصائيات الحية، 9 بوابات لغوية (172 صفحة)، AdSense، والأمان
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoRefresh((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              autoRefresh
                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                : "bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200"
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${autoRefresh ? "bg-emerald-400 animate-ping" : "bg-slate-500"}`} />
            <span>{autoRefresh ? "تحديث تلقائي (15ث)" : "تحديث تلقائي: متوقف"}</span>
          </button>

          <button
            onClick={() => {
              setIsRefreshing(true);
              void loadData(false);
            }}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-pink-500/10 border border-pink-500/30 text-pink-400 hover:bg-pink-500/20 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            <span>تحديث الآن</span>
          </button>

          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 hover:text-white text-xs font-semibold transition-colors"
          >
            <span>معاينة الموقع</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <a
            href="https://saveyou2be.com/admin"
            target="_blank"
            rel="noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 text-xs font-bold transition-colors"
          >
            <span>🌐 SaveYou2be</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-red-400" />
            <span className="hidden sm:inline">خروج</span>
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-8">
        <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-900 border border-slate-800 rounded-2xl">
          {(
            [
              { id: "stats", label: "الإحصائيات والنشاط الحي", Icon: Activity },
              { id: "seo", label: "الـ SEO والفاحص الحي (9 لغات)", Icon: Globe },
              { id: "ads", label: `الإعلانات (${activeAdsCount}/3)`, Icon: DollarSign },
              { id: "settings", label: "إعدادات النظام والحماية", Icon: Settings },
              { id: "security", label: "الأمان والجلسات", Icon: Key },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeTab === id
                  ? "bg-gradient-to-r from-pink-600 to-purple-600 text-white shadow-md shadow-pink-600/20"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {activeTab === "stats" && (
          <AdminStatsTab
            data={data}
            stats={stats}
            filteredActivities={filteredActivities}
            activityFilter={activityFilter}
            activitySearch={activitySearch}
            isClearingLogs={isClearingLogs}
            copiedActivityId={copiedActivityId}
            isSubmittingIndexNow={isSubmittingIndexNow}
            indexNowStatus={indexNowStatus}
            onActivityFilterChange={setActivityFilter}
            onActivitySearchChange={setActivitySearch}
            onExportLog={handleExportActivityLog}
            onClearLogs={handleClearActivityLogs}
            onCopyUrl={(id, url) => {
              navigator.clipboard?.writeText(url).catch(() => {});
              setCopiedActivityId(id);
              setTimeout(() => setCopiedActivityId((curr) => (curr === id ? null : curr)), 2000);
            }}
            onIndexNowSubmit={handleIndexNowSubmit}
          />
        )}

        {activeTab === "seo" && (
          <AdminSeoTab
            diagUrl={diagUrl}
            diagType={diagType}
            isRunningDiag={isRunningDiag}
            diagResult={diagResult}
            isSubmittingIndexNow={isSubmittingIndexNow}
            indexNowStatus={indexNowStatus}
            onDiagUrlChange={setDiagUrl}
            onDiagTypeChange={setDiagType}
            onRunDiagnostic={handleRunDiagnostic}
            onIndexNowSubmit={handleIndexNowSubmit}
          />
        )}

        {activeTab === "ads" && (
          <AdminAdsTab
            adsenseClientId={adsenseClientId}
            onAdsenseClientIdChange={setAdsenseClientId}
            slots={[
              {
                id: "top",
                title: "1. إعلان أعلى الصفحة (Top Banner)",
                description: "يظهر فوق صندوق إدخال الروابط في جميع صفحات الموقع.",
                enabled: adTopEnabled,
                slotId: adTopSlotId,
                code: adTopCode,
                onToggle: setAdTopEnabled,
                onSlotIdChange: setAdTopSlotId,
                onCodeChange: setAdTopCode,
              },
              {
                id: "results",
                title: "2. إعلان وسط النتائج (Results Banner)",
                description: "يظهر فوق بطاقة الفيديو المستخرج وأزرار التحميل المباشر (أعلى نسبة نقر CTR).",
                enabled: adResultsEnabled,
                slotId: adResultsSlotId,
                code: adResultsCode,
                onToggle: setAdResultsEnabled,
                onSlotIdChange: setAdResultsSlotId,
                onCodeChange: setAdResultsCode,
              },
              {
                id: "bottom",
                title: "3. إعلان أسفل الصفحة (Bottom Banner)",
                description: "يظهر في أسفل قسم الأداة الرئيسية.",
                enabled: adBottomEnabled,
                slotId: adBottomSlotId,
                code: adBottomCode,
                onToggle: setAdBottomEnabled,
                onSlotIdChange: setAdBottomSlotId,
                onCodeChange: setAdBottomCode,
              },
            ]}
            previewAdSlot={previewAdSlot}
            onPreviewChange={setPreviewAdSlot}
            saveMessage={saveMessage}
            saveError={saveError}
            onDisableAll={() => {
              setAdTopEnabled(false);
              setAdResultsEnabled(false);
              setAdBottomEnabled(false);
            }}
            onSave={handleSaveSettings}
          />
        )}

        {activeTab === "settings" && (
          <AdminSettingsTab
            maintenanceMode={maintenanceMode}
            gaMeasurementId={gaMeasurementId}
            maxPerHour={maxPerHour}
            activeRateLimitIps={data?.system?.activeRateLimitIps ?? 0}
            saveMessage={saveMessage}
            saveError={saveError}
            onMaintenanceChange={setMaintenanceMode}
            onGaMeasurementIdChange={setGaMeasurementId}
            onMaxPerHourChange={setMaxPerHour}
            onSave={handleSaveSettings}
            onResetRateLimits={handleResetRateLimits}
          />
        )}

        {activeTab === "security" && (
          <AdminSecurityTab
            currentPassword={currentPassword}
            newPassword={newPassword}
            confirmPassword={confirmPassword}
            showPasswords={showPasswords}
            passwordStrength={passwordStrength}
            pwMessage={pwMessage}
            pwError={pwError}
            activeSessionsCount={data?.system?.activeSessionsCount ?? 1}
            onCurrentPasswordChange={setCurrentPassword}
            onNewPasswordChange={setNewPassword}
            onConfirmPasswordChange={setConfirmPassword}
            onToggleShowPasswords={() => setShowPasswords((v) => !v)}
            onSubmitPassword={handleChangePassword}
            onRevokeOtherSessions={handleRevokeOtherSessions}
          />
        )}
      </main>
    </div>
  );
}
