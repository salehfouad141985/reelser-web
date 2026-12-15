"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";

type AdPosition = "top" | "results" | "bottom";

const GOOGLE_TAG_PATTERN = /^(?:G|GTM)-[A-Z0-9]{6,20}$/;
const DEFAULT_GOOGLE_TAG_ID = (
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "GTM-PWGTS24D"
)
  .trim()
  .toUpperCase();

interface Settings {
  maintenance: boolean;
  gaMeasurementId?: string;
  adsenseClient?: string;
  slots?: Partial<Record<AdPosition, string>>;
  banners: Partial<Record<AdPosition, string>>;
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const Context = createContext<Settings>({
  maintenance: false,
  gaMeasurementId: DEFAULT_GOOGLE_TAG_ID,
  adsenseClient: "",
  slots: {},
  banners: {},
});

export function SiteSettings({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const initialGaPathRef = useRef<string | null>(null);
  const [settings, setSettings] = useState<Settings>({
    maintenance: false,
    gaMeasurementId: GOOGLE_TAG_PATTERN.test(DEFAULT_GOOGLE_TAG_ID) ? DEFAULT_GOOGLE_TAG_ID : "",
    adsenseClient: "",
    slots: {},
    banners: {},
  });

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/site-settings", { signal: controller.signal, cache: "no-store" })
      .then((response) => response.json())
      .then((payload) => {
        if (payload && typeof payload === "object") {
          setSettings((prev) => ({
            maintenance: Boolean(payload.maintenance),
            gaMeasurementId:
              typeof payload.gaMeasurementId === "string"
                ? payload.gaMeasurementId
                : prev.gaMeasurementId,
            adsenseClient: typeof payload.adsenseClient === "string" ? payload.adsenseClient : "",
            slots: payload.slots && typeof payload.slots === "object" ? payload.slots : {},
            banners: payload.banners && typeof payload.banners === "object" ? payload.banners : {},
          }));
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const isAdminRoute = Boolean(pathname && pathname.startsWith("/admin"));
  const tagId = (settings.gaMeasurementId || "").trim().toUpperCase();
  const hasValidGoogleTag = Boolean(!isAdminRoute && GOOGLE_TAG_PATTERN.test(tagId));
  const isGtmContainer = tagId.startsWith("GTM-");
  const hasValidClient = Boolean(
    !isAdminRoute && settings.adsenseClient && /^ca-pub-\d{10,20}$/.test(settings.adsenseClient)
  );

  // Track client-side SPA route transitions without duplicating the initial load.
  useEffect(() => {
    if (!hasValidGoogleTag || !pathname) return;
    if (initialGaPathRef.current === null) {
      initialGaPathRef.current = pathname;
      return;
    }
    if (initialGaPathRef.current === pathname) return;
    initialGaPathRef.current = pathname;
    if (typeof window === "undefined") return;
    if (isGtmContainer) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: "page_view", page_path: pathname });
    } else if (typeof window.gtag === "function") {
      window.gtag("config", tagId, { page_path: pathname });
    }
  }, [hasValidGoogleTag, isGtmContainer, pathname, tagId]);

  const googleTagSrc = isGtmContainer
    ? `https://www.googletagmanager.com/gtm.js?id=${tagId}`
    : `https://www.googletagmanager.com/gtag/js?id=${tagId}`;

  const googleTagInit = isGtmContainer
    ? `window.dataLayer = window.dataLayer || [];
window.dataLayer.push({'gtm.start': new Date().getTime(), event: 'gtm.js'});
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
gtag('js', new Date());`
    : `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
gtag('js', new Date());
gtag('config', '${tagId}', { anonymize_ip: true });`;

  return (
    <Context.Provider value={settings}>
      {hasValidGoogleTag && (
        <>
          <Script
            id="reelser-google-tag-loader"
            async
            strategy="afterInteractive"
            src={googleTagSrc}
          />
          <Script id="reelser-google-tag-init" strategy="afterInteractive">
            {googleTagInit}
          </Script>
        </>
      )}
      {!settings.maintenance && hasValidClient && (
        <Script
          id="reelser-adsense-script"
          async
          strategy="afterInteractive"
          crossOrigin="anonymous"
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${settings.adsenseClient}`}
        />
      )}
      {children}
    </Context.Provider>
  );
}

export function useSiteSettings() {
  return useContext(Context);
}

function AdSenseUnit({ client, slot }: { client: string; slot: string }) {
  const pushedRef = useRef(false);

  useEffect(() => {
    if (pushedRef.current) return;
    pushedRef.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ad blockers or pending script load should never break the page UI.
    }
  }, [client, slot]);

  return (
    <div
      aria-label="Advertisement"
      className="w-full max-w-5xl mx-auto my-3 min-h-[100px] sm:min-h-[90px] overflow-hidden text-center"
    >
      <ins
        className="adsbygoogle block"
        style={{ display: "block", minHeight: 90 }}
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}

export function AdBanner({ position }: { position: AdPosition }) {
  const { banners, slots, adsenseClient, maintenance } = useSiteSettings();
  if (maintenance) return null;

  const slot = slots?.[position];
  if (adsenseClient && /^ca-pub-\d{10,20}$/.test(adsenseClient) && slot && /^\d{6,20}$/.test(slot)) {
    return <AdSenseUnit client={adsenseClient} slot={slot} />;
  }

  if (!banners[position]) return null;
  return (
    <iframe
      title="Advertisement"
      sandbox="allow-scripts allow-popups"
      referrerPolicy="no-referrer"
      srcDoc={banners[position]}
      className="w-full max-w-5xl mx-auto h-28 border-0"
    />
  );
}
