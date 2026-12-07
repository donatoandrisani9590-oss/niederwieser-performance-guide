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
  // GPS wie in Team, Akte und HR mit zwei Nachkommastellen (U23)
  await expect(results(page).filter({ hasText: `Clara Beispiel · Beurteilung ${YEAR}` })).toContainText('Abgeschlossen · GPS 3,90');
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
  // Die abgeschlossene Beurteilung öffnet im Lesemodus, „Bearbeiten“ klickt der Test-Helfer. Strg K erst, wenn der Bogen
  // bearbeitbar dasteht (N2c): Erschien er genau zwischen der Vorabprüfung des Helfers und der Prüfung der Überschrift,
  // klickte der Helfer erst hinter dem offenen Such-Fenster, und dessen Schleier fing den Klick ab.
  await expect(page.getByTestId('form-bar').getByRole('button', { name: 'Abschließen' })).toBeVisible();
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

// U26: Auch in der Suche heißt eine angefangene, nicht abgeschickte Selbstreflexion „Begonnen“; die Beurteilung im Entwurf
// bleibt „Entwurf“ (das Wort für die eigenen Bögen der Führungskraft).
test('Unterlagen in der Suche: angefangene Selbstreflexion „Begonnen“, Beurteilung im Entwurf „Entwurf“', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await openByKey(page);
  const input = page.getByRole('dialog', { name: 'Suchen' }).getByRole('combobox');
  await input.fill(`david selbstreflexion ${YEAR}`);
  const self = results(page).filter({ hasText: `David Muster · Selbstreflexion ${YEAR}` });
  await expect(self).toContainText('Begonnen');
  await expect(self).not.toContainText('Entwurf');
  await input.fill(`david beurteilung ${YEAR}`);
  const review = results(page).filter({ hasText: `David Muster · Beurteilung ${YEAR}` });
  await expect(review).toContainText('Entwurf');
  await expect(review).not.toContainText('Begonnen');
  // Claras abgeschickte Selbstreflexion bleibt „Eingereicht“
  await input.fill(`clara selbstreflexion ${YEAR}`);
  await expect(results(page).filter({ hasText: `Clara Beispiel · Selbstreflexion ${YEAR}` })).toContainText('Eingereicht');
  expect(await axe(page)).toEqual([]);
  expect(guard.errors).toEqual([]);
});

// U28: Wer wie vor U26 „entwurf“ tippt, findet die begonnene Selbstreflexion weiter; „begonnen“ trifft ebenso.
// Eine abgeschickte Selbstreflexion bekommt diese Suchwörter nicht.
test('Unterlagen in der Suche: „david entwurf“ und „david begonnen“ finden die begonnene Selbstreflexion', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await openByKey(page);
  const input = page.getByRole('dialog', { name: 'Suchen' }).getByRole('combobox');
  const davidSelf = results(page).filter({ hasText: `David Muster · Selbstreflexion ${YEAR}` });
  await input.fill('david entwurf');
  await expect(davidSelf).toHaveCount(1);
  await expect(davidSelf).toContainText('Begonnen');
  // die Beurteilung im Entwurf trifft wie bisher
  await expect(results(page).filter({ hasText: `David Muster · Beurteilung ${YEAR}` })).toContainText('Entwurf');
  expect(await axe(page)).toEqual([]);
  await input.fill('david begonnen');
  await expect(davidSelf).toHaveCount(1);
  // Claras Selbstreflexion ist abgeschickt: „entwurf“ trifft sie nicht, „selbstreflexion“ weiter
  await input.fill('clara entwurf');
  await expect(results(page).filter({ hasText: 'David' })).toHaveCount(0); // die Liste zeigt die neue Eingabe
  await expect(results(page).filter({ hasText: `Clara Beispiel · Selbstreflexion ${YEAR}` })).toHaveCount(0);
  await input.fill(`clara selbstreflexion ${YEAR}`);
  await expect(results(page).filter({ hasText: `Clara Beispiel · Selbstreflexion ${YEAR}` })).toHaveCount(1);
  expect(guard.errors).toEqual([]);
});

