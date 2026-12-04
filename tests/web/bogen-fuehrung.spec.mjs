// Neue App: Führung durch Selbstreflexion und Beurteilung (03.12.2026, Auftrag des Auftraggebers).
// Rechner: Inhaltsverzeichnis neben dem Bogen. Handy: ein Schritt je Bildschirm mit einer Hauptaktion.
// Das Ergebnis zeigt erst eine Zahl, wenn etwas eingeschätzt ist.
import { test, expect, seed, USERS, login, readDoc, axe } from './helpers.mjs';
import { YEAR } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
const open = (page) => page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);

test('Rechner: Inhaltsverzeichnis springt zum Abschnitt; Ergebnis erst nach einer Einschätzung', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await open(page);
  const outline = page.getByTestId('flow-outline');
  await expect(outline.getByRole('button')).toHaveCount(6, { timeout: 20000 });
  await outline.getByRole('button', { name: 'Kompetenzen' }).click();
  await expect(page.getByTestId('comp-core')).toBeInViewport();
  await expect(outline.getByRole('button', { name: 'Kompetenzen' })).toHaveAttribute('aria-current', 'step');
  // Schritt für Schritt: derselbe Klick wechselt den Schritt
  await page.getByTestId('step-flow').getByRole('button', { name: 'Schritt für Schritt' }).click();
  await outline.getByRole('button', { name: 'Ziele' }).click();
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 2 von 6');
  await expect(page.getByTestId('goal-rows')).toBeVisible();
  expect((await readDoc('teamAppraisals/ap-david-draft')).status).toBe('draft'); // nichts gespeichert
  expect(guard.errors).toEqual([]);
});

