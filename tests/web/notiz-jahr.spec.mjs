// Neue App, Ausbau: interne Notiz zur Beurteilung (eigene Sammlung managerNotes) und Jahr abschließen (cycleLocks).
// Keine vorhandene Unterlage wird dafür angefasst.
import { test, expect, seed, USERS, nav, login, axe, readDoc, patchDoc } from './helpers.mjs';
import { YEAR, PREV_YEAR, listDocs, createUser } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
const snapshot = async () => JSON.stringify([await listDocs('teamMembers'), await listDocs('teamAppraisals')]);
const FS = 'http://127.0.0.1:8080/v1/projects/performance-manager-b0967/databases/(default)/documents';
const AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const token = async (user) => (await (await fetch(`${AUTH}/accounts:signInWithPassword?key=fake-api-key`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: user.email, password: user.password, returnSecureToken: true }) })).json());
const readAs = async (user, path) => (await fetch(`${FS}/${path}`, { headers: { authorization: 'Bearer ' + (await token(user)).idToken } })).status;

test('Interne Notiz: nur die verfassende Führungskraft liest sie; Mitarbeiter und andere Führungskräfte nicht', async ({ page }) => {
  const before = await snapshot();
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
  const box = page.getByTestId('internal-note');
  await expect(box).toContainText('Nur du siehst diese Notiz', { timeout: 15000 });
  const text = box.getByRole('textbox', { name: 'Interne Notiz' });
  await expect(text).toBeEnabled();
  await expect(box.getByRole('button', { name: 'Notiz speichern' })).toBeDisabled();
  await text.fill('Gehaltswunsch offen angesprochen, im März nachfassen.');
  expect(await axe(page)).toEqual([]);
  await box.getByRole('button', { name: 'Notiz speichern' }).click();
  await expect(box.getByTestId('note-when')).toContainText('Zuletzt gespeichert am');
  await page.reload();
  await expect(page.getByTestId('internal-note').getByRole('textbox', { name: 'Interne Notiz' })).toHaveValue('Gehaltswunsch offen angesprochen, im März nachfassen.', { timeout: 15000 });

  // Die Beurteilung und alle anderen Unterlagen sind unverändert; die Notiz liegt in ihrer eigenen Sammlung
  expect(await snapshot()).toBe(before);
  const anna = (await token(USERS.managerA)).localId;
  const note = await readDoc(`managerNotes/ap-clara-review_${anna}`);
  expect(note).toMatchObject({ appraisalId: 'ap-clara-review', employeeId: 'tm-clara', userId: anna, by: USERS.managerA.email, note: 'Gehaltswunsch offen angesprochen, im März nachfassen.' });

  // Wer darf lesen? Verfasserin und HR ja; andere Führungskraft und die beurteilte Person nein (auch nach dem Teilen)
  const CLARA = { email: 'test.c.beispiel@niederwiesergroup.com', password: 'Test-1234', name: 'Clara Beispiel' };
  await createUser(CLARA);
  await patchDoc('teamMembers/tm-clara', { email: CLARA.email });
  await patchDoc('teamAppraisals/ap-clara-review', { sharedWithEmployee: true });
  const path = `managerNotes/ap-clara-review_${anna}`;
  expect([await readAs(USERS.managerA, path), await readAs(USERS.hr, path), await readAs(USERS.managerB, path), await readAs(CLARA, path)]).toEqual([200, 200, 403, 403]);

  // Neuer Bogen ohne gespeicherte Unterlage: Notiz erst nach dem ersten Speichern
  await page.goto(`/team/beurteilung?m=tm-emil&jahr=${YEAR}`);
  await expect(page.getByTestId('note-later')).toHaveText('Verfügbar, sobald der Bogen einmal gespeichert ist.', { timeout: 15000 });
});

