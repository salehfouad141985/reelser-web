import type { Metadata, Viewport } from "next";

export const rootViewport: Viewport = {
  themeColor: "#833ab4",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const rootMetadata: Metadata = {
  metadataBase: new URL("https://reelser.com"),
  title: {
    default: "Reelser - Instagram Reels, Story, Photo & Audio Downloader",
    template: "%s | Reelser",
  },
  description:
    "Download public Instagram Reels, videos, stories, photos, and MP3 audio with Reelser. Fast, free online tools for iPhone, Android, and PC with no registration.",
  keywords: [
    "instagram reels download",
    "instagram video downloader",
    "download instagram reels",
    "save instagram reels",
    "insta reel download",
    "reels downloader",
    "instagram story saver",
    "instagram photo download",
    "instagram audio mp3",
    "تحميل ريلز انستقرام",
    "تنزيل ريلز انستا",
    "تحميل فيديو من الانستقرام",
    "descargar reels de instagram",
    "telecharger reel instagram",
    "baixar reels do instagram",
  ],
  authors: [{ name: "Reelser" }],
  creator: "Reelser",
  publisher: "Reelser",
  alternates: {
    canonical: "https://reelser.com",
    languages: {
      en: "https://reelser.com",
      ar: "https://reelser.com/ar",
      es: "https://reelser.com/es",
      pt: "https://reelser.com/pt",
      fr: "https://reelser.com/fr",
      tr: "https://reelser.com/tr",
      id: "https://reelser.com/id",
      de: "https://reelser.com/de",
      ru: "https://reelser.com/ru",
      "x-default": "https://reelser.com",
    },
  },
  openGraph: {
    title: "Reelser - Instagram Reels & Video Downloader (Source Quality)",
    description:
      "Save Instagram Reels, Videos, Stories, Photos, and Audio directly to your device for free in the quality available from the source.",
    url: "https://reelser.com",
    siteName: "Reelser",
    locale: "en_US",
    type: "website",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Reelser — Instagram Reels & Video Downloader" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Reelser - Free Instagram Reels & Video Downloader",
    description: "Download Instagram Reels & Videos in source quality without watermark or login.",
    images: ["/opengraph-image"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};
