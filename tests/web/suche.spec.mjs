// Neue App, Ausbau: Suche über die ganze App (Strg K). Seiten, Personen, Fachbegriffe. Nur lesen.
import { test, expect, seed, USERS, login, axe } from './helpers.mjs';
import { YEAR } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
const results = (page) => page.getByTestId('search-results').getByRole('option');
// Direkt nach dem Anmelden kann das Kürzel einen Augenblick vor seiner Anmeldung gedrückt werden: drücken, bis der Dialog steht
const openByKey = async (page) => {
  await expect(async () => {
    await page.keyboard.press('Control+k');
    await expect(page.getByRole('dialog', { name: 'Suchen' })).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 10000 });
};

test('Führungskraft: Strg K findet Seiten, eigene Mitarbeiter und Begriffe; Tastatur wählt und öffnet', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await openByKey(page);
  const dialog = page.getByRole('dialog', { name: 'Suchen' });
  const input = dialog.getByRole('combobox', { name: 'Person, Seite oder Begriff' });
  await expect(input).toBeFocused();
  // ohne Eingabe: die Seiten des Kontos, keine HR-Seiten
  await expect(results(page).first()).toContainText('Start');
  // (seit die Liste länger ist, kann „HR“ in einem Erklärtext vorkommen: geprüft wird die Bezeichnung)
  await expect(page.getByTestId('search-results').getByRole('option', { name: /^(HR|Benutzer|Protokoll|Papierkorb|Gehaltsrunde)/ })).toHaveCount(0);
  expect(await axe(page)).toEqual([]);

  // Person zuerst, darunter ihre Unterlagen als direkte Sprungziele (seit dem Ausbau der Suche mehr als ein Treffer)
  await input.fill('clara');
  await expect(results(page).first()).toContainText('Clara Beispiel');
  await expect(results(page).first()).toContainText('Sachbearbeiterin Einkauf');
  await expect(results(page).filter({ hasText: `Clara Beispiel · Beurteilung ${YEAR}` })).toContainText('Abgeschlossen');
  await expect(results(page).filter({ hasText: 'David' })).toHaveCount(0);
  // Name und Unterlage zusammen, Reihenfolge egal, Tippfehler erlaubt
  await input.fill('beurteilng clara ' + YEAR);
  await expect(results(page)).toHaveCount(1);
  await expect(results(page).first()).toContainText(`Clara Beispiel · Beurteilung ${YEAR}`);
  await input.fill('calra');
  await expect(results(page).first()).toContainText('Clara Beispiel');
  // andere Wörter für dieselbe Seite; Kompetenzen
  await input.fill('vergleich');
  await expect(results(page).first()).toContainText('Kalibrierung');
  await input.fill('problemlöse');
  await expect(results(page).first()).toContainText('Problemlösekompetenz');
  await input.fill('clara');
  await input.fill('frieda'); // mit Anna geteilt: gehört zu ihrem Team
  await expect(results(page).first()).toContainText('Frieda Geteilt');
  await input.fill('protokoll'); // HR-Seite: für eine Führungskraft kein Treffer
  await expect(dialog.getByText('Nichts gefunden.')).toBeVisible();

  await input.fill('kal');
  await expect(results(page).first()).toContainText('Kalibrierung');
  await expect(results(page).first()).toHaveAttribute('aria-selected', 'true');
  await input.press('Enter');
  await expect(page).toHaveURL(/\/team\/kalibrierung$/);
  await expect(dialog).toHaveCount(0);

  // Person öffnet die Akte, per Knopf in der Seitenleiste und Pfeiltaste
  await page.getByTestId('search-open').filter({ visible: true }).click();
  await input.fill('muster');
  await expect(results(page).first()).toContainText('David Muster');
  await input.press('ArrowDown');
  await input.press('ArrowUp');
  await input.press('Enter');
  await expect(page).toHaveURL(/\/team\/akte\?m=tm-david$/);

  // Direkt in den Bogen: Name und „beurteilung“, Eingabe öffnet die Beurteilung
  await page.keyboard.press('Control+k');
  await input.fill('clara beurteilung ' + YEAR);
  await input.press('Enter');
  await expect(page).toHaveURL(/\/team\/beurteilung\?m=tm-clara&jahr=\d{4}&id=ap-clara-review$/);
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toHaveText(`Beurteilung ${YEAR}`);
  // ohne Eingabe steht zuerst, was zuletzt geöffnet wurde
  await page.keyboard.press('Control+k');
  await expect(dialog.getByText('Zuletzt geöffnet')).toBeVisible();
  await expect(results(page).first()).toContainText(`Clara Beispiel · Beurteilung ${YEAR}`);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);

  // Begriff führt ins Glossar, das Suchfeld ist vorbelegt
  await page.keyboard.press('Control+k');
  await input.fill('global performance');
  await results(page).first().click();
  await expect(page).toHaveURL(/\/wissen\/glossar\?q=GPS$/);
  await expect(page.getByLabel(/suchen/i).filter({ visible: true }).first()).toHaveValue('GPS');
  // Esc schließt
  await page.keyboard.press('Control+k');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  expect(guard.errors).toEqual([]);
});

test('HR findet alle Mitarbeiter und die HR-Seiten; am Handy über das Symbol in der Kopfzeile', async ({ page }) => {
  await login(page, USERS.hr);
  await openByKey(page);
  const dialog = page.getByRole('dialog', { name: 'Suchen' });
  const input = dialog.getByRole('combobox');
  await input.fill('emil');
  await expect(results(page).first()).toContainText('Emil Probe');
  // HR springt in die Unterlage jeder Person
  await input.fill('frieda beurteilung');
  await expect(results(page).first()).toContainText(`Frieda Geteilt · Beurteilung ${YEAR}`);
  await input.fill('passwort'); // anderes Wort für die Benutzer-Seite
  await expect(results(page).first()).toContainText('Benutzer');
  await input.fill('protokoll');
  await expect(results(page).first()).toContainText('Protokoll');
  await input.press('Enter');
  await expect(page).toHaveURL(/\/hr\/protokoll$/);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('banner').getByRole('button', { name: 'Suchen' }).click();
  await expect(dialog).toHaveCount(1);
  await input.fill('papier');
  await expect(results(page).first()).toContainText('Papierkorb');
  expect(await axe(page)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
