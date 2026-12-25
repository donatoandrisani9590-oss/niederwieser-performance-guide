// UX U3: Im geführten Ablauf der Beurteilung steht der Ergebnis-Kasten (GPS) unter 1024 px erst im letzten Schritt,
// unter „Feedback“, wie in der Selbstreflexion. Früher stand er außerhalb der Abschnitte zwischen Kompetenzen und
// Stärken und war deshalb in jedem Schritt zu sehen, in den Schritten 4 bis 6 sogar vor dem Abschnitt. Ohne geführten
// Ablauf und im Druck bleibt er nach den Kompetenzen, ab 1024 px in der Seitenleiste. Nur Darstellung, nichts wird
// gespeichert.
import { test, expect, seed, USERS, login, readDoc } from './helpers.mjs';
import { YEAR } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });

// Der Kasten hat die Überschrift „Ergebnis“; gezählt werden nur sichtbare (die Seitenleiste ist unter 1024 px ausgeblendet)
const result = (page) => page.getByRole('heading', { level: 2, name: 'Ergebnis', exact: true }).filter({ visible: true });
const edge = (loc, side) => loc.evaluate((el, side) => el.getBoundingClientRect()[side] + window.scrollY, side);
// Lage des sichtbaren Kastens zwischen zwei Abschnitten (Oberkante unter dem einen, vor dem anderen)
async function between(page, after, before) {
  await expect(result(page)).toHaveCount(1);
  const top = await edge(result(page), 'top');
  expect(top, `Ergebnis nach ${after}`).toBeGreaterThanOrEqual(await edge(page.getByTestId(after), 'bottom'));
  if (before) expect(top, `Ergebnis vor ${before}`).toBeLessThan(await edge(page.getByTestId(before), 'top'));
}

test('Beurteilung im geführten Ablauf: Ergebnis erst im letzten Schritt unter „Feedback“, ohne Ablauf und im Druck nach den Kompetenzen', async ({ page, guard }) => {
  const path = 'teamAppraisals/ap-david-draft';
  const before = await readDoc(path);
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 1 von 6', { timeout: 20000 });
  await expect(page.getByTestId('self-note')).toBeVisible({ timeout: 20000 });

  // Handy, Schritt für Schritt: in den Schritten 1 bis 5 kein Ergebnis-Kasten, weder vor noch unter dem Abschnitt
  await expect(result(page)).toHaveCount(0);
  for (const n of [2, 3, 4, 5]) {
    await page.getByTestId('step-next').click();
    await expect(page.getByTestId('step-count')).toHaveText(`Schritt ${n} von 6`);
    await expect(result(page), `kein Ergebnis in Schritt ${n}`).toHaveCount(0);
  }
  // letzter Schritt: der Kasten steht unter dem Abschnitt „Feedback“
  await page.getByTestId('step-next').click();
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 6 von 6');
  await between(page, 'sec-feedback');

  // Druck wie bisher: alle Abschnitte, der Kasten genau einmal nach den Kompetenzen
  await page.emulateMedia({ media: 'print' });
  await between(page, 'sec-comps', 'sec-strengths');
  await page.emulateMedia({ media: 'screen' });

  // Tablet (unter 1024 px) gilt dasselbe: im letzten Schritt unter „Feedback“, in Schritt 4 nicht
  await page.setViewportSize({ width: 820, height: 1180 });
  await between(page, 'sec-feedback');
  await page.getByTestId('step-flow').getByRole('button', { name: /^Stärken und Entwicklung/ }).click();
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 4 von 6');
  await expect(result(page)).toHaveCount(0);

  // Rechner: das Ergebnis steht in jedem Schritt in der Seitenleiste
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(result(page)).toHaveCount(1);
  await expect(page.locator('aside').getByRole('heading', { level: 2, name: 'Ergebnis', exact: true })).toBeVisible();

  // Handy, alles auf einer Seite: der Kasten bleibt, wo er war (nach den Kompetenzen, vor den Stärken)
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByTestId('step-open').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Alles auf einer Seite' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await between(page, 'sec-comps', 'sec-strengths');

  // nur Darstellung: nichts geändert, nichts gespeichert
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  expect(await readDoc(path)).toEqual(before);
  expect(guard.errors).toEqual([]);
});
