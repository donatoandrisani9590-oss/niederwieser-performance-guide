// UX U1: Mitwachsende Textfelder zeigen im geführten Ablauf („Schritt für Schritt“) den ganzen Text.
// Früher maß ein Feld seine Höhe auch, solange sein Abschnitt ausgeblendet war (Höhe 0), und nach dem Schrittwechsel
// nicht neu, weil die Beurteilung den Schritt nicht abonniert: Es blieb ein schmaler Streifen. Nur Darstellung,
// Werte und Speichern bleiben unverändert.
import { test, expect, seed, USERS, login, readDoc, patchDoc } from './helpers.mjs';
import { YEAR } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
test.use({ viewport: { width: 390, height: 844 } });

const LONG = ['Erste Zeile', 'Zweite Zeile', 'Dritte Zeile', 'Vierte Zeile', 'Fünfte Zeile', 'Sechste Zeile', 'Siebte Zeile'].join('\n');
const size = (box) => box.evaluate((el) => ({ h: el.offsetHeight, client: el.clientHeight, scroll: el.scrollHeight }));
// Ganzer Text sichtbar (kein Rest unter dem Rand) und deutlich höher als ein Streifen
const showsAll = async (box) => {
  await expect(box).toBeVisible();
  await expect(async () => {
    const s = await size(box);
    expect(s.scroll, 'Inhalt passt ins Feld').toBeLessThanOrEqual(s.client + 2);
    expect(s.h, 'Feld ist kein Streifen').toBeGreaterThan(120);
  }).toPass({ timeout: 5000 });
};
const fill = async (path, values) => { const d = await readDoc(path); await patchDoc(path, { formData: { ...d.formData, ...values } }); };

test('Beurteilung am Handy Schritt für Schritt: Stärken und Feedback zeigen den ganzen gespeicherten Text', async ({ page, guard }) => {
  const path = 'teamAppraisals/ap-david-draft';
  await fill(path, { strengths1: LONG, feedbackQ1: LONG });
  const before = await readDoc(path);
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 1 von 6', { timeout: 20000 });
  for (const n of [2, 3, 4]) {
    await page.getByTestId('step-next').click();
    await expect(page.getByTestId('step-count')).toHaveText(`Schritt ${n} von 6`);
  }
  const strengths = page.getByTestId('sec-strengths');
  await showsAll(strengths.getByRole('textbox', { name: /Fachliche Stärken/ }));
  // ein leeres Feld behält die Mindesthöhe aus rows (drei Zeilen) und sieht weiter wie ein Feld aus
  expect((await size(strengths.getByRole('textbox', { name: /Persönliche Stärken/ }))).h).toBeGreaterThan(60);
  // Sprung über die Liste aller Schritte
  await page.getByTestId('step-open').click();
  await page.getByTestId('step-list').getByRole('button').nth(5).click();
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 6 von 6');
  await showsAll(page.getByTestId('sec-feedback').locator('textarea').first());
  // nur Darstellung: nichts geändert, nichts gespeichert
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  expect(await readDoc(path)).toEqual(before);
  expect(guard.errors).toEqual([]);
});

test.describe('Lesemodus', () => {
  test.use({ readMode: 'keep' });
  test('Abgeschlossene Beurteilung zum Lesen: Stärken zeigen in Schritt 4 den ganzen Text', async ({ page, guard }) => {
    const path = 'teamAppraisals/ap-clara-review';
    await fill(path, { strengths1: LONG });
    const before = await readDoc(path);
    await login(page, USERS.managerA);
    await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
    await expect(page.getByTestId('step-count')).toHaveText('Schritt 1 von 6', { timeout: 20000 });
    await expect(page.getByTestId('form-readonly')).toContainText('Lesemodus');
    await page.getByTestId('step-open').click();
    await page.getByTestId('step-list').getByRole('button').nth(3).click();
    await expect(page.getByTestId('step-count')).toHaveText('Schritt 4 von 6');
    const strength = page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ });
    await expect(strength).toHaveJSProperty('readOnly', true);
    await showsAll(strength);
    expect(await readDoc(path)).toEqual(before);
    expect(guard.errors).toEqual([]);
  });
});

// Dasselbe Muster an der Begründung der Sonderaufstockung (Schritt 2), Schalter nur im Test über den Browser-Schlüssel
test('Sonderaufstockung am Handy Schritt für Schritt: die gespeicherte Begründung steht ganz im Feld', async ({ page, guard }) => {
  await page.addInitScript(() => { try { window.sessionStorage.setItem('nw_web_sonderbonus', '1'); } catch { /* ohne Speicher bleibt der Schalter aus */ } });
  const path = 'teamAppraisals/ap-david-draft';
  await fill(path, { plannedBonus: '5000', bonusTopUp: '500', bonusTopUpReason: LONG });
  const before = await readDoc(path);
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 1 von 6', { timeout: 20000 });
  // erst weiter, wenn die verknüpften Unterlagen geladen sind: Ein späteres Neuzeichnen des ganzen Bogens würde die
  // Höhe sonst zufällig doch noch richten und den Fehler verdecken
  await expect(page.getByTestId('self-note')).toBeVisible();
  await expect(page.getByTestId('bonus-topup-reason')).toBeAttached();
  await page.getByTestId('step-next').click();
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 2 von 6');
  await showsAll(page.getByTestId('bonus-topup-reason'));
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  expect(await readDoc(path)).toEqual(before);
  expect(guard.errors).toEqual([]);
});
