// Gemeinsames für die Browser-Tests der neuen App: Schutz vor echten Servern, Anmeldung, Barriere-Prüfung.
import { test as base, expect } from '@playwright/test';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { seed, USERS } from '../e2e/seed.mjs';

const require = createRequire(import.meta.url);
const axeSrc = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

export const test = base.extend({
  // Schutz: Die neue App darf im Test nie mit echten Servern sprechen
  guard: [async ({ page }, use) => {
    const real = [], errors = [];
    // nach Rechnername, nicht nach Adresse: Der Emulator führt „googleapis.com“ im Pfad
    await page.route((url) => /(^|\.)(googleapis\.com|firebaseio\.com|firebaseapp\.com|firebasestorage\.app)$/.test(url.hostname), (r) => { real.push(r.request().url()); return r.abort(); });
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|auth\/|400 \(Bad Request\)/.test(m.text())) errors.push(m.text()); });
    await use({ real, errors });
    expect(real, 'Anfragen an echte Firebase-Server').toEqual([]);
  }, { auto: true }],
});

export const nav = (page) => page.getByRole('navigation', { name: 'Hauptnavigation' });
export const crumbs = (page) => page.getByTestId('crumbs');
export async function login(page, user) {
  await page.goto('/anmelden');
  await page.getByLabel('E-Mail-Adresse').fill(user.email);
  await page.getByLabel('Passwort').fill(user.password);
  await page.getByRole('button', { name: 'Anmelden' }).click();
  // Startseite steht (die Konto-Karte ist am Handy im Menü eingeklappt, deshalb die Begrüßung)
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toContainText('Hallo', { timeout: 15000 });
}
export const axe = async (page) => { await page.addScriptTag({ content: axeSrc }); return page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations.map((v) => v.id + ': ' + v.nodes.length)); };
export { expect, seed, USERS };
