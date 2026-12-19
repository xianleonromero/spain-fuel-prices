import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Only the Docker build sets BUILD_STANDALONE: it writes a self-contained server to .next/standalone,
  // which is all the image needs. Locally and on Vercel the normal output is used.
  output: process.env.BUILD_STANDALONE === "1" ? "standalone" : undefined,
  cacheComponents: true,
  partialPrefetching: true,
  agentRules: false,
  experimental: {
    agentUpgrade: false,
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