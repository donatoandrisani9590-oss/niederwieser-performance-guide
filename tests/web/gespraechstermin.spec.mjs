// Gesprächstermin für den Mitarbeiter (Januar-Paket, 24.12.2026, docs/konzept/JANUAR-PAKET.md): Der mit „Termin planen“
// eingetragene Termin steht in „Mein Bereich“ und auf der Startseite, nur lesend. Das Datum aus dem Bogen erscheint nie.
import { test, expect, seed, login, axe, patchDoc } from './helpers.mjs';
import { YEAR, NEXT_YEAR, createUser, listDocs } from '../e2e/seed.mjs';

const DAVID = { email: 'test.d.muster@niederwiesergroup.com', password: 'Test-1234', name: 'David Muster' };
const on = (page) => page.addInitScript(() => { try { window.sessionStorage.setItem('nw_web_gespraechstermin', '1'); } catch { /* ohne Speicher bleibt der Schalter aus */ } });
const snapshot = async () => JSON.stringify([await listDocs('teamMembers'), await listDocs('teamAppraisals')]);
const AT = new Date(`${NEXT_YEAR}-01-14T14:00:00`).toISOString();
const manual = { scheduledAt: AT, scheduledSource: 'manual', scheduledByName: 'Anna Testleiterin' };
async function start(page, member, { verified = true, now = `${YEAR}-12-24T10:00:00` } = {}) {
  await createUser({ ...DAVID, verified });
  await patchDoc('teamMembers/tm-david', { email: DAVID.email, ...member });
  await page.clock.setFixedTime(new Date(now));
  await login(page, DAVID);
  await expect(page.getByTestId('start-lead')).not.toHaveText('Das steht für dich an.', { timeout: 15000 });
}
const openMe = async (page) => { await page.goto('/ich'); await expect(page.getByTestId('my-area')).toBeVisible({ timeout: 15000 }); };
const line = (page) => page.getByTestId('row-meeting');

test.beforeEach(async () => { await seed(); });

test('Eingetragener Termin: Tag, Uhrzeit und Name auf der Startseite und in „Mein Bereich“, nichts wird geschrieben', async ({ page, guard }) => {
  await on(page);
  await start(page, manual);
  const before = await snapshot();
  const day = new Date(AT).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const note = page.getByTestId('my-meeting');
  await expect(note).toContainText(`Dein Gespräch zum Jahr ${YEAR}`);
  await expect(note).toContainText(`${day}, 14:00 Uhr`);
  await expect(note).toContainText('Eingetragen von Anna Testleiterin');
  await expect(page.getByTestId('start-lead')).toHaveText('Ein Punkt steht für dich an.'); // nur die Selbstreflexion, der Termin zählt nicht mit
  expect(await axe(page)).toEqual([]);
  await note.click();
  await expect(page).toHaveURL(/\/ich$/);
  await expect(line(page)).toContainText(`${day}, 14:00 Uhr`, { timeout: 15000 });
  await expect(page.getByTestId(`my-year-${YEAR}`).getByRole('list').first().locator('> [role="listitem"]')).toHaveText([/^Zielvereinbarung/, /^Selbstreflexion/, /^Gespräch/, /^Beurteilung/]);
  expect(await axe(page)).toEqual([]);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('Kein Termin zu sehen: ohne Schalter, mit dem Datum aus dem Bogen und nach geführtem Gespräch', async ({ page }) => {
  await start(page, manual);
  await expect(page.getByTestId('my-meeting')).toHaveCount(0);
  await openMe(page);
  await expect(line(page)).toHaveCount(0);
  await on(page);
  await openMe(page);
  await expect(line(page)).toBeVisible();
  for (const change of [{ scheduledSource: 'form' }, { scheduledSource: 'manual', meetingsByYear: { [YEAR]: { reviewDone: true } } }]) {
    await patchDoc('teamMembers/tm-david', change);
    await openMe(page);
    await expect(line(page)).toHaveCount(0);
  }
});

test('Der Tag ist vorbei und das Gespräch nicht vermerkt: in „Mein Bereich“ in der Vergangenheit, auf der Startseite nichts', async ({ page }) => {
  await on(page);
  await start(page, manual, { now: `${NEXT_YEAR}-01-16T10:00:00` });
  await expect(page.getByTestId('my-meeting')).toHaveCount(0);
  await openMe(page);
  await expect(line(page)).toContainText(/War für .*14\. Januar .*, 14:00 Uhr eingetragen/);
});

test('Adresse nicht bestätigt: Der Termin bleibt verborgen wie alles andere von der Führungskraft', async ({ page }) => {
  test.skip(!!process.env.NW_RULES, 'Ab Stufe 1c gibt es keine unbestätigten Konten mit Zugriff; die App zeigt dann die Seite zur Bestätigung');
  await on(page);
  await start(page, manual, { verified: false });
  await expect(page.getByTestId('my-meeting')).toHaveCount(0);
  await openMe(page);
  await expect(line(page)).toHaveCount(0);
});
