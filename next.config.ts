import type { NextConfig } from "next";
import { validateEnv } from "./src/lib/env";

// dev, build, dan typecheck (next typegen) gagal bila env wajib kurang (ARCHITECTURE §6)
validateEnv();

const nextConfig: NextConfig = {
  // AGENTS.md ditulis manual; cegah next dev menyisipkan blok aturan bawaan
  agentRules: false,
  // indikator dev (kiri bawah) menutupi menu "tulis" di navigasi bawah; overlay error tetap tampil
  devIndicators: false,
  // service worker selalu diperiksa ulang supaya versi baru cepat terpasang (PWA)
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
    ];
  },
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
