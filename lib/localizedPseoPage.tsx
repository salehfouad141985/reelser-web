import type { Metadata } from "next";
import { notFound } from "next/navigation";
import React from "react";
import { buildHreflangMap, type HubLocale } from "@/lib/localeRoutes";
import { HeroSection } from "@/components/HeroSection";
import { PseoArabicContent } from "@/components/PseoArabicContent";
import { PseoSpanishContent } from "@/components/PseoSpanishContent";
import { PseoPortugueseContent } from "@/components/PseoPortugueseContent";
import { PseoFrenchContent } from "@/components/PseoFrenchContent";
import { PseoTurkishContent } from "@/components/PseoTurkishContent";
import { PseoIndonesianContent } from "@/components/PseoIndonesianContent";
import { PseoGermanContent } from "@/components/PseoGermanContent";
import { PseoRussianContent } from "@/components/PseoRussianContent";
import { REELSER_AR_PSEO_PAGES, type ArabicPseoPageConfig } from "@/lib/pseo-ar-data";
import { REELSER_ES_PSEO_PAGES, type SpanishPseoPageConfig } from "@/lib/pseo-es-data";
import { REELSER_PT_PSEO_PAGES, type PortuguesePseoPageConfig } from "@/lib/pseo-pt-data";
import { REELSER_FR_PSEO_PAGES, type FrenchPseoPageConfig } from "@/lib/pseo-fr-data";
import { REELSER_TR_PSEO_PAGES, type TurkishPseoPageConfig } from "@/lib/pseo-tr-data";
import { REELSER_ID_PSEO_PAGES, type IndonesianPseoPageConfig } from "@/lib/pseo-id-data";
import { REELSER_DE_PSEO_PAGES, type DePseoPageConfig } from "@/lib/pseo-de-data";
import { REELSER_RU_PSEO_PAGES, type RuPseoPageConfig } from "@/lib/pseo-ru-data";

export type NonEnHubLocale = Exclude<HubLocale, "en">;

type LocalizedConfig =
  | ArabicPseoPageConfig
  | SpanishPseoPageConfig
  | PortuguesePseoPageConfig
  | FrenchPseoPageConfig
  | TurkishPseoPageConfig
  | IndonesianPseoPageConfig
  | DePseoPageConfig
  | RuPseoPageConfig;

interface LocaleSpec {
  pages: Record<string, LocalizedConfig>;
  ogLocale: string;
  notFoundTitle: string;
  homeBreadcrumbName: string;
  dir?: "rtl";
}

const LOCALE_SPECS: Record<NonEnHubLocale, LocaleSpec> = {
  ar: {
    pages: REELSER_AR_PSEO_PAGES,
    ogLocale: "ar_SA",
    notFoundTitle: "الصفحة غير موجودة",
    homeBreadcrumbName: "الرئيسية (العربية)",
    dir: "rtl",
  },
  es: {
    pages: REELSER_ES_PSEO_PAGES,
    ogLocale: "es_ES",
    notFoundTitle: "Página no encontrada",
    homeBreadcrumbName: "Inicio (Español)",
  },
  pt: {
    pages: REELSER_PT_PSEO_PAGES,
    ogLocale: "pt_BR",
    notFoundTitle: "Página não encontrada",
    homeBreadcrumbName: "Início (Português)",
  },
  fr: {
    pages: REELSER_FR_PSEO_PAGES,
    ogLocale: "fr_FR",
    notFoundTitle: "Page introuvable",
    homeBreadcrumbName: "Accueil (Français)",
  },
  tr: {
    pages: REELSER_TR_PSEO_PAGES,
    ogLocale: "tr_TR",
    notFoundTitle: "Sayfa bulunamadı",
    homeBreadcrumbName: "Ana Sayfa (Türkçe)",
  },
  id: {
    pages: REELSER_ID_PSEO_PAGES,
    ogLocale: "id_ID",
    notFoundTitle: "Halaman tidak ditemukan",
    homeBreadcrumbName: "Beranda (Indonesia)",
  },
  de: {
    pages: REELSER_DE_PSEO_PAGES,
    ogLocale: "de_DE",
    notFoundTitle: "Seite nicht gefunden",
    homeBreadcrumbName: "Startseite (Deutsch)",
  },
  ru: {
    pages: REELSER_RU_PSEO_PAGES,
    ogLocale: "ru_RU",
    notFoundTitle: "Страница не найдена",
    homeBreadcrumbName: "Главная (Русский)",
  },
};

