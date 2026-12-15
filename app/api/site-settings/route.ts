import { getAdminSettings } from "@/lib/adminStore";
export const dynamic = "force-dynamic";
const GOOGLE_TAG_PATTERN = /^(?:G|GTM)-[A-Z0-9]{6,20}$/;

export async function GET() {
  try {
    const settings = await getAdminSettings();
    const envGa = (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "").trim().toUpperCase();
    const storedGa = (settings.ga_measurement_id || "").trim().toUpperCase();
    const gaMeasurementId = GOOGLE_TAG_PATTERN.test(storedGa)
      ? storedGa
      : GOOGLE_TAG_PATTERN.test(envGa)
      ? envGa
      : "";
    const envClient = (process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || "").trim();
    const adsenseClient =
      settings.adsense_client_id || (/^ca-pub-\d{10,20}$/.test(envClient) ? envClient : "");
    return Response.json(
      {
        maintenance: settings.maintenance_mode,
        gaMeasurementId,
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
    return Response.json(
      { maintenance: true, gaMeasurementId: "", adsenseClient: "", slots: {}, banners: {} },
      { status: 503 }
    );
  }
}