// U30: Den Inhalt einer begonnenen Selbstreflexion zeigt der Leser nur HR. Für die Führungskraft bleibt der Eintrag mit dem
// Stand „Begonnen“ (und den Suchwörtern aus U28), führt aber in die Akte statt in die Sperre. Eine abgeschickte öffnet weiter
// den Leser; HR kommt auch bei der begonnenen in den Leser und sieht den Zwischenstand.
test('Unterlagen in der Suche: begonnene Selbstreflexion führt die Führungskraft in die Akte, HR in den Leser (U30)', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await openByKey(page);
  const dialog = page.getByRole('dialog', { name: 'Suchen' });
  const input = dialog.getByRole('combobox');
  const davidSelf = results(page).filter({ hasText: `David Muster · Selbstreflexion ${YEAR}` });
  // „entwurf“ (U28) trifft den Eintrag weiter
  await input.fill('david entwurf');
  await expect(davidSelf).toHaveCount(1);
  await input.fill(`david selbstreflexion ${YEAR}`);
  await expect(davidSelf).toContainText('Begonnen');
  await expect(davidSelf).toContainText('öffnet die Akte'); // N4: Der Zusatz sagt, wohin der Eintrag führt
  expect(await axe(page)).toEqual([]);
  await davidSelf.click();
  await expect(page).toHaveURL(/\/team\/akte\?m=tm-david$/);
  await expect(page.getByTestId('file-year-' + YEAR).getByTestId('file-self')).toContainText('Begonnen', { timeout: 15000 });
  await expect(page.getByTestId('form-notice')).toHaveCount(0);
  // Claras Selbstreflexion ist abgeschickt: weiter in den Leser
  await openByKey(page);
  await input.fill(`clara selbstreflexion ${YEAR}`);
  await results(page).filter({ hasText: `Clara Beispiel · Selbstreflexion ${YEAR}` }).click();
  await expect(page).toHaveURL(new RegExp(`/team/selbst\\?m=tm-clara&jahr=${YEAR}$`));
  await expect(page.getByTestId('doc-reader').getByRole('heading', { level: 1 })).toHaveText(`Selbstreflexion ${YEAR} von Clara Beispiel`, { timeout: 15000 });
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);

  // HR: auch die begonnene Selbstreflexion öffnet den Leser mit dem Zwischenstand
  await login(page, USERS.hr);
  await openByKey(page);
  await input.fill(`david selbstreflexion ${YEAR}`);
  await expect(davidSelf).toContainText('Begonnen');
  await expect(davidSelf).not.toContainText('öffnet die Akte');
  await davidSelf.click();
  await expect(page).toHaveURL(new RegExp(`/team/selbst\\?m=tm-david&jahr=${YEAR}$`));
  await expect(page.getByTestId('doc-reader')).toContainText('Entwurf-Kommentar', { timeout: 15000 });
  await expect(page.getByTestId('form-notice')).toHaveCount(0);
  expect(guard.errors).toEqual([]);
});

