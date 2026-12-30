import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  turbopack: { root: process.cwd() },
  serverExternalPackages: ["ffmpeg-static"],
  poweredByHeader: false,
  compress: true,
  images: {
    // Remote media is served exclusively through validated server-issued tickets.
    remotePatterns: [],
  },
  async redirects() {
    return [
      // SEO consolidation phase 1 (2026-12-30): merged English synonym
      // pages and old 404 URLs -> kept destination page per intent.
      // Old 404 URLs end with a trailing slash in Search Console; Next.js
      // normalizes that slash first (308), then these rules apply (308).
      { source: "/instagram-reels-download", destination: "/reels", permanent: true },
      { source: "/download-instagram-reels", destination: "/reels", permanent: true },
      { source: "/reels-downloader", destination: "/reels", permanent: true },
      { source: "/save-instagram-reels", destination: "/reels", permanent: true },
      { source: "/instagram-reels-video-download", destination: "/reels", permanent: true },
      { source: "/instagram-reels-without-watermark", destination: "/reels", permanent: true },
      { source: "/instagram-reels-download-online", destination: "/reels", permanent: true },
      { source: "/reels-download-hd", destination: "/reels", permanent: true },
      { source: "/download-reels-by-link", destination: "/reels", permanent: true },
      { source: "/instagram-video-download", destination: "/reels", permanent: true },
      { source: "/download-instagram-video", destination: "/reels", permanent: true },
      { source: "/instagram-video-downloader", destination: "/reels", permanent: true },
      { source: "/save-instagram-video", destination: "/reels", permanent: true },
      { source: "/instagram-video-download-hd", destination: "/reels", permanent: true },
      { source: "/instagram-video-without-watermark", destination: "/reels", permanent: true },
      { source: "/instagram-to-mp4", destination: "/reels", permanent: true },
      { source: "/download-instagram-video-by-link", destination: "/reels", permanent: true },
      { source: "/saveinsta-alternative", destination: "/reels", permanent: true },
      { source: "/ssinstagram-alternative", destination: "/reels", permanent: true },
      { source: "/snapinsta-alternative", destination: "/reels", permanent: true },
      { source: "/snaptik-instagram", destination: "/reels", permanent: true },
      { source: "/fastsave-instagram", destination: "/reels", permanent: true },
      { source: "/indown-alternative", destination: "/reels", permanent: true },
      { source: "/instagram-story-download", destination: "/story-saver", permanent: true },
      { source: "/instagram-highlights-download", destination: "/story-saver", permanent: true },
      { source: "/anonymous-instagram-story-viewer", destination: "/storiesig-viewer", permanent: true },
      { source: "/photo-downloader", destination: "/instagram-photo-download", permanent: true },
      { source: "/download-instagram-post", destination: "/instagram-photo-download", permanent: true },
      { source: "/instagram-carousel-download", destination: "/instagram-photo-download", permanent: true },
      { source: "/instagram-audio-download", destination: "/audio-downloader", permanent: true },
      { source: "/instagram-reels-song-download", destination: "/audio-downloader", permanent: true },
      { source: "/profile-downloader", destination: "/instagram-dp-download", permanent: true },
      { source: "/instagram-profile-picture-viewer", destination: "/instagram-dp-download", permanent: true },
      { source: "/video-downloader", destination: "/reels", permanent: true },
      { source: "/pt/baixador-de-videos", destination: "/pt/baixar-reels-instagram", permanent: true },
      { source: "/es/descargador-de-videos", destination: "/es/descargar-reels-instagram", permanent: true },
      { source: "/ig-video-downloader", destination: "/reels", permanent: true },
      { source: "/download-ig-stories", destination: "/story-saver", permanent: true },
      { source: "/instagram-reels-downloader", destination: "/reels", permanent: true },
      { source: "/favicon.ico", destination: "/icon.svg", permanent: true },
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "www.reelser.com",
          },
        ],
        destination: "https://reelser.com/:path*",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains; preload" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://tagmanager.google.com https://www.google-analytics.com https://pagead2.googlesyndication.com https://fundingchoicesmessages.google.com https://adservice.google.com https://partner.googleadservices.com https://tpc.googlesyndication.com; style-src 'self' 'unsafe-inline' fonts.googleapis.com https://tagmanager.google.com; font-src 'self' fonts.gstatic.com; img-src 'self' data: https: blob:; media-src 'self' https: blob:; connect-src 'self' https:; frame-src 'self' https:; object-src 'none'; base-uri 'self'; form-action 'self'",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
