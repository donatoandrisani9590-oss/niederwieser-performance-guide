// Neue App: ruhigere Bögen (Rollen-Durchgang vom 21.12.2026, docs/konzept/ANALYSE-ROLLEN-2026-12.md). U7 Work-Life-Balance als
// eine Liste, U9 interne Notiz am Handy zum Aufklappen, U10 „keine Ziele“ unter der Liste, U13 Hinweise zwischen Beschriftung
// und Feld, U14 eine Leiste für alle Schalter, U15 offene Punkte am Abschnitt, U16 Karriere aus der Selbstreflexion, U19 ruhige
// Meldung ohne Zielvereinbarung, M2 ein Kasten nach dem Abschicken. Alles nur Anzeige: beim Ansehen wird nichts geschrieben.
import { test, expect, seed, USERS, nav, login, axe, readDoc, patchDoc } from './helpers.mjs';
import { YEAR, PREV_YEAR, listDocs, createUser } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });

const snapshot = async () => JSON.stringify([await listDocs('teamMembers'), await listDocs('teamAppraisals')]);
const CLARA = { id: 'tm-clara', email: 'test.c.beispiel@niederwiesergroup.com', password: 'Test-1234', name: 'Clara Beispiel' };
const DAVID = { id: 'tm-david', email: 'test.d.muster@niederwiesergroup.com', password: 'Test-1234', name: 'David Muster' };
async function account(p) {
  await createUser({ email: p.email, password: p.password, name: p.name, verified: true });
  await patchDoc('teamMembers/' + p.id, { email: p.email });
}
async function openReview(page, q = `m=tm-clara&jahr=${YEAR}&id=ap-clara-review`) {
  await login(page, USERS.managerA);
  await page.goto('/team/beurteilung?' + q);
  await expect(page.getByTestId('sec-talk')).toBeVisible({ timeout: 20000 });
}
const toStep = async (page, n) => { await page.getByTestId('step-open').click(); await page.getByTestId('step-list').getByRole('button').nth(n - 1).click(); await expect(page.getByTestId('step-count')).toContainText(`Schritt ${n} `); };

