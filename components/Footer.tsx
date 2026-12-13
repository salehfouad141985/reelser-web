"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "./LanguageProvider";
import { detectPathnameLocale, isHubLocale, type HubLocale } from "@/lib/localeRoutes";
import { Video, ExternalLink, ShieldCheck } from "lucide-react";

interface FooterTopicLink {
  href: string;
  label: string;
}

const LOCALE_HUB_LINKS: Array<{ code: HubLocale; href: string; label: string }> = [
  { code: "en", href: "/", label: "English" },
  { code: "ar", href: "/ar", label: "العربية" },
  { code: "es", href: "/es", label: "Español" },
  { code: "pt", href: "/pt", label: "Português" },
  { code: "fr", href: "/fr", label: "Français" },
  { code: "de", href: "/de", label: "Deutsch" },
  { code: "tr", href: "/tr", label: "Türkçe" },
  { code: "id", href: "/id", label: "Indonesia" },
  { code: "ru", href: "/ru", label: "Русский" },
];

const LOCALIZED_TOPICS: Record<HubLocale, { heading: string; dir?: "rtl"; links: FooterTopicLink[] }> = {
  en: {
    heading: "Popular Instagram Tools",
    links: [
      { href: "/instagram-reels-without-watermark", label: "Reels Without Watermark" },
      { href: "/instagram-to-mp4", label: "Instagram to MP4" },
      { href: "/reels-download-hd", label: "Reels Download HD (1080p)" },
      { href: "/save-instagram-stories", label: "Save Instagram Stories" },
      { href: "/instagram-story-download-with-music", label: "Story Download with Music" },
      { href: "/instagram-carousel-download", label: "Carousel Downloader" },
      { href: "/instagram-audio-download", label: "Instagram Audio & MP3" },
      { href: "/instagram-dp-download", label: "Profile Picture (DP) HD" },
      { href: "/download-instagram-reels-iphone", label: "Reels on iPhone" },
      { href: "/download-instagram-reels-android", label: "Reels on Android" },
    ],
  },
  ar: {
    heading: "أدوات التحميل العربية",
    dir: "rtl",
    links: [
      { href: "/ar", label: "الرئيسية العربية" },
      { href: "/ar/instagram-reels-download", label: "تحميل ريلز انستقرام" },
      { href: "/ar/instagram-story-saver", label: "تحميل ستوري انستا" },
      { href: "/ar/instagram-video-downloader", label: "تحميل فيديو انستقرام MP4" },
      { href: "/ar/instagram-photo-download", label: "تحميل صور انستقرام HD" },
      { href: "/ar/instagram-audio-mp3", label: "تحميل صوت ريلز MP3" },
      { href: "/ar/instagram-dp-viewer", label: "تكبير صورة بروفايل انستا" },
      { href: "/ar/download-reels-iphone", label: "تحميل ريلز للايفون" },
      { href: "/ar/download-reels-android", label: "تحميل ريلز للاندرويد" },
      { href: "/ar/instagram-carousel-downloader", label: "تحميل ألبوم صور انستا" },
    ],
  },
  es: {
    heading: "Herramientas en Español",
    links: [
      { href: "/es", label: "Inicio Español" },
      { href: "/es/descargar-reels-instagram", label: "Descargar Reels sin Marca de Agua" },
      { href: "/es/descargar-historias-instagram", label: "Descargar Historias" },
      { href: "/es/descargar-videos-instagram", label: "Descargar Videos MP4" },
      { href: "/es/descargar-fotos-instagram", label: "Descargar Fotos HD" },
      { href: "/es/convertir-instagram-a-mp3", label: "Convertir Reels a MP3" },
      { href: "/es/descargar-foto-perfil-instagram", label: "Foto de Perfil en HD" },
      { href: "/es/descargar-reels-iphone", label: "Reels en iPhone" },
      { href: "/es/descargar-reels-android", label: "Reels en Android" },
      { href: "/es/descargar-carrusel-instagram", label: "Descargar Carrusel" },
    ],
  },
  pt: {
    heading: "Ferramentas em Português",
    links: [
      { href: "/pt", label: "Início Português" },
      { href: "/pt/baixar-reels-instagram", label: "Baixar Reels sem Marca d'Água" },
      { href: "/pt/baixar-stories-instagram", label: "Baixar Stories" },
      { href: "/pt/baixar-videos-instagram", label: "Baixar Vídeos MP4" },
      { href: "/pt/baixar-fotos-instagram", label: "Baixar Fotos HD" },
      { href: "/pt/converter-instagram-para-mp3", label: "Converter Reels para MP3" },
      { href: "/pt/baixar-foto-perfil-instagram", label: "Foto de Perfil em HD" },
      { href: "/pt/baixar-reels-iphone", label: "Reels no iPhone" },
      { href: "/pt/baixar-reels-android", label: "Reels no Android" },
      { href: "/pt/baixar-carrossel-instagram", label: "Baixar Carrossel" },
    ],
  },
  fr: {
    heading: "Outils en Français",
    links: [
      { href: "/fr", label: "Accueil Français" },
      { href: "/fr/telecharger-reel-instagram", label: "Télécharger Reel Sans Filigrane" },
      { href: "/fr/telecharger-story-instagram", label: "Télécharger Story" },
      { href: "/fr/telecharger-video-instagram", label: "Télécharger Vidéo MP4" },
      { href: "/fr/telecharger-photo-instagram", label: "Télécharger Photo HD" },
      { href: "/fr/convertir-instagram-en-mp3", label: "Convertir Reel en MP3" },
      { href: "/fr/telecharger-photo-profil-instagram", label: "Photo de Profil en HD" },
      { href: "/fr/telecharger-reel-iphone", label: "Reel sur iPhone" },
      { href: "/fr/telecharger-reel-android", label: "Reel sur Android" },
      { href: "/fr/telecharger-carrousel-instagram", label: "Télécharger Carrousel" },
    ],
  },
  tr: {
    heading: "Türkçe Araçlar",
    links: [
      { href: "/tr", label: "Türkçe Ana Sayfa" },
      { href: "/tr/instagram-reels-indirme", label: "Filigransız Reels İndirme" },
      { href: "/tr/instagram-hikaye-indirme", label: "Hikaye (Story) İndirme" },
      { href: "/tr/instagram-video-indirme", label: "Video İndirme MP4" },
      { href: "/tr/instagram-fotograf-indirme", label: "HD Fotoğraf İndirme" },
      { href: "/tr/instagram-mp3-ses-indirme", label: "Reels MP3 Ses İndirme" },
      { href: "/tr/instagram-profil-fotografi-buyutme", label: "Profil Fotoğrafı Büyütme" },
      { href: "/tr/iphone-instagram-reels-indirme", label: "iPhone Reels İndirme" },
      { href: "/tr/android-instagram-reels-indirme", label: "Android Reels İndirme" },
      { href: "/tr/instagram-coklu-fotograf-indirme", label: "Çoklu Fotoğraf İndirme" },
    ],
  },
  id: {
    heading: "Alat Bahasa Indonesia",
    links: [
      { href: "/id", label: "Beranda Indonesia" },
      { href: "/id/download-reels-ig", label: "Download Reels IG Tanpa Watermark" },
      { href: "/id/download-story-ig", label: "Download Story IG" },
      { href: "/id/download-video-instagram", label: "Download Video IG MP4" },
      { href: "/id/download-foto-ig", label: "Download Foto IG HD" },
      { href: "/id/convert-instagram-ke-mp3", label: "Convert Reels ke MP3" },
      { href: "/id/download-foto-profil-ig-hd", label: "Foto Profil IG Full HD" },
      { href: "/id/download-reels-ig-iphone", label: "Reels di iPhone" },
      { href: "/id/download-reels-ig-android", label: "Reels di Android" },
      { href: "/id/download-carousel-ig", label: "Download Carousel IG" },
    ],
  },
  de: {
    heading: "Deutsche Werkzeuge",
    links: [
      { href: "/de", label: "Startseite Deutsch" },
      { href: "/de/instagram-reels-herunterladen", label: "Reels Ohne Wasserzeichen" },
      { href: "/de/instagram-story-herunterladen", label: "Instagram Story Herunterladen" },
      { href: "/de/instagram-video-herunterladen", label: "Instagram Video MP4" },
      { href: "/de/instagram-fotos-herunterladen", label: "Instagram Fotos HD" },
      { href: "/de/instagram-in-mp3-umwandeln", label: "Instagram in MP3 Umwandeln" },
      { href: "/de/instagram-profilbild-vergroessern-hd", label: "Profilbild Vergrößern HD" },
      { href: "/de/instagram-reels-auf-iphone-speichern", label: "Reels auf iPhone" },
      { href: "/de/instagram-reels-auf-android-herunterladen", label: "Reels auf Android" },
      { href: "/de/instagram-karussell-herunterladen", label: "Karussell Herunterladen" },
    ],
  },
  ru: {
    heading: "Инструменты на Русском",
    links: [
      { href: "/ru", label: "Главная Русский" },
      { href: "/ru/skachat-reels-instagram", label: "Скачать Рилс Без Водяного Знака" },
      { href: "/ru/skachat-storis-instagram", label: "Скачать Сторис" },
      { href: "/ru/skachat-video-instagram", label: "Скачать Видео MP4" },
      { href: "/ru/skachat-foto-instagram", label: "Скачать Фото HD" },
      { href: "/ru/konvertirovat-instagram-v-mp3", label: "Конвертировать в MP3" },
      { href: "/ru/skachat-avatarku-instagram-hd", label: "Скачать Аватарку в HD" },
      { href: "/ru/skachat-reels-na-ajfon", label: "Рилс на Айфон" },
      { href: "/ru/skachat-reels-na-android", label: "Рилс на Андроид" },
      { href: "/ru/skachat-karusel-instagram", label: "Скачать Карусель" },
    ],
  },
};

