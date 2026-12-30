import React from "react";
import { Inter, Amiri } from "next/font/google";
import "@/app/globals.css";
import { LanguageProvider } from "@/components/LanguageProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SiteSettings } from "@/components/SiteSettings";
import type { HubLocale } from "@/lib/localeRoutes";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const amiri = Amiri({ subsets: ["arabic", "latin"], weight: ["400", "700"], variable: "--font-amiri", display: "swap" });

const SITE_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://reelser.com/#organization",
      name: "Reelser",
      url: "https://reelser.com",
      logo: "https://reelser.com/icon.svg",
    },
    {
      "@type": "WebSite",
      "@id": "https://reelser.com/#website",
      url: "https://reelser.com",
      name: "Reelser",
      publisher: { "@id": "https://reelser.com/#organization" },
      inLanguage: ["en", "ar", "es", "pt", "fr", "de", "tr", "id", "ru"],
      description: "Free online tools to download public Instagram Reels, Stories, Photos, Profile Pictures, and MP3 Audio.",
    },
    {
      "@type": "ItemList",
      "@id": "https://reelser.com/#navigation",
      name: "Reelser Main Navigation & Language Hubs",
      itemListElement: [
        { "@type": "SiteNavigationElement", position: 1, name: "Instagram Reels Downloader", url: "https://reelser.com/reels" },
        { "@type": "SiteNavigationElement", position: 2, name: "Instagram Story Saver", url: "https://reelser.com/story-saver" },
        { "@type": "SiteNavigationElement", position: 3, name: "Instagram Photo & Carousel Downloader", url: "https://reelser.com/instagram-photo-download" },
        { "@type": "SiteNavigationElement", position: 4, name: "Instagram Audio & MP3 Extractor", url: "https://reelser.com/audio-downloader" },
        { "@type": "SiteNavigationElement", position: 5, name: "Instagram Profile & DP Viewer", url: "https://reelser.com/instagram-dp-download" },
        { "@type": "SiteNavigationElement", position: 6, name: "تحميل من الانستقرام (Arabic)", url: "https://reelser.com/ar" },
        { "@type": "SiteNavigationElement", position: 7, name: "Descargar de Instagram (Español)", url: "https://reelser.com/es" },
        { "@type": "SiteNavigationElement", position: 8, name: "Baixar do Instagram (Português)", url: "https://reelser.com/pt" },
        { "@type": "SiteNavigationElement", position: 9, name: "Télécharger Instagram (Français)", url: "https://reelser.com/fr" },
        { "@type": "SiteNavigationElement", position: 10, name: "Instagram Herunterladen (Deutsch)", url: "https://reelser.com/de" },
        { "@type": "SiteNavigationElement", position: 11, name: "Instagram İndirici (Türkçe)", url: "https://reelser.com/tr" },
        { "@type": "SiteNavigationElement", position: 12, name: "Download Instagram (Indonesia)", url: "https://reelser.com/id" },
        { "@type": "SiteNavigationElement", position: 13, name: "Скачать с Инстаграма (Русский)", url: "https://reelser.com/ru" },
      ],
    },
  ],
};

export function RootShell({
  lang = "en",
  dir = "ltr",
  children,
}: {
  lang?: HubLocale;
  dir?: "ltr" | "rtl";
  children: React.ReactNode;
}) {
  return (
    <html lang={lang} dir={dir} className={`${inter.variable} ${amiri.variable}`}>
      <body className="min-h-screen flex flex-col bg-white text-gray-900 font-sans antialiased selection:bg-pink-500 selection:text-white">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_JSON_LD) }}
        />
        <LanguageProvider>
          <SiteSettings>
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
          </SiteSettings>
        </LanguageProvider>
      </body>
    </html>
  );
}
