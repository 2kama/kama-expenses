import type { MetadataRoute } from "next";
import { appName } from "@/lib/page-title";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: appName,
    short_name: "Kama",
    description: "Household income and expense tracker.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#121417",
    theme_color: "#121417",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