export function Footer() {
  const { t, locale } = useLanguage();
  const pathname = usePathname();
  const currentYear = new Date().getFullYear();

  const pathLocale = pathname ? detectPathnameLocale(pathname) : null;
  const activeLocale: HubLocale = pathLocale || (isHubLocale(locale) ? locale : "en");
  const topicGroup = LOCALIZED_TOPICS[activeLocale] || LOCALIZED_TOPICS.en;

  return (
    <footer className="bg-gray-950 text-gray-400 border-t border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 lg:gap-12">
          {/* Brand Info */}
          <div className="md:col-span-1 space-y-4">
            <Link href={activeLocale === "en" ? "/" : `/${activeLocale}`} className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] flex items-center justify-center text-white">
                <Video className="w-4 h-4 fill-white/20" />
              </div>
              <span className="font-extrabold text-xl tracking-tight text-white">
                Reelser
              </span>
            </Link>
            <p className="text-xs leading-relaxed text-gray-400">
              Fast &amp; free online Instagram media downloader. Save public Reels, Stories, Photos, and Audio in available quality without registration.
            </p>
            <div className="flex items-center gap-1.5 text-xs text-gray-400">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>100% Free &amp; No Registration</span>
            </div>
          </div>

          {/* Dedicated Tools */}
          <div>
            <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
              Instagram Tools
            </h2>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link href="/reels" className="hover:text-pink-400 transition-colors">
                  Instagram Reels Downloader
                </Link>
              </li>
              <li>
                <Link href="/story-saver" className="hover:text-pink-400 transition-colors">
                  Instagram Story Saver
                </Link>
              </li>
              <li>
                <Link href="/photo-downloader" className="hover:text-pink-400 transition-colors">
                  Instagram Photo &amp; Carousel Downloader
                </Link>
              </li>
              <li>
                <Link href="/audio-downloader" className="hover:text-pink-400 transition-colors">
                  Instagram Audio &amp; MP3 Extractor
                </Link>
              </li>
              <li>
                <Link href="/profile-downloader" className="hover:text-pink-400 transition-colors">
                  Instagram Profile Picture (DP) Downloader
                </Link>
              </li>
            </ul>
          </div>

          {/* Sister Network & Partners */}
          <div>
            <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
              Multi-Platform Network
            </h2>
            <ul className="space-y-2.5 text-xs">
              <li>
                <a
                  href="https://saveyou2be.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-pink-400 hover:text-pink-300 font-semibold transition-colors"
                >
                  <span>SaveYou2be (All-in-One Downloader)</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </li>
              <li>
                <a
                  href="https://saveyou2be.com/download-tiktok-video"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-gray-200 transition-colors"
                >
                  TikTok Video Downloader
                </a>
              </li>
              <li>
                <a
                  href="https://saveyou2be.com/download-youtube-videos"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-gray-200 transition-colors"
                >
                  YouTube to MP4 &amp; MP3 Converter
                </a>
              </li>
            </ul>
          </div>

          {/* Legal & Terms */}
          <div>
            <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
              Legal &amp; Policy
            </h2>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link href="/terms" className="hover:text-gray-200 transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-gray-200 transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/dmca" className="hover:text-gray-200 transition-colors">
                  DMCA &amp; Copyright Compliance
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Active Locale Topics Only (avoids sitewide multilingual footer link bloat) */}
        <div
          className="mt-10 pt-8 border-t border-gray-900"
          dir={topicGroup.dir}
          lang={activeLocale}
        >
          <div className={topicGroup.dir === "rtl" ? "text-center md:text-right mb-3" : "text-center md:text-left mb-3"}>
            <h3 className="text-xs font-bold uppercase tracking-wider text-pink-400">
              {topicGroup.heading}
            </h3>
          </div>
          <div className="flex flex-wrap gap-2 text-[11px]">
            {topicGroup.links.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="px-2.5 py-1 rounded-md bg-gray-900 text-gray-400 hover:text-pink-400 hover:bg-gray-800 transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>

        {/* Compact Language Hub Switcher */}
        <div className="mt-6 pt-6 border-t border-gray-900/80 flex flex-wrap items-center justify-center md:justify-start gap-2 text-[11px]">
          {LOCALE_HUB_LINKS.map((hub) => (
            <Link
              key={hub.code}
              href={hub.href}
              hrefLang={hub.code}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                hub.code === activeLocale
                  ? "bg-pink-950/60 border border-pink-800/60 text-pink-300 font-semibold"
                  : "bg-gray-900/70 text-gray-400 hover:text-white hover:bg-gray-800"
              }`}
            >
              {hub.label}
            </Link>
          ))}
        </div>

        {/* Disclaimer & Copyright */}
        <div className="mt-8 pt-8 border-t border-gray-900 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-gray-400">
          <p className="text-center md:text-left max-w-2xl">
            {t("footerDisclaimer")}
          </p>
          <p className="shrink-0">
            © {currentYear} Reelser.com. {t("footerRights")}.
          </p>
        </div>
      </div>
    </footer>
  );
}