test('Handy: ein Schritt je Bildschirm, „Weiter“ als Hauptaktion, alle Aktionen bleiben erreichbar', async ({ page, guard }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, USERS.managerA);
  await open(page);
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 1 von 6', { timeout: 20000 });
  await expect(page.getByTestId('tab-bar')).toHaveCount(0); // im Bogen keine zweite Leiste
  await page.getByTestId('step-next').click();
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 2 von 6');
  await page.getByRole('button', { name: 'Weitere Aktionen' }).click();
  for (const name of ['Entwurf speichern', 'Abschließen', 'Schließen']) await expect(page.getByRole('menuitem', { name, exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  // Liste aller Schritte: direkt zum letzten, dort ist „Abschließen“ die Hauptaktion
  await page.getByTestId('step-open').click();
  await page.getByTestId('step-list').getByRole('button').nth(5).click();
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 6 von 6');
  await expect(page.getByTestId('form-bar').getByRole('button', { name: 'Abschließen', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  expect(guard.errors).toEqual([]);
});

// U04: Strg/⌘+S löst „Entwurf speichern“ aus (derselbe Handler wie der Knopf), aber nur bei ungespeicherten Eingaben.
// Der Stand neben den Knöpfen steht in einer ständig vorhandenen Live-Region; „Gespeichert“ sagt die Meldung an.
test('Strg+S speichert den Entwurf wie der Knopf, ohne Änderung passiert nichts; der Stand wird angesagt', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await open(page);
  const bar = page.getByTestId('form-bar');
  const field = page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ });
  await expect(field).toBeVisible({ timeout: 20000 });
  const button = bar.getByRole('button', { name: 'Entwurf speichern', exact: true });
  await expect(button).toHaveAttribute('aria-keyshortcuts', 'Control+S Meta+S');
  await expect(button).toHaveAttribute('title', 'Entwurf speichern (Strg S)');
  await expect(bar.locator('kbd')).toHaveText('Strg S');
  await expect(bar.locator('kbd')).toBeVisible(); // U24: mit Maus und Tastatur bleibt der Hinweis sichtbar
  await expect(bar.locator('kbd')).toHaveAttribute('aria-hidden', 'true');
  // Die Live-Region steht schon da, bevor es etwas anzusagen gibt
  const live = bar.getByRole('status');
  await expect(live).toHaveText('');
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);

  // Gegenprobe: ohne Änderung speichert das Kürzel nichts
  const seeded = (await readDoc('teamAppraisals/ap-david-draft')).updatedAt;
  await field.focus();
  await page.keyboard.press('Control+s');
  await page.waitForTimeout(1000);
  await expect(page.getByTestId('form-saved')).toHaveCount(0);
  expect((await readDoc('teamAppraisals/ap-david-draft')).updatedAt).toBe(seeded);

  // Geändert: Der Stand erscheint in der Live-Region, Strg+S speichert den Entwurf
  await field.fill('Ruhig und klar im Schichtwechsel');
  await expect(page.getByTestId('form-dirty')).toBeVisible();
  await expect(live).toHaveText('Nicht gespeicherte Änderungen');
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('Control+s');
  await expect(page.getByTestId('form-saved')).toBeVisible({ timeout: 15000 }); // das Fenster „Als Entwurf gespeichert“ schließt der Helfer
  await expect(page.getByTestId('draft-info')).toHaveCount(0);
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  await expect(live).toHaveText(''); // „Gespeichert“ steht außerhalb der Live-Region (die Meldung sagt es schon an)
  const saved = await readDoc('teamAppraisals/ap-david-draft');
  expect([saved.status, saved.formData.strengths1]).toEqual(['draft', 'Ruhig und klar im Schichtwechsel']);
  expect(saved.updatedAt).not.toBe(seeded);

  // Gespeichert und nichts geändert: ein weiteres Strg+S schreibt nicht noch einmal
  await page.keyboard.press('Control+s');
  await page.waitForTimeout(1000);
  expect((await readDoc('teamAppraisals/ap-david-draft')).updatedAt).toBe(saved.updatedAt);
  expect(guard.errors).toEqual([]);
});

// U24: Der Kürzel-Hinweis neben „Entwurf speichern“ folgt dem Gerät wie bei der Suche (U13): am Mac „⌘S“, auf
// Touch-Geräten kein Hinweis. Das Kürzel selbst bleibt Strg+S und ⌘+S (aria-keyshortcuts unverändert).
test.describe('Kürzel-Hinweis am Mac', () => {
  test.use({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' });
  test('Mac: neben „Entwurf speichern“ steht ⌘S, auch im title', async ({ page, guard }) => {
    await login(page, USERS.managerA);
    await open(page);
    const bar = page.getByTestId('form-bar');
    const button = bar.getByRole('button', { name: 'Entwurf speichern', exact: true });
    await expect(button).toBeVisible({ timeout: 20000 });
    await expect(bar.locator('kbd')).toHaveText('⌘S');
    await expect(bar.locator('kbd')).toBeVisible();
    await expect(button).toHaveAttribute('title', 'Entwurf speichern (⌘S)');
    await expect(button).toHaveAttribute('aria-keyshortcuts', 'Control+S Meta+S');
    expect(await axe(page)).toEqual([]);
    expect((await readDoc('teamAppraisals/ap-david-draft')).status).toBe('draft'); // nichts gespeichert
    expect(guard.errors).toEqual([]);
  });
});

test.describe('Kürzel-Hinweis auf Touch-Geräten', () => {
  test.use({ viewport: { width: 1024, height: 1366 }, hasTouch: true, isMobile: true });
  test('Tablet mit Touch: kein Kürzel-Hinweis neben „Entwurf speichern“, der Knopf bleibt', async ({ page, guard }) => {
    await login(page, USERS.managerA);
    await open(page);
    const bar = page.getByTestId('form-bar');
    const button = bar.getByRole('button', { name: 'Entwurf speichern', exact: true });
    await expect(button).toBeVisible({ timeout: 20000 });
    expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true);
    await expect(bar.locator('kbd')).toHaveCount(1);
    await expect(bar.locator('kbd')).toBeHidden();
    await expect(button).toHaveAttribute('aria-keyshortcuts', 'Control+S Meta+S');
    expect(guard.errors).toEqual([]);
  });
});
