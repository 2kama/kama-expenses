import { spawnSync } from "node:child_process";
import type { NextConfig } from "next";

const stamp = spawnSync(process.execPath, ["scripts/stamp-service-worker.mjs"], {
  stdio: "inherit",
});

if (stamp.status !== 0) {
  throw new Error("Could not stamp the service worker.");
}

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          {
            key: "Service-Worker-Allowed",
            value: "/",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
