// Neue App, Etappe 0 (Fundament): Anmeldung, Hülle, Startseite, Erklärseite. Plan: docs/konzept/NEXT-APP-PLAN.md.
// Nur Emulator und Testdaten; Anfragen an echte Firebase-Server werden abgebrochen und gezählt.
import { test as base, expect } from '@playwright/test';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { seed, USERS } from '../e2e/seed.mjs';

const require = createRequire(import.meta.url);
const axeSrc = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

const test = base.extend({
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

const nav = (page) => page.getByRole('navigation', { name: 'Hauptnavigation' });
const crumbs = (page) => page.getByTestId('crumbs');
async function login(page, user) {
  await page.goto('/anmelden');
  await page.getByLabel('E-Mail-Adresse').fill(user.email);
  await page.getByLabel('Passwort').fill(user.password);
  await page.getByRole('button', { name: 'Anmelden' }).click();
  // Startseite steht (die Konto-Karte ist am Handy im Menü eingeklappt, deshalb die Begrüßung)
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toContainText('Hallo', { timeout: 15000 });
}
const axe = async (page) => { await page.addScriptTag({ content: axeSrc }); return page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations.map((v) => v.id + ': ' + v.nodes.length)); };

test.beforeEach(async () => { await seed(); });

test('Ohne Anmeldung führt jede Seite zur Anmeldung; die Seite ist benannt und barrierearm', async ({ page, guard }) => {
  await page.goto('/team');
  await expect(page).toHaveURL(/\/anmelden$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anmelden');
  await expect(page).toHaveTitle('Anmelden · Performance Manager · Niederwieser');
  await expect(page.getByText('Testdaten').first()).toBeVisible(); // sichtbar, dass dies kein Echtbetrieb ist
  expect(await axe(page)).toEqual([]);
  expect(guard.errors).toEqual([]);
});

test('Anmeldung: klare Meldungen bei fremder Adresse, falschem Passwort und „Passwort vergessen“', async ({ page }) => {
  await page.goto('/anmelden');
  await page.getByLabel('E-Mail-Adresse').fill('jemand@example.com');
  await page.getByLabel('Passwort').fill('egal-1234');
  await page.getByRole('button', { name: 'Anmelden' }).click();
  await expect(page.locator('#login-error')).toContainText('Firmen-Adresse');
  await page.getByLabel('E-Mail-Adresse').fill(USERS.managerA.email);
  await page.getByLabel('Passwort').fill('falsch-falsch');
  await page.getByRole('button', { name: 'Anmelden' }).click();
  await expect(page.locator('#login-error')).toContainText('E-Mail-Adresse oder Passwort stimmt nicht');
  await expect(page).toHaveURL(/\/anmelden$/);
  await page.getByRole('button', { name: 'Passwort vergessen?' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Link an' })).toContainText(`Link an ${USERS.managerA.email}`);
});

test('Führungskraft: Startseite mit Begrüßung, Jahreskreis und nur den eigenen Bereichen', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hallo Anna');
  await expect(page).toHaveTitle('Start · Performance Manager · Niederwieser');
  await expect(nav(page).getByRole('link')).toHaveText(['Start', 'Mein Bereich', 'Mein Team', 'Wissen']);
  await expect(nav(page).locator('[aria-current="page"]')).toHaveText('Start');
  await expect(page.getByTestId('user-card')).toContainText('Anna Testleiterin');
  await expect(page.getByTestId('user-card')).toContainText('Führungskraft');
  const cycle = page.getByTestId('year-cycle').getByRole('listitem');
  await expect(cycle).toHaveCount(5);
  await expect(page.getByTestId('year-cycle').locator('[aria-current="step"]')).toHaveCount(1);
  await expect(page.locator('h1:visible')).toHaveCount(1);
  expect(await axe(page)).toEqual([]);
  expect(guard.errors).toEqual([]);
});

test('HR sieht zusätzlich HR und Gehaltsrunde; Bereiche im Umzug sagen ehrlich, wann sie kommen', async ({ page }) => {
  await login(page, USERS.hr);
  await expect(nav(page).getByRole('link')).toHaveText(['Start', 'Mein Bereich', 'Mein Team', 'HR', 'Gehaltsrunde', 'Wissen']);
  await expect(page.getByTestId('user-card')).toContainText('HR');
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await expect(page).toHaveURL(/\/hr$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('HR');
  await expect(page.getByText('Dieser Bereich zieht gerade um').filter({ visible: true })).toHaveCount(1);
  // Das Framework hält die vorige Seite unsichtbar bereit; deshalb nur Sichtbares prüfen
  await expect(page.getByText('Geplant für Etappe 3').filter({ visible: true })).toHaveCount(1);
  await expect(nav(page).locator('[aria-current="page"]')).toHaveText('HR');
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Hallo');
});

test('Erklärseite „So entsteht dein GPS“: Wegweiser, markierter Menüpunkt, die Rechnung reagiert sofort', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await nav(page).getByRole('link', { name: 'Wissen' }).click();
  await page.locator('main a[href="/wissen/gps"]').filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/wissen\/gps$/);
  await expect(crumbs(page)).toHaveText(/Wissen\s*So entsteht dein GPS/);
  await expect(nav(page).locator('[aria-current="page"]')).toHaveText('Wissen');
  await expect(page).toHaveTitle('So entsteht dein GPS · Performance Manager · Niederwieser');
  // Vorbelegung: 60 % bei 115 % (Stufe 4), 40 % bei 95 % (Stufe 3) → WAS 3,60; Kompetenzen 3,60 → GPS 3,60
  await expect(page.getByTestId('gps-level-0')).toHaveText('4');
  await expect(page.getByTestId('gps-level-1')).toHaveText('3');
  await expect(page.getByTestId('gps-was')).toHaveText('3,60');
  await expect(page.getByTestId('gps-result')).toHaveText('3,60');
  // Zielerreichung auf 131 %: Stufe 5, WAS 4,20, GPS 3,90
  await page.getByLabel('Ziel 1: Zielerreichung in %').fill('131');
  await expect(page.getByTestId('gps-level-0')).toHaveText('5');
  await expect(page.getByTestId('gps-result')).toHaveText('3,90');
  await expect(page.getByTestId('gps-formula')).toContainText('0,5 × 4,20 + 0,5 × 3,60 = 3,90');
  // Mit Führungsverantwortung zählen die Führungskompetenzen mit
  await page.getByText('Mit Führungsverantwortung').click();
  await expect(page.getByTestId('gps-formula')).toContainText('0,5 × 4,20 + 0,25 × 3,60 + 0,25 × 3,40 = 3,85');
  // Gewichte ungleich 100 %: Hinweis statt stillem Fehler
  await page.getByLabel('Ziel 1: Gewichtung in %').fill('50');
  await expect(page.getByRole('status').filter({ hasText: 'Die Gewichtungen ergeben 90 %' })).toBeVisible();
  await crumbs(page).getByRole('link', { name: 'Wissen' }).click();
  await expect(page).toHaveURL(/\/wissen$/);
  expect(await axe(page)).toEqual([]);
  expect(guard.errors).toEqual([]);
});

test('Handy: Menü als Schublade, Esc schließt; Abmelden führt zur Anmeldung', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, USERS.managerA);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  await page.getByRole('button', { name: 'Menü öffnen' }).click();
  const drawer = page.getByRole('dialog', { name: 'Hauptnavigation' });
  await expect(drawer).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(drawer).toHaveCount(0);
  await page.getByRole('button', { name: 'Menü öffnen' }).click();
  await drawer.getByRole('link', { name: 'Mein Team' }).click();
  await expect(page).toHaveURL(/\/team$/);
  await expect(drawer).toHaveCount(0);
  await page.getByRole('button', { name: 'Menü öffnen' }).click();
  await drawer.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);
});
