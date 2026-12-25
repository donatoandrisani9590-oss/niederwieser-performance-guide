import { defineConfig } from '@playwright/test';

// Browser-Tests der NEUEN App (Ordner ../web). Gleicher Emulator und gleiche Testdaten wie bei der bisherigen App.
// Aufruf: npm run test:web  (startet Emulator, baut die App und testet sie)
export default defineConfig({
  testDir: './audit',
  testMatch: /.*\.spec\.mjs/,
  workers: 1, // ein gemeinsamer Emulator-Datenstand
  fullyParallel: false,
  retries: 0,
  timeout: 900_000,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:5174',
    actionTimeout: 7000,
    viewport: { width: 1440, height: 900 },
    locale: 'de-DE',
    launchOptions: { executablePath: process.env.PW_CHROMIUM || undefined },
  },
  webServer: [
    {
      // Ohne NEXT_PUBLIC_NW_BACKEND=live verbindet sich die App nur mit dem Emulator
      command: 'cd ../web && npm run build && npx next start -H 127.0.0.1 -p 5174',
      url: 'http://127.0.0.1:5174/anmelden',
      reuseExistingServer: true,
      timeout: 240_000,
    },
    {
      // Die bisherige App: Tests prüfen, dass eine Unterlage aus der neuen App dort richtig erscheint (und umgekehrt)
      command: 'python3 -m http.server 5173 --bind 127.0.0.1 --directory ..',
      url: 'http://127.0.0.1:5173/index.html',
      reuseExistingServer: true,
    },
  ],
});
