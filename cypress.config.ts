import { defineConfig } from "cypress";

/**
 * End-to-end tests against the built app (`npm run preview`, port 4173) and a real API in mock mode on
 * port 8000, which the preview server proxies under /api. How to run them: cypress/README.md.
 */
export default defineConfig({
  e2e: {
    baseUrl: "http://localhost:4173",
    supportFile: "cypress/support/e2e.ts",
  },
  // One retry in headless runs only, so a flaky test still shows up as a failure while writing it.
  retries: { runMode: 1, openMode: 0 },
  video: false,
});