test('Gruppen, Eingrenzen nach Art, Füllwörter, Mehrzahl, Anfangsbuchstaben; Pfeiltasten laufen im Kreis', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await openByKey(page);
  const dialog = page.getByRole('dialog', { name: 'Suchen' });
  const input = dialog.getByRole('combobox');
  const list = page.getByTestId('search-results');
  const scope = page.getByTestId('search-scope');
  // ohne Eingabe keine Filter
  await expect(scope).toHaveCount(0);
  await input.fill('clara');
  // Überschrift je Art; die Gruppe mit dem besten Treffer steht oben
  await expect(list.locator('li[role="presentation"]')).toHaveText(['Personen', 'Unterlagen']);
  await expect(scope.getByRole('button', { name: /^Alle/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(dialog.getByRole('status')).toHaveText(/^\d+ Treffer$/);
  // eingrenzen: nur noch Unterlagen
  await scope.getByRole('button', { name: /^Unterlagen/ }).click();
  await expect(list.locator('li[role="presentation"]')).toHaveText(['Unterlagen']);
  await expect(results(page).first()).toContainText('Clara Beispiel ·');
  await expect(results(page).filter({ hasText: 'Sachbearbeiterin Einkauf' })).toHaveCount(0);
  // gibt es in der gewählten Art nichts mehr, gilt wieder „Alle“
  await input.fill('kalibrierung');
  await expect(scope.getByRole('button', { name: /^Alle/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(results(page).first()).toContainText('Kalibrierung');
  // Füllwort und Mehrzahl
  await input.fill('beurteilungen von clara ' + YEAR);
  await expect(results(page)).toHaveCount(1);
  await expect(results(page).first()).toContainText(`Clara Beispiel · Beurteilung ${YEAR}`);
  // Anfangsbuchstaben
  await input.fill('cb');
  await expect(results(page).first()).toContainText('Clara Beispiel');
  // Pfeil nach oben vom ersten Treffer springt zum letzten und zurück
  await input.fill('clara');
  const n = await results(page).count();
  await input.press('ArrowUp');
  await expect(results(page).nth(n - 1)).toHaveAttribute('aria-selected', 'true');
  await input.press('ArrowDown');
  await expect(results(page).first()).toHaveAttribute('aria-selected', 'true');
  expect(await axe(page)).toEqual([]);
  expect(guard.errors).toEqual([]);
});

test('Ungespeicherter Bogen: Suche, Logo und Abmelden fragen erst nach', async ({ page }) => {
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}`);
  await page.getByRole('textbox', { name: 'Stelle', exact: true }).fill('Neue Position');
  await expect(page.getByTestId('form-dirty')).toBeVisible();
  const ask = page.getByRole('dialog', { name: 'Bogen schließen?' });
  // Sprung über die Suche
  await openByKey(page);
  const input = page.getByRole('dialog', { name: 'Suchen' }).getByRole('combobox');
  await input.fill('kal');
  await input.press('Enter');
  await expect(ask).toBeVisible();
  await ask.getByRole('button', { name: 'Weiter bearbeiten' }).click();
  await expect(page).toHaveURL(/\/team\/beurteilung/);
  // Abmelden
  await page.getByRole('button', { name: 'Abmelden' }).filter({ visible: true }).click();
  await expect(ask).toBeVisible();
  await ask.getByRole('button', { name: 'Weiter bearbeiten' }).click();
  await expect(page).toHaveURL(/\/team\/beurteilung/);
  await expect(page.getByRole('textbox', { name: 'Stelle', exact: true })).toHaveValue('Neue Position');
  // Logo
  await page.getByRole('link', { name: /Niederwieser – Start/ }).filter({ visible: true }).click();
  await expect(ask).toBeVisible();
});

test('Kürzel steht am Knopf; Strg K direkt nach Esc öffnet die Suche wieder (U-05)', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  const button = page.getByTestId('search-open').filter({ visible: true });
  // Kürzel sichtbar, für Screenreader über aria-keyshortcuts; der Name bleibt „Suchen“
  await expect(button).toHaveAccessibleName('Suchen');
  await expect(button).toHaveAttribute('aria-keyshortcuts', 'Control+K Meta+K');
  await expect(button).toHaveAttribute('title', 'Suchen (Strg K)');
  await expect(button.locator('kbd')).toBeVisible();
  await expect(button.locator('kbd')).toHaveText('Strg K');
  // „Suchen“ steht neben dem Kürzel ungekürzt
  expect(await button.getByText('Suchen', { exact: true }).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await openByKey(page);
  const dialog = page.getByRole('dialog', { name: 'Suchen' });
  const input = dialog.getByRole('combobox', { name: 'Person, Seite oder Begriff' });
  await input.fill('clara');
  // Esc spielt den kurzen Abgang; das Kürzel gleich danach öffnet die Suche wieder, frisch und mit Fokus im Feld
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+k');
  await page.waitForTimeout(500); // länger als der Abgang: vorher schloss ihn an dieser Stelle das verspätete Schließen
  await expect(dialog).toHaveCount(1);
  await expect(dialog).toBeVisible();
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('');
  await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');
  await input.fill('kal');
  await expect(results(page).first()).toContainText('Kalibrierung');
  expect(await axe(page)).toEqual([]);
  // Esc schließt wie bisher: kein Dialog, keine Scroll-Sperre
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden');
  expect(guard.errors).toEqual([]);
});

test.describe('Mac', () => {
  test.use({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' });
  test('Mac: am Knopf steht ⌘K, Cmd K öffnet die Suche', async ({ page, guard }) => {
    await login(page, USERS.managerA);
    const button = page.getByTestId('search-open').filter({ visible: true });
    await expect(button.locator('kbd')).toHaveText('⌘K');
    await expect(button).toHaveAttribute('title', 'Suchen (⌘K)');
    await expect(button).toHaveAccessibleName('Suchen');
    await expect(async () => {
      await page.keyboard.press('Meta+k');
      await expect(page.getByRole('dialog', { name: 'Suchen' })).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 10000 });
    await expect(page.getByRole('dialog', { name: 'Suchen' }).getByRole('combobox')).toBeFocused();
    expect(guard.errors).toEqual([]);
  });
});
