// UX U1: Mitwachsende Textfelder zeigen im geführten Ablauf („Schritt für Schritt“) den ganzen Text.
// Früher maß ein Feld seine Höhe auch, solange sein Abschnitt ausgeblendet war (Höhe 0), und nach dem Schrittwechsel
// nicht neu, weil die Beurteilung den Schritt nicht abonniert: Es blieb ein schmaler Streifen. Nur Darstellung,
// Werte und Speichern bleiben unverändert.
import { test, expect, seed, USERS, login, readDoc, patchDoc } from './helpers.mjs';
import { YEAR } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
test.use({ viewport: { width: 390, height: 844 } });

const LONG = ['Erste Zeile', 'Zweite Zeile', 'Dritte Zeile', 'Vierte Zeile', 'Fünfte Zeile', 'Sechste Zeile', 'Siebte Zeile'].join('\n');
// ein Absatz ohne Zeilenumbruch: Wie viele Zeilen er braucht, hängt von der Breite des Felds ab
const PARA = 'Sie verhandelt ruhig und sicher mit Lieferanten, behält auch unter Zeitdruck den Überblick und bringt Ergebnisse, die dem ganzen Team helfen. '.repeat(4).trim();
const size = (box) => box.evaluate((el) => ({ h: el.offsetHeight, w: el.offsetWidth, client: el.clientHeight, scroll: el.scrollHeight }));
// Ganzer Text sichtbar (kein Rest unter dem Rand) und deutlich höher als ein Streifen. Bewusst eine einzige Messung
// ohne Wiederholen: Das Feld misst im selben Durchgang wie der Schrittwechsel. Ein Warten gäbe einem späteren Neuzeichnen
// des ganzen Bogens Zeit, den Fehler zu verdecken.
const showsAll = async (box) => {
  await expect(box).toBeVisible();
  const s = await size(box);
  expect(s.scroll, 'Inhalt passt ins Feld').toBeLessThanOrEqual(s.client + 2);
  expect(s.h, 'Feld ist kein Streifen').toBeGreaterThan(120);
};
// Erst weiter, wenn die verknüpften Unterlagen geladen sind (self-note erscheint, sobald sie da sind) und die Schrift
// steht: Ein späteres Neuzeichnen des ganzen Bogens würde die Höhe sonst zufällig doch noch richten.
const ready = async (page) => {
  await expect(page.getByTestId('self-note')).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => document.fonts.ready.then(() => true));
};
const fill = async (path, values) => { const d = await readDoc(path); await patchDoc(path, { formData: { ...d.formData, ...values } }); };
const strengthOf = (page) => page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ });
// Druckfassung eines Textfelds (UX U1): der Absatz direkt hinter dem Feld, am Bildschirm ausgeblendet
const printCopy = (box) => box.locator('xpath=following-sibling::p[1]');

