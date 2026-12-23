// Gemeinsames für die Browser-Tests der neuen App: Schutz vor echten Servern, Anmeldung, Barriere-Prüfung.
import { test as base, expect } from '@playwright/test';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { seed, USERS, getDoc, setDoc } from '../e2e/seed.mjs';
import { prepareOldApp } from '../e2e/fixtures.mjs';

const require = createRequire(import.meta.url);
const axeSrc = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

export const test = base.extend({
  // Schutz: Die neue App darf im Test nie mit echten Servern sprechen
  // Hinweis-Fenster „Als Entwurf gespeichert“: In den meisten Tests stört es nur den weiteren Ablauf und wird deshalb
  // von selbst bestätigt. Tests, die das Fenster prüfen, setzen test.use({ draftInfo: 'keep' }).
  draftInfo: ['dismiss', { option: true }],
  // Lesemodus: Eine abgeschlossene Beurteilung öffnet zuerst nur zum Lesen (seit 03.12.2026). Die meisten Tests wollen
  // sie ändern; für sie wird „Bearbeiten“ von selbst geklickt. Tests des Lesemodus setzen test.use({ readMode: 'keep' }).
  // Der Helfer greift nur vor Aktionen und Prüfungen an Elementen, nicht vor page.keyboard.press: Wer gleich nach dem
  // Öffnen ein Kürzel drückt, das ein Fenster öffnet (Strg K), wartet vorher auf den bearbeitbaren Bogen (N2c).
  readMode: ['unlock', { option: true }],
  guard: [async ({ page, draftInfo, readMode }, use) => {
    if (readMode === 'unlock') await page.addLocatorHandler(page.getByTestId('form-edit'), async (btn) => { await btn.click(); });
    if (draftInfo === 'dismiss') await page.addLocatorHandler(page.getByTestId('draft-info'), async (box) => { await box.getByRole('button').click(); });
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
// Erst prüfen, wenn Einblendungen fertig sind: Mitten im Einblenden ist der Kontrast noch nicht der endgültige
export const axe = async (page) => { await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})))); await page.addScriptTag({ content: axeSrc }); return page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations.map((v) => v.id + ': ' + v.nodes.length)); };

/** Öffnet die BISHERIGE App in einem eigenen Fenster und meldet an. Gibt die Seite zurück (am Ende page.context().close()). */
export async function openOldApp(browser, user) {
  const context = await browser.newContext({ baseURL: 'http://127.0.0.1:5173', bypassCSP: true, viewport: { width: 1440, height: 900 }, locale: 'de-DE' });
  const page = await context.newPage();
  const blocked = [];
  await prepareOldApp(page, blocked, []);
  await page.goto('/index.html');
  await expect.poll(() => page.evaluate(() => window.__EMULATOR_CONNECTED__ === true), { timeout: 15000 }).toBe(true);
  await page.getByText('Team-Übersicht', { exact: true }).first().click();
  await page.locator('input[type="email"]').fill(user.email);
  await page.locator('input[type="password"]').first().fill(user.password);
  await page.locator('form button[type="submit"]').click();
  await expect(page.getByTestId('user-card')).toBeVisible({ timeout: 15000 });
  page.__blocked = blocked;
  return page;
}
export const oldMemberRow = (page, name) => page.getByRole('row').filter({ hasText: name });

// Unterlagen aus dem Emulator als einfache Objekte lesen und ändern
const plain = (v) => { const [k, x] = Object.entries(v)[0]; return k === 'mapValue' ? Object.fromEntries(Object.entries(x.fields || {}).map(([a, b]) => [a, plain(b)])) : k === 'arrayValue' ? (x.values || []).map(plain) : k === 'nullValue' ? null : k === 'integerValue' || k === 'doubleValue' ? Number(x) : x; };
export const readDoc = async (path) => { const d = await getDoc(path); return d && d.fields ? Object.fromEntries(Object.entries(d.fields).map(([k, v]) => [k, plain(v)])) : null; };
export const patchDoc = async (path, changes) => setDoc(path, { ...(await readDoc(path)), ...changes });
// Regel-Stand des Laufs: ohne NW_RULES die eingespielte Stufe 1b, '1c', '2' (Standard von npm run test:web) oder '2b'.
// Für Kommentare und Zugangs-Links kommt die Datenbank-Regel erst mit Stufe 2; bis dahin blendet die App sie still aus.
export const erstAbStufe2 = (was) => test.skip(!['2', '2b'].includes(process.env.NW_RULES), `Erst ab Regel-Stufe 2: ${was}`);
export { expect, seed, USERS };
