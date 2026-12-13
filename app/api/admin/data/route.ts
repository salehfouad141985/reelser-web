import { NextRequest, NextResponse } from "next/server";
import { verifyAdminToken, getAdminSettings, getAdminStats, getActiveAdminSessionsCount } from "@/lib/adminStore";
import { readSnapshot } from "@/lib/storage";
import sitemap from "@/app/sitemap";

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get("reelser_admin_session")?.value;
    if (!token || !(await verifyAdminToken(token))) {
      return NextResponse.json({ success: false, error: "غير مصرح" }, { status: 401 });
    }

    const [settings, stats, activeSessionsCount, rateLimitsStore] = await Promise.all([
      getAdminSettings(),
      getAdminStats(),
      getActiveAdminSessionsCount(),
      readSnapshot<Record<string, { count?: number; expires?: number }>>("rate-limits", () => ({})),
    ]);

    const mem = process.memoryUsage();
    const allSitemapEntries = sitemap();
    const now = Date.now();
    // Rate-limit entries are { count, expires } keyed by a hashed client identifier.
    const activeRateLimitIps = Object.values(rateLimitsStore || {}).filter(
      (entry) => entry && typeof entry.expires === "number" && entry.expires > now
    ).length;

    return NextResponse.json(
      {
        success: true,
        user: { username: "admin", role: "SUPER_ADMIN" },
        settings,
        stats,
        system: {
          platform: "Instagram (Reelser.com)",
          nodeVersion: process.version,
          uptime: process.uptime(),
          timestamp: new Date().toISOString(),
          indexedPages: allSitemapEntries.length,
          memoryRssMB: Math.round(mem.rss / 1024 / 1024),
          memoryHeapMB: Math.round(mem.heapUsed / 1024 / 1024),
          activeSessionsCount,
          activeRateLimitIps,
          selfHostedConfigured:
      process.env.REELSER_PROFILE_SOURCE === "selfHosted" &&
      Boolean(process.env.REELSER_SOURCE_URL) &&
      (process.env.REELSER_SOURCE_TOKEN || "").length >= 32,
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json({ success: false, error: "Storage unavailable" }, { status: 503 });
  }
}