test('U16: Karriere zeigt, was die Person selbst angekreuzt und dazu geschrieben hat; das Kreuz der Führungskraft bleibt ihre Sache', async ({ page, guard }) => {
  const self = await readDoc('teamAppraisals/ap-clara-self');
  await patchDoc('teamAppraisals/ap-clara-self', { careerChecks: [false, true, false], formData: { ...self.formData, careerComment: 'Gern im Bereich Einkauf Bozen' } });
  const before = await snapshot();
  await openReview(page);
  const sec = page.getByTestId('sec-career');
  await expect(sec.getByTestId('self-career')).toHaveCount(0);
  await sec.getByTestId('hint-self').click();
  await expect(sec.getByTestId('self-career')).toHaveCount(1);
  const row = sec.locator('li').filter({ has: page.getByTestId('self-career') });
  await expect(sec.locator('li label').nth(1)).toContainText('Selbstreflexion');
  await expect(row.getByRole('checkbox')).not.toBeChecked(); // nur Anzeige, nichts vorausgewählt
  await expect(sec.getByTestId('self-career-note')).toContainText('Gern im Bereich Einkauf Bozen');
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
  await page.emulateMedia({ media: 'print' });
  await expect(sec.getByTestId('self-career')).toBeHidden();
  await expect(sec.getByTestId('self-career-note')).toBeHidden();
  await page.emulateMedia({ media: 'screen' });
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('U12: Ziele der Selbstreflexion ohne Gegenstück stehen gesammelt unter der Liste, die anderen direkt am Ziel', async ({ page, guard }) => {
  await patchDoc('teamAppraisals/ap-clara-self', { goals: [{ id: 1, name: ' lieferantenbasis  Erweitern', weight: 50, achievement: 105 }, { id: 2, name: 'Eigenes Projekt', weight: 50, achievement: 80 }] });
  await openReview(page);
  await page.getByTestId('sec-goals').getByTestId('hint-self').click();
  await expect(page.getByTestId('self-goal')).toHaveText(['Selbsteinschätzung: 105 %']);
  await expect(page.getByTestId('self-goals')).toContainText('Weitere Ziele aus der Selbstreflexion');
  await expect(page.getByTestId('self-goals')).toContainText('Eigenes Projekt: 80 %');
  await expect(page.getByTestId('self-goals')).not.toContainText('rweitern');
  expect(guard.errors).toEqual([]);
});

test('U7 und U8: Work-Life-Balance ist eine Liste zum Anklicken, die gewählte Stufe ist markiert; mit der Tastatur bedienbar', async ({ page, guard }) => {
  await openReview(page);
  const wlb = page.getByTestId('sec-feedback').getByTestId('wlb');
  await expect(wlb.getByRole('listitem')).toHaveCount(5);
  await expect(wlb.getByRole('button')).toHaveCount(5);
  await expect(wlb.getByRole('button', { name: /: 4$/ })).toHaveAttribute('aria-pressed', 'true');
  await wlb.getByRole('button', { name: /: 2$/ }).focus();
  await page.keyboard.press('Enter');
  await expect(wlb.getByRole('button', { name: /: 2$/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(wlb.getByRole('button', { name: /: 4$/ })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('form-dirty')).toBeVisible();
  await expect(page.getByTestId('sec-feedback')).toContainText('was der Mitarbeiter im Gespräch zu diesen Fragen sagt');
  expect(guard.errors).toEqual([]);
});

test('U13: Selbstreflexion und Vorjahr stehen zwischen der Beschriftung und dem Feld', async ({ page, guard }) => {
  await openReview(page);
  const sec = page.getByTestId('sec-strengths');
  await sec.getByTestId('hint-prev').click();
  await sec.getByTestId('hint-self').click();
  const top = async (loc) => (await loc.boundingBox()).y;
  const label = sec.getByText(/^Fachliche Stärken/).first(), box = sec.getByRole('textbox', { name: /Fachliche Stärken/ });
  const mine = sec.getByTestId('self-strength').first(), last = sec.getByTestId('last-year').first();
  expect(await top(label)).toBeLessThan(await top(mine));
  expect(await top(mine)).toBeLessThan(await top(box));
  expect(await top(last)).toBeLessThan(await top(box));
  expect(guard.errors).toEqual([]);
});

test('U15: Was noch fehlt, steht am Abschnitt und verschwindet, sobald es eingetragen ist; nicht im Lesemodus und nicht im Druck', async ({ page, guard }) => {
  await openReview(page, `m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  const gap = page.getByTestId('sec-goals').getByTestId('section-gap');
  await expect(gap).toHaveText('Noch offen: 1 von 1 Zielen ohne Zielerreichung');
  await expect(page.getByTestId('sec-strengths').getByTestId('section-gap')).toHaveText('Noch offen: Keine Entwicklungsmaßnahme');
  await expect(page.getByTestId('sec-talk').getByTestId('section-gap')).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
  await page.emulateMedia({ media: 'print' });
  await expect(gap).toBeHidden();
  await page.emulateMedia({ media: 'screen' });
  await page.getByTestId('sec-goals').getByLabel(/Erreichung/).first().fill('100');
  await expect(gap).toHaveCount(0);
  expect(guard.errors).toEqual([]);
});

test('U19: Ohne Zielvereinbarung wird der Hinweis ruhig, sobald Ziele eingetragen sind', async ({ page, guard }) => {
  await openReview(page);
  const note = page.getByTestId('take-goals');
  await expect(note).toHaveText(`Für ${YEAR} gab es keine Zielvereinbarung.`);
  await expect(note).not.toHaveClass(/border-warn/);
  expect(guard.errors).toEqual([]);
});

test.describe('Handy', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test('U14 und U9: Schalter und interne Notiz klappen auf, die Selbstreflexion ist aus jedem Schritt erreichbar; eine ungespeicherte Notiz bleibt', async ({ page, guard }) => {
    await login(page, USERS.managerA);
    await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
    await expect(page.getByTestId('step-count')).toHaveText('Schritt 1 von 6', { timeout: 20000 });
    const bar = page.getByTestId('context-bar'), more = page.getByTestId('hint-more');
    await expect(bar.getByRole('checkbox')).toHaveCount(0);
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    expect((await more.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await more.click();
    await expect(bar.getByRole('checkbox')).toHaveCount(2);
    await bar.getByText(`Vorjahr ${PREV_YEAR} einblenden`).click();
    await expect(bar.getByRole('checkbox', { name: `Vorjahr ${PREV_YEAR} einblenden` })).toBeChecked();
    expect(await axe(page)).toEqual([]);
    // ein Abschnitt aus: der Schalter oben sagt „teilweise“
    await toStep(page, 3);
    await page.getByTestId('sec-comps').getByTestId('hint-prev').click();
    await expect(bar).toContainText('(teilweise)');
    // Selbstreflexion danebenlegen aus dem Menü der Fußleiste
    await page.getByRole('button', { name: 'Weitere Aktionen' }).click();
    await page.getByRole('menuitem', { name: 'Selbstreflexion danebenlegen' }).click();
    await expect(page.getByTestId('self-peek')).toContainText('Lieferantenbasis erweitern');
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('self-peek')).toHaveCount(0);
    // Interne Notiz: eine Zeile, zugeklappt geht nichts verloren
    await toStep(page, 6);
    const toggle = page.getByTestId('note-toggle'), text = page.getByTestId('internal-note').locator('textarea');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(text).toBeHidden();
    await toggle.click();
    await text.fill('Nur für mich');
    await toggle.click();
    await expect(text).toBeHidden();
    await expect(toggle).toContainText('Nicht gespeichert');
    await toggle.click();
    await expect(text).toHaveValue('Nur für mich');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    expect(guard.errors).toEqual([]);
  });
});

test('M2 und U15: Selbstreflexion abgeschickt: ein Kasten statt zwei, keine Liste offener Punkte; im Entwurf stehen sie am Abschnitt', async ({ page, guard }) => {
  await account(CLARA);
  const before = await snapshot();
  await login(page, CLARA);
  await page.goto('/ich/selbstreflexion');
  await expect(page.getByTestId('sec-about')).toBeVisible({ timeout: 20000 });
  await expect(page.getByTestId('self-submitted')).toHaveCount(1);
  await expect(page.getByTestId('self-who').getByTestId('self-submitted')).toContainText(`10.11.${YEAR}`);
  await expect(page.getByTestId('section-gap')).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('U10: Gibt es vereinbarte Ziele, steht „keine Ziele“ unter der Liste statt darüber', async ({ page, guard }) => {
  await account(DAVID);
  await login(page, DAVID);
  await page.goto('/ich/selbstreflexion');
  const sec = page.getByTestId('sec-goals');
  await expect(sec).toBeVisible({ timeout: 20000 });
  const off = sec.getByRole('checkbox').last();
  const goal = sec.getByRole('textbox').first();
  expect((await goal.boundingBox()).y).toBeLessThan((await off.boundingBox()).y);
  await expect(page.getByTestId('sec-strengths').getByTestId('section-gap')).toContainText('Noch leer (alles freiwillig):');
  expect(guard.errors).toEqual([]);
});
