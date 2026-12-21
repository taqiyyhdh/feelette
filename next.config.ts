import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // AGENTS.md ditulis manual; cegah next dev menyisipkan blok aturan bawaan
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
