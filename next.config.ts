import type { NextConfig } from "next";
import { validateEnv } from "./src/lib/env";

// dev, build, dan typecheck (next typegen) gagal bila env wajib kurang (ARCHITECTURE §6)
validateEnv();

const nextConfig: NextConfig = {
  // AGENTS.md ditulis manual; cegah next dev menyisipkan blok aturan bawaan
  agentRules: false,
  // indikator dev (kiri bawah) menutupi menu "tulis" di navigasi bawah; overlay error tetap tampil
  devIndicators: false,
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
