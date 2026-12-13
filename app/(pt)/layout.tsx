import type { Metadata, Viewport } from "next";
import { RootShell } from "@/components/RootShell";
import { rootMetadata, rootViewport } from "@/lib/rootMetadata";

export const viewport: Viewport = rootViewport;
export const metadata: Metadata = rootMetadata;

export default function LocaleRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <RootShell lang="pt" dir="ltr">
      {children}
    </RootShell>
  );
}