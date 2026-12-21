import { defineConfig } from '@playwright/test';

// Browser-Tests der NEUEN App (Ordner ../web). Gleicher Emulator und gleiche Testdaten wie bei der bisherigen App.
// Aufruf: npm run test:web  (startet Emulator, baut die App und testet sie)
export default defineConfig({
  testDir: './web',
  testMatch: /.*\.spec\.mjs/,
  workers: 1, // ein gemeinsamer Emulator-Datenstand
  fullyParallel: false,
  retries: 0,
  timeout: 60_000,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:5174',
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
      // KI-Assistent im Test: Server-Schalter an, Pilotgruppe = nur die Test-Führungskraft Anna, Anthropic ist der
      // nachgebildete Server unten (kein echter Schlüssel, kein echter Aufruf). Die Knöpfe erscheinen trotzdem nur
      // in Tests, die den Browser-Schalter nw_web_ki setzen.
      env: { NW_KI: 'on', NW_KI_PILOT: 'test.fk.anna@niederwiesergroup.com,test.ma.david@niederwiesergroup.com,d.andrisani@niederwiesergroup.com', ANTHROPIC_API_KEY: 'test-kein-echter-schluessel', ANTHROPIC_BASE_URL: 'http://127.0.0.1:5175' },
    },
    {
      command: 'node web/ki-mock.mjs',
      url: 'http://127.0.0.1:5175/health',
      reuseExistingServer: true,
    },
    {
      // Die bisherige App: Tests prüfen, dass eine Unterlage aus der neuen App dort richtig erscheint (und umgekehrt)
      command: 'python3 -m http.server 5173 --bind 127.0.0.1 --directory ..',
      url: 'http://127.0.0.1:5173/index.html',
      reuseExistingServer: true,
    },
  ],
});
