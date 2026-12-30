import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { REELSER_PSEO_PAGES } from "@/lib/pseo-data";
import { buildHreflangMap } from "@/lib/localeRoutes";
import { EN_KEPT_PSEO_SLUGS } from "@/lib/seoConsolidation";
import { HeroSection } from "@/components/HeroSection";
import { PseoContent } from "@/components/PseoContent";

interface PageProps {
  params: Promise<{ slug: string }>;
}

const CATEGORY_HUBS: Record<string, { label: string; path: string }> = {
  reels: { label: "Reels Downloader Hub", path: "/reels" },
  story: { label: "Story Saver Hub", path: "/story-saver" },
  photo: { label: "Photo & Carousel Hub", path: "/instagram-photo-download" },
  audio: { label: "Audio & MP3 Hub", path: "/audio-downloader" },
  profile: { label: "Profile & DP Hub", path: "/instagram-dp-download" },
};

export async function generateStaticParams() {
  // Phase 1: merged English slugs 301 in next.config.ts and are not built.
  return Object.keys(REELSER_PSEO_PAGES)
    .filter((slug) => EN_KEPT_PSEO_SLUGS.has(slug))
    .map((slug) => ({
      slug,
    }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const config = REELSER_PSEO_PAGES[slug];

  if (!config) {
    return {
      title: "Page Not Found",
    };
  }

  const url = `https://reelser.com/${slug}`;
  const ogImage = { url: "/opengraph-image", width: 1200, height: 630, alt: config.metaTitle };

  return {
    title: {
      absolute: config.metaTitle,
    },
    description: config.metaDescription,
    keywords: config.keywords,
    alternates: {
      canonical: url,
      languages: buildHreflangMap(slug),
    },
    openGraph: {
      title: config.metaTitle,
      description: config.metaDescription,
      url,
      siteName: "Reelser",
      locale: "en_US",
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

export default async function PseoPage({ params }: PageProps) {
  const { slug } = await params;
  const config = REELSER_PSEO_PAGES[slug];

  if (!config) {
    notFound();
  }

  const hub = CATEGORY_HUBS[config.category] || CATEGORY_HUBS.reels;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `https://reelser.com/${slug}#webpage`,
        url: `https://reelser.com/${slug}`,
        name: config.metaTitle,
        description: config.metaDescription,
        breadcrumb: {
          "@id": `https://reelser.com/${slug}#breadcrumb`,
        },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `https://reelser.com/${slug}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: "https://reelser.com",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: hub.label,
            item: `https://reelser.com${hub.path}`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: config.h1,
            item: `https://reelser.com/${slug}`,
          },
        ],
      },
      {
        "@type": "WebApplication",
        "@id": `https://reelser.com/${slug}#app`,
        name: config.h1,
        url: `https://reelser.com/${slug}`,
        applicationCategory: "MultimediaApplication",
        operatingSystem: "All (iOS, Android, Windows, macOS, Linux)",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
      },
      {
        "@type": "HowTo",
        "@id": `https://reelser.com/${slug}#howto`,
        name: config.howToTitle,
        step: config.howToSteps.map((step, idx) => ({
          "@type": "HowToStep",
          position: idx + 1,
          name: step.title,
          text: step.desc,
        })),
      },
      {
        "@type": "FAQPage",
        "@id": `https://reelser.com/${slug}#faq`,
        mainEntity: config.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.a,
          },
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HeroSection
        initialTab={config.category}
        customTitle={config.h1}
        customDescription={config.metaDescription}
      />
      <PseoContent config={config} />
    </>
  );
}
