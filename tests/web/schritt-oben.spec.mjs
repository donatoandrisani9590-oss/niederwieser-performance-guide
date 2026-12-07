// UX U2: Nach „Weiter“ und „Zurück“ (und nach Sprüngen über „Alle Schritte“ und die Inhaltsleiste) beginnt der neue
// Schritt oben, der Tastatur-Fokus steht auf der Überschrift des neuen Abschnitts. Früher blieb die Seite am Handy dort
// stehen, wo man im vorigen Schritt war: Man landete mitten im neuen Inhalt oder an dessen Ende. Nur Darstellung,
// nichts wird gespeichert.
import { test, expect, seed, USERS, login, readDoc, patchDoc } from './helpers.mjs';
import { YEAR, createUser } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });

const LONG = ['Erste Zeile', 'Zweite Zeile', 'Dritte Zeile', 'Vierte Zeile', 'Fünfte Zeile', 'Sechste Zeile', 'Siebte Zeile'].join('\n');
const fill = async (path, values) => { const d = await readDoc(path); await patchDoc(path, { formData: { ...d.formData, ...values } }); };
// Lage des Abschnitts n: Oberkante seiner Karte, Unterkante des Kopfs des Ablaufs (am Handy fest oben) und wie weit gerollt ist
const place = (page, n) => page.evaluate((n) => {
  const sec = document.getElementById(`flow-sec-${n}`).getBoundingClientRect();
  const head = document.getElementById('step-flow').getBoundingClientRect();
  return { top: Math.round(sec.top), head: Math.round(head.bottom), y: Math.round(window.scrollY) };
}, n);
const toBottom = async (page) => {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  expect((await place(page, 1)).y, 'Seite ist nach unten gerollt').toBeGreaterThan(400);
};
const heading = (page, n, name) => page.locator(`#flow-sec-${n}`).getByRole('heading', { level: 2, name });
// Am Handy: Die Karte des Abschnitts beginnt direkt unter dem festen Kopf des Ablaufs, nichts davon ist verdeckt
async function startsOnTop(page, n, name) {
  await expect.poll(async () => { const p = await place(page, n); return p.top >= p.head && p.top <= p.head + 24; }, { message: `Abschnitt ${n} beginnt oben` }).toBe(true);
  await expect(heading(page, n, name)).toBeFocused();
}

test('Beurteilung am Handy: nach „Weiter“, „Zurück“ und „Alle Schritte“ beginnt der Schritt oben, der Fokus steht auf der Überschrift', async ({ page, guard }) => {
  const path = 'teamAppraisals/ap-david-draft';
  await fill(path, { strengths1: LONG, strengths2: LONG, feedbackQ1: LONG, feedbackQ2: LONG, feedbackQ3: LONG });
  const before = await readDoc(path);
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 1 von 6', { timeout: 20000 });
  await expect(page.getByTestId('self-note')).toBeVisible({ timeout: 20000 });
  for (const n of [2, 3]) {
    await page.getByTestId('step-next').click();
    await expect(page.getByTestId('step-count')).toHaveText(`Schritt ${n} von 6`);
  }
  await startsOnTop(page, 3, 'Kompetenzen');
  // langer Schritt (zehn Kompetenzen): ganz nach unten, dann „Weiter“
  await toBottom(page);
  await page.getByTestId('step-next').click();
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 4 von 6');
  await startsOnTop(page, 4, 'Stärken und Entwicklung');
  // „Zurück“ vom Ende des Schritts
  await toBottom(page);
  await page.getByTestId('form-bar').getByRole('button', { name: 'Zurück' }).click();
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 3 von 6');
  await startsOnTop(page, 3, 'Kompetenzen');
  // Sprung über die Liste aller Schritte
  await toBottom(page);
  await page.getByTestId('step-open').click();
  await page.getByTestId('step-list').getByRole('button').nth(5).click();
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 6 von 6');
  await startsOnTop(page, 6, 'Feedback des Mitarbeiters');
  // nur Darstellung: nichts geändert, nichts gespeichert
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  expect(await readDoc(path)).toEqual(before);
  expect(guard.errors).toEqual([]);
});

test('Selbstreflexion am Handy mit reduzierter Bewegung: der neue Schritt steht sofort oben, ohne weiches Rollen', async ({ page, guard }) => {
  await createUser({ email: 'test.d.muster@niederwiesergroup.com', password: 'Test-1234', name: 'David Muster', verified: true });
  await patchDoc('teamMembers/tm-david', { email: 'test.d.muster@niederwiesergroup.com' });
  const path = 'teamAppraisals/ap-david-self-draft';
  await fill(path, { strengths1: LONG, strengths2: LONG, development1: LONG, development2: LONG });
  const before = await readDoc(path);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await login(page, { email: 'test.d.muster@niederwiesergroup.com', password: 'Test-1234' });
  await page.goto('/ich/selbstreflexion');
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 1 von 6', { timeout: 20000 });
  for (const n of [2, 3]) {
    await page.getByTestId('step-next').click();
    await expect(page.getByTestId('step-count')).toHaveText(`Schritt ${n} von 6`);
  }
  await toBottom(page);
  await page.getByTestId('step-next').click();
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 4 von 6');
  // Ohne weiches Rollen ist die Lage nach zwei Bildern endgültig (bewusst ohne Wiederholen)
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const p = await place(page, 4);
  expect(p.top >= p.head && p.top <= p.head + 24, `Abschnitt 4 beginnt oben (${JSON.stringify(p)})`).toBe(true);
  await expect(heading(page, 4, 'Stärken und Entwicklungsfelder')).toBeFocused();
  await toBottom(page);
  await page.getByTestId('form-bar').getByRole('button', { name: 'Zurück' }).click();
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 3 von 6');
  await startsOnTop(page, 3, 'Kompetenzen');
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  expect(await readDoc(path)).toEqual(before);
  expect(guard.errors).toEqual([]);
});

test('Rechner: „Weiter“ und die Inhaltsleiste zeigen den Kopf des neuen Abschnitts oben; alles auf einer Seite rollt die Leiste wie bisher', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  const outline = page.getByTestId('flow-outline');
  await expect(outline.getByRole('button')).toHaveCount(6, { timeout: 20000 });
  // alles auf einer Seite: Sprung zum Abschnitt wie bisher, der Fokus geht zusätzlich auf die Überschrift
  await outline.getByRole('button', { name: 'Karriereperspektive' }).click();
  await expect(heading(page, 5, 'Karriereperspektive')).toBeInViewport();
  await expect(heading(page, 5, 'Karriereperspektive')).toBeFocused();
  // Schritt für Schritt: vom Ende eines langen Schritts weiter
  await page.getByTestId('step-flow').getByRole('button', { name: 'Schritt für Schritt' }).click();
  await outline.getByRole('button', { name: 'Kompetenzen' }).click();
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 3 von 6');
  await expect(heading(page, 3, 'Kompetenzen')).toBeFocused();
  await toBottom(page);
  await page.getByTestId('step-nav').getByRole('button', { name: 'Weiter' }).click();
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 4 von 6');
  const top = () => heading(page, 4, 'Stärken und Entwicklung').evaluate((el) => Math.round(el.getBoundingClientRect().top));
  await expect.poll(top, { message: 'Kopf des Abschnitts steht im oberen Drittel' }).toBeGreaterThan(0);
  await expect.poll(top).toBeLessThan(300);
  await expect(heading(page, 4, 'Stärken und Entwicklung')).toBeFocused();
  expect(guard.errors).toEqual([]);
});
