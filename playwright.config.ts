import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3457);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false, // tests share one in-memory demo store
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  timeout: 45_000,
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: Boolean(process.env.E2E_PORT), // never reuse an unknown server,
    timeout: 120_000,
    env: { ATA_DEMO_PERSIST: "false", ATA_E2E: "1", SESSION_SECRET: "e2e-secret" },
  },
});
