import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Reelser - Instagram Reels, Story, Photo & MP3 Downloader",
    short_name: "Reelser",
    description:
      "Fast, free online downloader for public Instagram Reels, Stories, Highlights, Carousel Photos, Profile Pictures (DP), and MP3 Audio.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#833ab4",
    orientation: "portrait-primary",
    categories: ["utilities", "multimedia", "photo", "video"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
    share_target: {
      action: "/",
      method: "GET",
      enctype: "application/x-www-form-urlencoded",
      params: {
        title: "title",
        text: "text",
        url: "url",
      },
    },
  };
}
