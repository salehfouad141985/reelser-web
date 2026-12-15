import { NextRequest, NextResponse } from "next/server";
import {
  verifyAdminToken,
  updateAdminSettings,
  updateAdminPassword,
  clearAdminActivities,
  revokeOtherAdminSessions,
  type AdminSettings,
} from "@/lib/adminStore";
import { assertSameOrigin, clientKey, errorResponse, rateLimit, readJson, RequestError } from "@/lib/requestPolicy";

function containsDangerousBannerMarkup(html: string): boolean {
  const lower = html.toLowerCase();
  if (/<\s*script\b/i.test(html)) return true;
  if (/\bon\w+\s*=/i.test(html)) return true;
  if (/javascript\s*:/i.test(lower)) return true;
  if (/data\s*:\s*text\/html/i.test(lower)) return true;
  if (/<\s*iframe\b[^>]*\bsrc\s*=\s*["'][^"']*javascript:/i.test(lower)) return true;
  if (/<\s*object\b/i.test(html) || /<\s*embed\b/i.test(html)) return true;
  return false;
}

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const token = req.cookies.get("reelser_admin_session")?.value;
    if (!token || !(await verifyAdminToken(token))) throw new RequestError("غير مصرح", 401);
    const body = await readJson(req);

    if (body.action === "reset_rate_limits") {
      const { transaction } = await import("@/lib/storage");
      for (const store of ["rate-limits", "leases-extract", "leases-download", "leases-convert", "leases-proxy"]) {
        await transaction<Record<string, unknown>, void>(
          store,
          () => ({}),
          (data) => {
            for (const k of Object.keys(data)) delete data[k];
          }
        );
      }
      return NextResponse.json({
        success: true,
        message: "تم تصفير قيود الطلبات والحصص المؤقتة (Rate Limits & Leases) بنجاح لجميع المستخدمين.",
      });
    }

    if (body.action === "clear_activity_logs") {
      const stats = await clearAdminActivities();
      return NextResponse.json({
        success: true,
        message: "تم مسح سجل العمليات الأخيرة بنجاح مع الاحتفاظ بالعدادات الإجمالية.",
        stats,
      });
    }

    if (body.action === "revoke_other_sessions") {
      await revokeOtherAdminSessions(token);
      return NextResponse.json({
        success: true,
        message: "تم إنهاء جميع جلسات الإدارة الأخرى بنجاح.",
      });
    }

    if (body.action === "change_password") {
      await rateLimit(`password:${clientKey(req)}`, 5, 15 * 60_000);
      const outcome = await updateAdminPassword(
        typeof body.currentPassword === "string" ? body.currentPassword : "",
        typeof body.newPassword === "string" ? body.newPassword : ""
      );
      if (outcome === "invalid_new") throw new RequestError("كلمة المرور يجب أن تكون بين 16 و1024 حرفاً");
      if (outcome === "invalid_current") throw new RequestError("كلمة المرور الحالية غير صحيحة", 403);
      const response = NextResponse.json({ success: true, message: "تم تغيير كلمة المرور. سجّل الدخول مجدداً." });
      response.cookies.delete("reelser_admin_session");
      return response;
    }

    const update: Partial<AdminSettings> = {};
    for (const key of [
      "maintenance_mode",
      "ad_top_banner_enabled",
      "ad_results_banner_enabled",
      "ad_bottom_banner_enabled",
    ] as const) {
      if (key in body) {
        if (typeof body[key] !== "boolean") throw new RequestError("Invalid setting");
        update[key] = body[key];
      }
    }
    if ("ga_measurement_id" in body) {
      if (typeof body.ga_measurement_id !== "string") throw new RequestError("Invalid Google Tag / Analytics ID");
      const trimmed = body.ga_measurement_id.trim().toUpperCase();
      if (trimmed && !/^(?:G|GTM)-[A-Z0-9]{6,20}$/.test(trimmed)) {
        throw new RequestError("Google Tag ID must match G-XXXXXXXXXX or GTM-XXXXXXXX");
      }
      update.ga_measurement_id = trimmed;
    }
    if ("adsense_client_id" in body) {
      if (typeof body.adsense_client_id !== "string") throw new RequestError("Invalid AdSense client ID");
      const trimmed = body.adsense_client_id.trim();
      if (trimmed && !/^ca-pub-\d{10,20}$/.test(trimmed)) {
        throw new RequestError("AdSense Publisher ID must match ca-pub-XXXXXXXXXXXXXXXX");
      }
      update.adsense_client_id = trimmed;
    }
    for (const key of ["ad_top_slot_id", "ad_results_slot_id", "ad_bottom_slot_id"] as const) {
      if (key in body) {
        if (typeof body[key] !== "string") throw new RequestError("Invalid ad slot ID");
        const trimmed = body[key].trim();
        if (trimmed && !/^\d{6,20}$/.test(trimmed)) {
          throw new RequestError("AdSense Slot ID must contain 6 to 20 digits");
        }
        update[key] = trimmed;
      }
    }
    for (const key of ["ad_top_banner_code", "ad_results_banner_code", "ad_bottom_banner_code"] as const) {
      if (key in body) {
        if (typeof body[key] !== "string" || body[key].length > 8000) throw new RequestError("Invalid banner");
        if (containsDangerousBannerMarkup(body[key])) {
          throw new RequestError("Banner contains disallowed markup or protocol");
        }
        update[key] = body[key];
      }
    }
    if ("max_downloads_per_ip_hour" in body) {
      const value = body.max_downloads_per_ip_hour;
      if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > 600) {
        throw new RequestError("Download limit must be between 1 and 600");
      }
      update.max_downloads_per_ip_hour = value;
    }
    const settings = await updateAdminSettings(update);
    return NextResponse.json({ success: true, message: "تم حفظ الإعدادات بنجاح", settings });
  } catch (error) {
    return errorResponse(error);
  }
}
