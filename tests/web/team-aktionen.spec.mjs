// Neue App, Etappe 2: Aktionen der Team-Übersicht. Geschrieben werden dieselben Felder wie in der bisherigen App.
import { test, expect, seed, USERS, nav, login, axe, readDoc, patchDoc, openOldApp, oldMemberRow } from './helpers.mjs';
import { YEAR, PREV_YEAR, listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });

const row = (page, id) => page.getByTestId('team-table').locator(`tr[data-member="${id}"]`);
const menu = async (page, id, name, item) => {
  await row(page, id).getByRole('button', { name: `Aktionen für ${name}` }).click();
  await page.getByRole('menuitem', { name: item, exact: true }).click();
};
async function openTeam(page, user) {
  await login(page, user);
  await nav(page).getByRole('link', { name: 'Mein Team' }).click();
  await expect(page.getByTestId('team-table')).toBeVisible({ timeout: 15000 });
}

test('Mitarbeiter anlegen: erscheint sofort, mit Zugangscode und Eigentümer; die bisherige App zeigt ihn auch', async ({ page, browser, guard }) => {
  await openTeam(page, USERS.managerA);
  const before = (await listDocs('teamMembers')).length;
  await page.getByRole('button', { name: 'Mitarbeiter hinzufügen' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Hinzufügen' })).toBeDisabled();
  await dialog.locator('#add-name').fill('Greta Neu');
  await dialog.locator('#add-pos').fill('Planerin');
  await dialog.locator('#add-email').fill('greta');
  await expect(dialog.getByRole('status')).toHaveText('Das ist keine gültige E-Mail-Adresse.');
  await expect(dialog.getByRole('button', { name: 'Hinzufügen' })).toBeDisabled();
  await dialog.locator('#add-email').fill('Greta.Neu@niederwiesergroup.com');
  expect(await axe(page)).toEqual([]);
  await dialog.getByRole('button', { name: 'Hinzufügen' }).click();
  await expect(page.getByTestId('team-table').locator('tbody tr')).toHaveCount(5);
  const docs = await listDocs('teamMembers');
  expect(docs).toHaveLength(before + 1);
  const id = docs.map((d) => d.name.split('/').pop()).find((x) => !x.startsWith('tm-'));
  const greta = await readDoc('teamMembers/' + id);
  const anna = (await readDoc('teamMembers/tm-clara')).userId;
  expect([greta.name, greta.position, greta.email, greta.userId, greta.ownerEmail, greta.department, greta.invitedAt, greta.lastReminderAt]).toEqual(['Greta Neu', 'Planerin', 'greta.neu@niederwiesergroup.com', anna, USERS.managerA.email, '', null, null]);
  expect(greta.accessCode).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  await expect(row(page, id).locator('[data-col="next"]')).toHaveText('Selbstreflexion anfordern');

  const old = await openOldApp(browser, USERS.managerA);
  await expect(old.getByText('5 Mitarbeiter')).toBeVisible();
  await expect(oldMemberRow(old, 'Greta Neu')).toBeVisible();
  await old.context().close();
  expect(guard.errors).toEqual([]);
});

test('Termin planen und löschen; „Gespräch geführt“ je Jahr, ohne den Haken eines anderen Jahres zu verlieren', async ({ page }) => {
  await openTeam(page, USERS.managerA);
  // David: kein Termin, Gespräch offen
  await expect(row(page, 'tm-david').locator('[data-col="meeting"]')).toHaveText('Offen');
  await menu(page, 'tm-david', 'David Muster', 'Termin planen');
  await page.getByRole('dialog').getByLabel('Datum und Uhrzeit').fill(`${YEAR}-12-05T14:30`);
  await page.getByRole('dialog').getByRole('button', { name: 'Termin speichern' }).click();
  await expect(row(page, 'tm-david').locator('[data-col="meeting"]')).toHaveText(`Termin 05.12.${YEAR}`);
  // Die Oberfläche zeigt eine Änderung sofort; auf dem Server steht sie einen Augenblick später
  await expect.poll(async () => (await readDoc('teamMembers/tm-david')).scheduledSource).toBe('manual');
  let david = await readDoc('teamMembers/tm-david');
  expect([david.scheduledSource, david.scheduledByName, new Date(david.scheduledAt).getFullYear()]).toEqual(['manual', 'Anna Testleiterin', Number(YEAR)]);

  await menu(page, 'tm-david', 'David Muster', 'Gespräch geführt');
  await expect(row(page, 'tm-david').locator('[data-col="meeting"]')).toHaveText('Geführt');
  await expect.poll(async () => (await readDoc('teamMembers/tm-david')).meetingDone).toBe(true);
  david = await readDoc('teamMembers/tm-david');
  expect([david.meetingDone, david.meetingDoneByName, david.meetingsByYear[YEAR].reviewDone, typeof david.meetingsByYear[YEAR].reviewDoneAt]).toEqual([true, 'Anna Testleiterin', true, 'string']);

  // Termin löschen nimmt den Haken nicht mit
  await menu(page, 'tm-david', 'David Muster', 'Termin ändern');
  await page.getByRole('dialog').getByRole('button', { name: 'Termin löschen' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Termin gelöscht' })).toBeVisible();
  david = await readDoc('teamMembers/tm-david');
  expect([david.scheduledAt, david.scheduledSource, david.meetingDone]).toEqual([null, null, true]);
  await expect(row(page, 'tm-david').locator('[data-col="meeting"]')).toHaveText('Geführt');

  // Clara hat ihren Haken für das laufende Jahr nur in den alten Feldern. Ein Haken im Vorjahr darf ihn nicht kosten.
  await page.getByRole('group', { name: 'Jahr' }).getByRole('button', { name: PREV_YEAR }).click();
  await expect(row(page, 'tm-clara').locator('[data-col="meeting"]')).toHaveText('Offen');
  await menu(page, 'tm-clara', 'Clara Beispiel', 'Gespräch geführt');
  await expect(row(page, 'tm-clara').locator('[data-col="meeting"]')).toHaveText('Geführt');
  await expect.poll(async () => !!(await readDoc('teamMembers/tm-clara')).meetingsByYear).toBe(true);
  const clara = await readDoc('teamMembers/tm-clara');
  expect([clara.meetingsByYear[PREV_YEAR].reviewDone, clara.meetingsByYear[YEAR].reviewDone, clara.meetingsByYear[YEAR].reviewDoneAt.slice(0, 10)]).toEqual([true, true, `${YEAR}-11-20`]);
  await page.getByRole('group', { name: 'Jahr' }).getByRole('button', { name: YEAR }).click();
  await expect(row(page, 'tm-clara').locator('[data-col="meeting"]')).toHaveText('Geführt');
});

test('E-Mail ergänzen und Beurteilung freigeben: die Person sieht genau die freigegebene Fassung; zurücknehmen blendet sie aus', async ({ page }) => {
  await patchDoc('teamMembers/tm-clara', { email: '' });
  await openTeam(page, USERS.managerA);
  // ohne Adresse ist die Freigabe gesperrt und sagt warum
  await row(page, 'tm-clara').getByRole('button', { name: 'Aktionen für Clara Beispiel' }).click();
  await expect(page.getByRole('menuitem', { name: 'Beurteilung freigeben' })).toHaveAttribute('aria-disabled', 'true');
  await page.getByRole('menuitem', { name: 'E-Mail ergänzen' }).click();
  await page.getByRole('dialog').getByLabel('E-Mail-Adresse').fill('Test.C.Beispiel@niederwiesergroup.com');
  await page.getByRole('dialog').getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'E-Mail für Clara Beispiel gespeichert' })).toBeVisible();
  expect((await readDoc('teamMembers/tm-clara')).email).toBe('test.c.beispiel@niederwiesergroup.com');

  await menu(page, 'tm-clara', 'Clara Beispiel', 'Beurteilung freigeben');
  await expect(page.getByRole('dialog')).toContainText('schreibgeschützte Fassung');
  await page.getByRole('dialog').getByRole('button', { name: 'Freigeben' }).click();
  await expect(row(page, 'tm-clara').locator('[data-col="review"]')).toContainText('Freigegeben');
  await expect.poll(async () => (await readDoc('teamAppraisals/ap-clara-review')).sharedWithEmployee).toBe(true);
  const shared = await readDoc('teamAppraisals/ap-clara-review');
  expect([shared.sharedWithEmployee, shared.sharedEmployeeEmail, shared.sharedWithEmployeeBy, shared.sharedSnapshot.gpsScore, shared.sharedSnapshot.versionHistory, shared.sharedSnapshot.id, shared.gpsScore])
    .toEqual([true, 'test.c.beispiel@niederwiesergroup.com', USERS.managerA.email, 3.9, undefined, undefined, 3.9]);
  await expect.poll(async () => (await listDocs('auditLog')).map((d) => d.fields.action?.stringValue).sort()).toEqual(['member_email_added', 'share_with_employee']);

  // Entwurf: Freigabe gesperrt
  await row(page, 'tm-david').getByRole('button', { name: 'Aktionen für David Muster' }).click();
  await expect(page.getByRole('menuitem', { name: 'Beurteilung freigeben' })).toHaveAttribute('aria-disabled', 'true');
  await page.keyboard.press('Escape');

  await menu(page, 'tm-clara', 'Clara Beispiel', 'Freigabe zurücknehmen');
  await page.getByRole('dialog').getByRole('button', { name: 'Freigabe zurücknehmen' }).click();
  await expect(row(page, 'tm-clara').locator('[data-col="review"]')).not.toContainText('Freigegeben');
  await expect.poll(async () => (await readDoc('teamAppraisals/ap-clara-review')).sharedWithEmployee).toBe(false);
  const revoked = await readDoc('teamAppraisals/ap-clara-review');
  expect([revoked.sharedWithEmployee, typeof revoked.sharedRevokedAt, revoked.sharedSnapshot.gpsScore]).toEqual([false, 'string', 3.9]);
});

test('Geteilte Mitarbeiterin: keine Freigabe durch die zweite Führungskraft; Handy zeigt das Menü in der Karte', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, USERS.managerA);
  await page.goto('/team');
  const card = page.getByTestId('team-cards').locator('li[data-member="tm-frieda"]');
  await card.getByRole('button', { name: 'Aktionen für Frieda Geteilt' }).click();
  await expect(page.getByRole('menuitem', { name: 'Termin planen' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Beurteilung freigeben' })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});

test('Mit einer zweiten Führungskraft teilen und das Teilen beenden; die geteilte Führungskraft kann die Teilen-Liste nicht ändern', async ({ page }) => {
  await openTeam(page, USERS.managerA);
  await menu(page, 'tm-emil', 'Emil Probe', 'Mit Führungskraft teilen');
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('E-Mail-Adresse der Führungskraft').fill('Test.FK.Bernd@niederwiesergroup.com');
  await dialog.getByRole('button', { name: 'Teilen', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'ist jetzt mit test.fk.bernd@niederwiesergroup.com geteilt' })).toBeVisible();
  await expect.poll(async () => (await readDoc('teamMembers/tm-emil')).sharedWith).toEqual([USERS.managerB.email]);
  // Frieda ist mit Anna geteilt: Die Teilen-Liste gehört Friedas Führungskraft, Anna kann sie nicht ändern
  await row(page, 'tm-frieda').getByRole('button', { name: 'Aktionen für Frieda Geteilt' }).click();
  await expect(page.getByRole('menuitem', { name: 'Termin planen' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: /entfernen|teilen/i })).toHaveCount(0);
  await page.keyboard.press('Escape');
  // Anna beendet das Teilen von Emil wieder und teilt erneut
  await menu(page, 'tm-emil', 'Emil Probe', 'Mit Führungskraft teilen');
  await page.getByRole('dialog').getByRole('button', { name: `Teilen mit ${USERS.managerB.email} beenden` }).click();
  await expect.poll(async () => (await readDoc('teamMembers/tm-emil')).sharedWith).toEqual([]);
  await menu(page, 'tm-emil', 'Emil Probe', 'Mit Führungskraft teilen');
  await page.getByRole('dialog').getByLabel('E-Mail-Adresse der Führungskraft').fill(USERS.managerB.email);
  await page.getByRole('dialog').getByRole('button', { name: 'Teilen', exact: true }).click();
  await expect.poll(async () => (await readDoc('teamMembers/tm-emil')).sharedWith).toEqual([USERS.managerB.email]);

  // Bernd sieht Emil jetzt als geteilt
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);
  await openTeam(page, USERS.managerB);
  await expect(row(page, 'tm-emil').locator('th')).toContainText('Geteilt');
  await expect(page.getByTestId('team-table').locator('tbody tr')).toHaveCount(2);
});

test('Mitarbeiter entfernen: Name eintippen, Sicherungsdatei, erst Papierkorb, dann löschen; fremde Unterlagen bleiben', async ({ page }) => {
  await openTeam(page, USERS.managerA);
  const docsBefore = (await listDocs('teamAppraisals')).map((d) => d.name.split('/').pop());
  const davids = docsBefore.filter((id) => id.startsWith('ap-david'));
  expect(davids.length).toBeGreaterThan(2);
  await menu(page, 'tm-david', 'David Muster', 'Mitarbeiter entfernen');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText(`David Muster und alle ${davids.length} Unterlagen`);
  await expect(dialog.getByRole('button', { name: 'In den Papierkorb' })).toBeDisabled();
  await dialog.getByLabel(/Zum Bestätigen den Namen eintippen/).fill('David');
  await expect(dialog.getByRole('button', { name: 'In den Papierkorb' })).toBeDisabled();
  await dialog.getByLabel(/Zum Bestätigen den Namen eintippen/).fill('david muster');
  const download = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'In den Papierkorb' }).click();
  expect((await download).suggestedFilename()).toMatch(/^Sicherung_David_Muster_\d{4}-\d{2}-\d{2}\.json$/);
  await expect(page.getByRole('status').filter({ hasText: 'David Muster ist im Papierkorb' })).toBeVisible();
  await expect(page.getByTestId('team-table').locator('tbody tr')).toHaveCount(3);

  await expect.poll(async () => await readDoc('teamMembers/tm-david')).toBeNull();
  const after = (await listDocs('teamAppraisals')).map((d) => d.name.split('/').pop());
  expect(after.filter((id) => id.startsWith('ap-david'))).toEqual([]);
  expect(after.length).toBe(docsBefore.length - davids.length); // nichts anderes ist verschwunden
  const trash = await listDocs('trash');
  expect(trash).toHaveLength(1);
  const head = await readDoc('trash/' + trash[0].name.split('/').pop());
  expect([head.kind, head.status, head.memberId, head.memberName, head.appraisalCount, head.member.name, head.member.accessCode, head.deletedBy, head.restoredAt])
    .toEqual(['teamMember', 'complete', 'tm-david', 'David Muster', davids.length, 'David Muster', 'CODE-tm-david', USERS.managerA.email, null]);
  const items = (await listDocs(`trash/${trash[0].name.split('/').pop()}/items`)).map((d) => d.name.split('/').pop()).sort();
  expect(items).toEqual(davids.slice().sort());
  void PREV_YEAR;
});