test('HR schließt ein Jahr ab: Führungskräfte können die Bögen nur noch ansehen; HR öffnet wieder', async ({ page, browser }) => {
  const before = await snapshot();
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await page.getByRole('group', { name: 'Jahr' }).getByRole('button', { name: PREV_YEAR }).click();
  const lock = page.getByTestId('year-lock');
  await lock.getByRole('button', { name: `Jahr ${PREV_YEAR} abschließen` }).click();
  const dialog = page.getByRole('dialog', { name: `Beurteilungsjahr ${PREV_YEAR} abschließen?` });
  await expect(dialog).toContainText('nur noch ansehen');
  expect(await axe(page)).toEqual([]);
  await dialog.getByRole('button', { name: 'Abschließen', exact: true }).click();
  await expect(lock).toContainText(`${PREV_YEAR} ist abgeschlossen`);
  // die Anzeige ist schneller als der Server: auf den gespeicherten Stand warten
  await expect.poll(async () => (await readDoc('cycleLocks/' + PREV_YEAR))?.closed).toBe(true);
  expect(await readDoc('cycleLocks/' + PREV_YEAR)).toMatchObject({ year: PREV_YEAR, closed: true, closedBy: USERS.hr.email });
  // Das laufende Jahr ist davon nicht berührt
  await page.getByRole('group', { name: 'Jahr' }).getByRole('button', { name: YEAR, exact: true }).click();
  await expect(lock.getByRole('button', { name: `Jahr ${YEAR} abschließen` })).toBeVisible();

  // Führungskraft: Bogen des abgeschlossenen Jahres zeigt den Hinweis und speichert nichts
  const context = await browser.newContext({ baseURL: 'http://127.0.0.1:5174', viewport: { width: 1440, height: 900 }, locale: 'de-DE' });
  const fk = await context.newPage();
  await login(fk, USERS.managerA);
  await fk.goto(`/team/beurteilung?m=tm-clara&jahr=${PREV_YEAR}&id=ap-clara-review-prev`);
  await expect(fk.getByTestId('year-locked')).toContainText(`Das Jahr ${PREV_YEAR} ist abgeschlossen`, { timeout: 15000 });
  expect(await axe(fk)).toEqual([]);
  // Seit dem UX-Auftrag vom 03.12.2026 (Punkt 1) öffnet eine abgeschlossene Beurteilung im Lesemodus. Im gesperrten
  // Jahr gibt es für die Führungskraft auch kein „Bearbeiten“: nichts lässt sich ändern oder speichern.
  await expect(fk.getByTestId('form-readonly')).toContainText('Das Jahr ist gesperrt');
  await expect(fk.getByTestId('form-edit')).toHaveCount(0);
  await expect(fk.getByRole('button', { name: 'Entwurf speichern' })).toHaveCount(0);
  await expect(fk.getByRole('button', { name: 'Abschließen', exact: true })).toHaveCount(0);
  await expect(fk.locator('textarea').first()).toHaveAttribute('readonly', '');
  expect(await snapshot()).toBe(before);
  // Bogen des laufenden Jahres bleibt frei
  await fk.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
  await expect(fk.getByTestId('internal-note')).toBeVisible({ timeout: 15000 });
  await expect(fk.getByTestId('year-locked')).toHaveCount(0);
  await context.close();

  // HR öffnet das Jahr wieder
  await page.getByRole('group', { name: 'Jahr' }).getByRole('button', { name: PREV_YEAR }).click();
  await lock.getByRole('button', { name: `Jahr ${PREV_YEAR} wieder öffnen` }).click();
  await page.getByRole('dialog', { name: `Beurteilungsjahr ${PREV_YEAR} wieder öffnen?` }).getByRole('button', { name: 'Wieder öffnen', exact: true }).click();
  await expect(lock.getByRole('button', { name: `Jahr ${PREV_YEAR} abschließen` })).toBeVisible();
  await expect.poll(async () => (await readDoc('cycleLocks/' + PREV_YEAR))?.closed).toBe(false);
  expect(await readDoc('cycleLocks/' + PREV_YEAR)).toMatchObject({ closed: false, reopenedBy: USERS.hr.email });
  // Nur HR darf abschließen: Eine Führungskraft kann die Sperre nicht schreiben
  const t = (await token(USERS.managerA)).idToken;
  const res = await fetch(`${FS}/cycleLocks/${YEAR}`, { method: 'PATCH', headers: { authorization: 'Bearer ' + t, 'content-type': 'application/json' }, body: JSON.stringify({ fields: { year: { stringValue: YEAR }, closed: { booleanValue: true } } }) });
  expect(res.status).toBe(403);
  expect(await snapshot()).toBe(before);
});

test('Abgeschlossenes Jahr: auch die eigene Selbstreflexion lässt sich nur noch ansehen', async ({ page }) => {
  const { setDoc } = await import('../e2e/seed.mjs');
  const DAVID = { email: 'test.d.muster@niederwiesergroup.com', password: 'Test-1234', name: 'David Muster' };
  await createUser(DAVID);
  await patchDoc('teamMembers/tm-david', { email: DAVID.email });
  await setDoc('cycleLocks/' + YEAR, { year: YEAR, closed: true, closedAt: `${YEAR}-11-30T08:00:00.000Z`, closedBy: USERS.hr.email });
  const before = JSON.stringify(await readDoc('teamAppraisals/ap-david-self-draft'));
  await login(page, DAVID);
  await page.goto('/ich/selbstreflexion');
  await expect(page.getByTestId('year-locked')).toContainText(`Das Jahr ${YEAR} ist abgeschlossen`, { timeout: 15000 });
  expect(await axe(page)).toEqual([]);
  await page.getByTestId('sec-strengths').locator('input, textarea').first().fill('Nach dem Abschluss geändert');
  await page.getByRole('button', { name: 'Entwurf speichern' }).click();
  await expect(page.getByRole('status').filter({ hasText: `Das Jahr ${YEAR} ist abgeschlossen. Es wurde nichts gespeichert.` })).toBeVisible();
  expect(JSON.stringify(await readDoc('teamAppraisals/ap-david-self-draft'))).toBe(before);
});