test('Beurteilung am Handy Schritt für Schritt: Stärken und Feedback zeigen den ganzen gespeicherten Text', async ({ page, guard }) => {
  const path = 'teamAppraisals/ap-david-draft';
  await fill(path, { strengths1: LONG, feedbackQ1: LONG });
  const before = await readDoc(path);
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 1 von 6', { timeout: 20000 });
  await ready(page);
  for (const n of [2, 3, 4]) {
    await page.getByTestId('step-next').click();
    await expect(page.getByTestId('step-count')).toHaveText(`Schritt ${n} von 6`);
  }
  const strengths = page.getByTestId('sec-strengths');
  await showsAll(strengthOf(page));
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

// Wechsel der Ansicht: Die zuvor ausgeblendeten Felder messen neu, obwohl sich der Schritt dabei nicht ändert
test('Beurteilung am Handy: Nach dem Wechsel auf „Alles auf einer Seite“ zeigen Stärken und Feedback den ganzen Text', async ({ page, guard }) => {
  const path = 'teamAppraisals/ap-david-draft';
  await fill(path, { strengths1: LONG, feedbackQ1: LONG });
  const before = await readDoc(path);
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 1 von 6', { timeout: 20000 });
  await ready(page);
  await page.getByTestId('step-open').click();
  await page.getByRole('dialog').getByRole('group', { name: 'Ansicht des Bogens' }).getByRole('button', { name: 'Alles auf einer Seite' }).click();
  await expect(page.getByTestId('step-count')).toHaveCount(0);
  await showsAll(strengthOf(page));
  await showsAll(page.getByTestId('sec-feedback').locator('textarea').first());
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  expect(await readDoc(path)).toEqual(before);
  expect(guard.errors).toEqual([]);
});

// Rechner: „Weiter“ und die nummerierte Schrittleiste. Nach dem Neuladen gilt die gemerkte Ansicht, und alle Felder
// außer denen in Schritt 1 entstehen ausgeblendet (der Fall, in dem früher ein Streifen blieb).
test.describe('Rechner', () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  test('Beurteilung am Rechner Schritt für Schritt: Stärken zeigen über „Weiter“ und über die Schrittleiste den ganzen Text', async ({ page, guard }) => {
    const path = 'teamAppraisals/ap-david-draft';
    await fill(path, { strengths1: LONG });
    const before = await readDoc(path);
    await login(page, USERS.managerA);
    await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
    await ready(page);
    const flow = page.getByTestId('step-flow');
    await flow.getByRole('button', { name: 'Schritt für Schritt' }).click();
    await expect(page.getByTestId('step-count')).toHaveText('Schritt 1 von 6');
    for (const n of [2, 3, 4]) {
      await page.getByTestId('step-nav').getByRole('button', { name: 'Weiter' }).click();
      await expect(page.getByTestId('step-count')).toHaveText(`Schritt ${n} von 6`);
    }
    await showsAll(strengthOf(page));
    await page.reload();
    await expect(page.getByTestId('step-count')).toHaveText('Schritt 1 von 6', { timeout: 20000 });
    await ready(page);
    await flow.getByRole('list').getByRole('button').nth(3).click();
    await expect(page.getByTestId('step-count')).toHaveText('Schritt 4 von 6');
    await showsAll(strengthOf(page));
    await expect(page.getByTestId('form-dirty')).toHaveCount(0);
    expect(await readDoc(path)).toEqual(before);
    expect(guard.errors).toEqual([]);
  });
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
    await ready(page);
    await page.getByTestId('step-open').click();
    await page.getByTestId('step-list').getByRole('button').nth(3).click();
    await expect(page.getByTestId('step-count')).toHaveText('Schritt 4 von 6');
    const strength = strengthOf(page);
    await expect(strength).toHaveJSProperty('readOnly', true);
    await showsAll(strength);
    expect(await readDoc(path)).toEqual(before);
    expect(guard.errors).toEqual([]);
  });

  // Nur die Breite ändert sich, der Bogen zeichnet nicht neu: Die Selbstreflexion daneben rückt den Bogen ab 1280 px zur
  // Seite. Das Feld misst dann im nächsten Bild neu, deshalb wird hier die Messung kurz abgewartet. Im Lesemodus gibt es
  // keine Eingabe, die sonst neu messen würde.
  test.describe('Rechner', () => {
    test.use({ viewport: { width: 1280, height: 800 } });
    test('Selbstreflexion danebengelegt: Der schmalere Bogen zeigt die Stärken weiter ganz', async ({ page, guard }) => {
      const path = 'teamAppraisals/ap-clara-review';
      await fill(path, { strengths1: PARA });
      const before = await readDoc(path);
      await login(page, USERS.managerA);
      await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
      await expect(page.getByTestId('form-readonly')).toContainText('Lesemodus', { timeout: 20000 });
      await ready(page);
      const strength = strengthOf(page);
      await showsAll(strength);
      const wide = await size(strength);
      await page.getByTestId('context-bar').getByRole('button', { name: 'Selbstreflexion danebenlegen' }).click();
      await expect(page.getByRole('region', { name: 'Selbstreflexion', exact: true })).toBeVisible();
      await expect.poll(async () => (await size(strength)).w, { timeout: 2000 }).toBeLessThan(wide.w - 100);
      await expect.poll(async () => { const s = await size(strength); return s.scroll - s.client; }, { message: 'Inhalt passt ins schmalere Feld', timeout: 2000 }).toBeLessThanOrEqual(2);
      expect((await size(strength)).h, 'mehr Zeilen, also höher als vorher').toBeGreaterThan(wide.h);
      expect(await readDoc(path)).toEqual(before);
      expect(guard.errors).toEqual([]);
    });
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
  await ready(page);
  await expect(page.getByTestId('bonus-topup-reason')).toBeAttached();
  await page.getByTestId('step-next').click();
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 2 von 6');
  await showsAll(page.getByTestId('bonus-topup-reason'));
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  expect(await readDoc(path)).toEqual(before);
  expect(guard.errors).toEqual([]);
});

// Druck des Bogens selbst (Strg P): Auch Felder aus ausgeblendeten Schritten stehen mit dem ganzen Text auf dem Papier.
// Das Textfeld weicht dort einem Absatz in Feldoptik; am Bildschirm bleibt alles, wie es ist.
test('Druck des Bogens am Handy Schritt für Schritt: Stärken und Begründung stehen ganz im Druck', async ({ page, guard }) => {
  await page.addInitScript(() => { try { window.sessionStorage.setItem('nw_web_sonderbonus', '1'); } catch { /* ohne Speicher bleibt der Schalter aus */ } });
  const path = 'teamAppraisals/ap-david-draft';
  await fill(path, { strengths1: LONG, plannedBonus: '5000', bonusTopUp: '500', bonusTopUpReason: LONG });
  const before = await readDoc(path);
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 1 von 6', { timeout: 20000 });
  await ready(page);
  // Schritt 4 und 2 sind am Bildschirm ausgeblendet, deshalb auch ausgeblendete Felder suchen
  const strengths = page.getByTestId('sec-strengths'), reason = page.getByTestId('bonus-topup-reason');
  const strength = strengths.getByRole('textbox', { name: /Fachliche Stärken/, includeHidden: true });
  const empty = strengths.getByRole('textbox', { name: /Persönliche Stärken/, includeHidden: true });
  // am Bildschirm keine zweite Fassung; ein leeres Feld hat gar keine
  for (const box of [strength, reason]) { await expect(printCopy(box)).toHaveCount(1); await expect(printCopy(box)).toBeHidden(); }
  await expect(printCopy(empty)).toHaveCount(0);
  await page.emulateMedia({ media: 'print' });
  await expect(strength).toBeHidden();
  await expect(printCopy(strength)).toBeVisible();
  expect(await printCopy(strength).evaluate((el) => el.innerText)).toBe(LONG);
  expect(await printCopy(strength).evaluate((el) => el.offsetHeight)).toBeGreaterThan(120);
  // ein leeres Feld druckt weiter als leeres Feld
  await expect(empty).toBeVisible();
  await expect(reason).toBeHidden();
  await expect(printCopy(reason)).toBeVisible();
  expect(await printCopy(reason).evaluate((el) => el.innerText)).toBe(LONG);
  await page.emulateMedia({ media: 'screen' });
  await expect(printCopy(strength)).toBeHidden();
  await expect(strength).toBeHidden(); // Schritt 4 ist am Bildschirm weiter ausgeblendet
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  expect(await readDoc(path)).toEqual(before);
  expect(guard.errors).toEqual([]);
});
