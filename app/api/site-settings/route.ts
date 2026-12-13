import { getAdminSettings } from "@/lib/adminStore";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const settings = await getAdminSettings();
    const envClient = (process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || "").trim();
    const adsenseClient =
      settings.adsense_client_id || (/^ca-pub-\d{10,20}$/.test(envClient) ? envClient : "");
    return Response.json(
      {
        maintenance: settings.maintenance_mode,
        adsenseClient,
        slots: {
          top: settings.ad_top_banner_enabled ? settings.ad_top_slot_id || "" : "",
          results: settings.ad_results_banner_enabled ? settings.ad_results_slot_id || "" : "",
          bottom: settings.ad_bottom_banner_enabled ? settings.ad_bottom_slot_id || "" : "",
        },
        banners: {
          top: settings.ad_top_banner_enabled ? settings.ad_top_banner_code : "",
          results: settings.ad_results_banner_enabled ? settings.ad_results_banner_code : "",
          bottom: settings.ad_bottom_banner_enabled ? settings.ad_bottom_banner_code : "",
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return Response.json({ maintenance: true, adsenseClient: "", slots: {}, banners: {} }, { status: 503 });
  }
}
