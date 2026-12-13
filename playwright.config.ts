import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
if (existsSync(".env")) process.loadEnvFile(".env");
export default defineConfig({
  testDir: "tests",
  timeout: 120000,
  expect: { timeout: 15000 },
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:3187",
    channel: process.env.PW_CHANNEL || undefined,
  },
  webServer: {
    command: "npm run start -- -p 3187 -H 127.0.0.1",
    url: "http://127.0.0.1:3187/login",
    reuseExistingServer: true,
  },
});