export function getLocalizedStaticParams(locale: NonEnHubLocale) {
  return Object.keys(LOCALE_SPECS[locale].pages).map((slug) => ({ slug }));
}

export function buildLocalizedPseoMetadata(locale: NonEnHubLocale, slug: string): Metadata {
  const spec = LOCALE_SPECS[locale];
  const config = spec.pages[slug];
  if (!config) return { title: spec.notFoundTitle };

  const url = `https://reelser.com/${locale}/${slug}`;
  const ogImage = { url: "/opengraph-image", width: 1200, height: 630, alt: config.metaTitle };

  return {
    title: { absolute: config.metaTitle },
    description: config.metaDescription,
    keywords: config.keywords,
    alternates: {
      canonical: url,
      languages: buildHreflangMap(slug, locale),
    },
    openGraph: {
      title: config.metaTitle,
      description: config.metaDescription,
      url,
      siteName: "Reelser",
      locale: spec.ogLocale,
      type: "website",
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title: config.metaTitle,
      description: config.metaDescription,
      images: ["/opengraph-image"],
    },
  };
}

function renderLocalizedContent(locale: NonEnHubLocale, config: LocalizedConfig) {
  switch (locale) {
    case "ar":
      return <PseoArabicContent config={config as ArabicPseoPageConfig} />;
    case "es":
      return <PseoSpanishContent config={config as SpanishPseoPageConfig} />;
    case "pt":
      return <PseoPortugueseContent config={config as PortuguesePseoPageConfig} />;
    case "fr":
      return <PseoFrenchContent config={config as FrenchPseoPageConfig} />;
    case "tr":
      return <PseoTurkishContent config={config as TurkishPseoPageConfig} />;
    case "id":
      return <PseoIndonesianContent config={config as IndonesianPseoPageConfig} />;
    case "de":
      return <PseoGermanContent config={config as DePseoPageConfig} />;
    case "ru":
      return <PseoRussianContent config={config as RuPseoPageConfig} />;
  }
}

export function LocalizedPseoPageView({ locale, slug }: { locale: NonEnHubLocale; slug: string }) {
  const spec = LOCALE_SPECS[locale];
  const config = spec.pages[slug];
  if (!config) notFound();

  const howToName = "howToTitle" in config ? config.howToTitle : config.stepsTitle;
  const howToSteps =
    "howToSteps" in config
      ? config.howToSteps.map((step, idx) => ({
          "@type": "HowToStep",
          position: idx + 1,
          name: step.title,
          text: step.desc,
        }))
      : config.steps.map((step, idx) => ({
          "@type": "HowToStep",
          position: idx + 1,
          name: step.title,
          text: step.description,
        }));

  const faqEntities = config.faqs.map((faq) =>
    "q" in faq
      ? { "@type": "Question", name: faq.q, acceptedAnswer: { "@type": "Answer", text: faq.a } }
      : { "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } }
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `https://reelser.com/${locale}/${slug}#webpage`,
        url: `https://reelser.com/${locale}/${slug}`,
        inLanguage: locale,
        name: config.metaTitle,
        description: config.metaDescription,
        breadcrumb: { "@id": `https://reelser.com/${locale}/${slug}#breadcrumb` },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `https://reelser.com/${locale}/${slug}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: spec.homeBreadcrumbName,
            item: `https://reelser.com/${locale}`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: config.h1,
            item: `https://reelser.com/${locale}/${slug}`,
          },
        ],
      },
      {
        "@type": "WebApplication",
        "@id": `https://reelser.com/${locale}/${slug}#app`,
        name: config.h1,
        url: `https://reelser.com/${locale}/${slug}`,
        inLanguage: locale,
        applicationCategory: "MultimediaApplication",
        operatingSystem: "All (iOS, Android, Windows, macOS, Linux)",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
      {
        "@type": "HowTo",
        "@id": `https://reelser.com/${locale}/${slug}#howto`,
        inLanguage: locale,
        name: howToName,
        step: howToSteps,
      },
      {
        "@type": "FAQPage",
        "@id": `https://reelser.com/${locale}/${slug}#faq`,
        inLanguage: locale,
        mainEntity: faqEntities,
      },
    ],
  };

  return (
    <div dir={spec.dir} lang={locale}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HeroSection
        initialTab={config.category}
        customTitle={config.h1}
        customDescription={config.metaDescription}
      />
      {renderLocalizedContent(locale, config)}
    </div>
  );
}
