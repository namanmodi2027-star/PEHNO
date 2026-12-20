import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // We keep Next.js's classic (simpler) caching model: pages always show fresh data.
  experimental: {
    serverActions: {
      // Photos + short videos are uploaded through Server Actions locally.
      // (On AWS we'll switch to direct-to-S3 uploads, so this limit won't matter there.)
      bodySizeLimit: "60mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
