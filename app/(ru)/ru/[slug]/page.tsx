import type { Metadata } from "next";
import {
  buildLocalizedPseoMetadata,
  getLocalizedStaticParams,
  LocalizedPseoPageView,
} from "@/lib/localizedPseoPage";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return getLocalizedStaticParams("ru");
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  return buildLocalizedPseoMetadata("ru", slug);
}

export default async function LocalizedPseoPage({ params }: PageProps) {
  const { slug } = await params;
  return <LocalizedPseoPageView locale="ru" slug={slug} />;
}