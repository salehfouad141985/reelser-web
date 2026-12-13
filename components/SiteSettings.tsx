"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import Script from "next/script";

type AdPosition = "top" | "results" | "bottom";

interface Settings {
  maintenance: boolean;
  adsenseClient?: string;
  slots?: Partial<Record<AdPosition, string>>;
  banners: Partial<Record<AdPosition, string>>;
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

const Context = createContext<Settings>({ maintenance: false, adsenseClient: "", slots: {}, banners: {} });

export function SiteSettings({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>({ maintenance: false, adsenseClient: "", slots: {}, banners: {} });

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/site-settings", { signal: controller.signal, cache: "no-store" })
      .then((response) => response.json())
      .then((payload) => {
        if (payload && typeof payload === "object") {
          setSettings({
            maintenance: Boolean(payload.maintenance),
            adsenseClient: typeof payload.adsenseClient === "string" ? payload.adsenseClient : "",
            slots: payload.slots && typeof payload.slots === "object" ? payload.slots : {},
            banners: payload.banners && typeof payload.banners === "object" ? payload.banners : {},
          });
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const hasValidClient = Boolean(settings.adsenseClient && /^ca-pub-\d{10,20}$/.test(settings.adsenseClient));

  return (
    <Context.Provider value={settings}>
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
    <div className="w-full max-w-5xl mx-auto my-3 min-h-[90px] overflow-hidden text-center">
      <ins
        className="adsbygoogle block"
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
