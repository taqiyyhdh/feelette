import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// proses test butuh env yang sama dengan dev server (helper login e2e); di CI env dari secret
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const baseURL = "http://localhost:3000";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      // feelette mobile-first: semua E2E dijalankan di ukuran layar HP
      name: "mobile",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: {
    command: "npm run dev",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // demo.spec.ts butuh tombol "coba demo"; env proses mengalahkan nilai di .env.local.
    // server yang dipakai ulang (npm run dev sendiri) harus memakai DEMO_ENABLED=true juga
    env: { DEMO_ENABLED: "true" },
  },
});
