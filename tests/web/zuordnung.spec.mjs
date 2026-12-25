// Neue App, Etappe 3: Berichtslinien. HR ordnet einen Mitarbeiter neu zu; der Wechsel steht im Verlauf,
// keine Unterlage wird verändert, und alles erscheint bei der neuen Führungskraft am selben Platz.
import { test, expect, seed, USERS, nav, login, axe, readDoc, openOldApp, oldMemberRow } from './helpers.mjs';
import { listDocs, setDoc } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
const appraisals = async () => JSON.stringify(await listDocs('teamAppraisals'));
const row = (page, id) => page.getByTestId('team-table').locator(`tr[data-member="${id}"]`);
const cells = async (page, id) => Promise.all(['self', 'review', 'goals', 'meeting'].map((c) => row(page, id).locator(`[data-col="${c}"]`).innerText()));
const logout = async (page) => { await page.getByRole('button', { name: 'Abmelden' }).click(); await expect(page).toHaveURL(/\/anmelden$/); };
async function openTeam(page, user) {
  await login(page, user);
  await nav(page).getByRole('link', { name: 'Mein Team' }).click();
  await expect(page.getByTestId('team-table')).toBeVisible({ timeout: 15000 });
}
async function openLines(page) {
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await page.getByTestId('hr-tools').getByRole('link', { name: 'Berichtslinien' }).click();
  await expect(page).toHaveURL(/\/hr\/zuordnung$/);
  await expect(page.getByTestId('lines-table')).toBeVisible({ timeout: 15000 });
}
const line = (page, id) => page.getByTestId('lines-table').locator(`tr[data-member="${id}"]`);
// UX-Auftrag vom 03.12.2026, Punkt 17: je Zeile ein Hauptknopf („Neu zuordnen“); Teilen und Korrigieren stehen im Menü daneben
const bgOf = (loc) => loc.evaluate((el) => getComputedStyle(el).backgroundColor);
const BLUE_06 = 'rgb(242, 243, 248)'; // --color-nw-blue-06
const CLEAR = 'rgba(0, 0, 0, 0)';
const more = async (page, id, item) => { await line(page, id).getByTestId('lines-more').click(); await page.getByRole('menuitem', { name: item, exact: true }).click(); };

test('HR ordnet neu zu: Besitzer wechselt, Verlauf entsteht, keine Unterlage ändert sich, neuer Platz in beiden Apps', async ({ page, browser, guard }) => {
  // So sieht Anna Emil vor dem Wechsel
  await openTeam(page, USERS.managerA);
  const emilBefore = await cells(page, 'tm-emil');
  await logout(page);
  const docsBefore = await appraisals();
  const before = await readDoc('teamMembers/tm-emil');
  const bernd = (await readDoc('teamMembers/tm-frieda')).userId;

  await openLines(page);
  await expect(page).toHaveTitle('Berichtslinien · Performance Manager · Niederwieser');
  await expect(page.getByTestId('lines-table').locator('tbody tr')).toHaveCount(4);
  await expect(line(page, 'tm-emil').locator('[data-col="manager"]')).toHaveText('Anna Testleiterin');
  await expect(line(page, 'tm-frieda').locator('[data-col="shared"]')).toContainText(USERS.managerA.email);
  await line(page, 'tm-emil').getByRole('button', { name: 'Emil Probe neu zuordnen' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Bisherige Führungskraft: Anna Testleiterin.');
  await expect(dialog.getByRole('button', { name: 'Zuordnen', exact: true })).toBeDisabled();
  // die bisherige Führungskraft steht nicht zur Wahl
  await expect(dialog.getByLabel('Neue Führungskraft').locator('option')).toHaveCount(3);
  await dialog.getByLabel('Neue Führungskraft').selectOption({ label: `Bernd Testmann (${USERS.managerB.email})` });
  await dialog.getByLabel('Grund').fill('Wechsel in die Fertigung');
  // U20: Auswahl und Eingabefeld im Dialog sind gleich hoch (32 px wie im Designsystem, vorher 40 und 32 px)
  await expect.poll(async () => (await Promise.all([dialog.getByLabel('Neue Führungskraft').boundingBox(), dialog.getByLabel('Grund').boundingBox()])).map((b) => Math.round(b.height))).toEqual([32, 32]);
  await dialog.getByRole('checkbox').check();
  expect(await axe(page)).toEqual([]);
  await dialog.getByRole('button', { name: 'Zuordnen', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Emil Probe gehört jetzt zum Team von Bernd Testmann' })).toBeVisible();
  await expect(line(page, 'tm-emil').locator('[data-col="manager"]')).toHaveText('Bernd Testmann');
  await expect(line(page, 'tm-emil').locator('[data-col="last"]')).toContainText('vorher Anna Testleiterin');

  await expect.poll(async () => (await readDoc('teamMembers/tm-emil')).userId).toBe(bernd);
  const after = await readDoc('teamMembers/tm-emil');
  expect(after.managerHistory).toHaveLength(1);
  const { at, ...change } = after.managerHistory[0];
  expect(new Date(at).getTime()).toBeGreaterThan(Date.now() - 60000);
  expect(change).toEqual({ fromUserId: before.userId, fromEmail: USERS.managerA.email, fromName: 'Anna Testleiterin', toUserId: bernd, toEmail: USERS.managerB.email, toName: 'Bernd Testmann', by: USERS.hr.email, reason: 'Wechsel in die Fertigung', keptAccess: true });
  // am Eintrag hat sich sonst nichts geändert
  expect(after).toEqual({ ...before, userId: bernd, ownerEmail: USERS.managerB.email, sharedWith: [USERS.managerA.email], managerHistory: after.managerHistory });
  // und keine einzige Unterlage wurde angefasst
  expect(await appraisals()).toBe(docsBefore);

  // Verlauf im Dialog
  await line(page, 'tm-emil').getByRole('button', { name: 'Emil Probe neu zuordnen' }).click();
  await expect(page.getByTestId('lines-history').locator('li')).toHaveCount(1);
  await expect(page.getByTestId('lines-history')).toContainText('Anna Testleiterin → Bernd Testmann');
  await expect(page.getByTestId('lines-history')).toContainText(`geändert von ${USERS.hr.email} · Wechsel in die Fertigung · Einblick behalten`);
  await page.keyboard.press('Escape');
  await logout(page);

  // Bernd sieht Emil als eigenen Mitarbeiter, mit denselben Ständen wie vorher Anna
  await openTeam(page, USERS.managerB);
  await expect(page.getByTestId('team-table').locator('tbody tr')).toHaveCount(2);
  await expect(row(page, 'tm-emil').locator('th')).not.toHaveText(/Geteilt(?! mit)/); // gehört jetzt Bernd; „Geteilt mit 1“ nennt die frühere Führungskraft
  expect(await cells(page, 'tm-emil')).toEqual(emilBefore);
  await logout(page);
  // Anna hat weiter Einblick (geteilt), wie gewählt
  await openTeam(page, USERS.managerA);
  await expect(row(page, 'tm-emil').locator('th')).toContainText('Geteilt');
  expect(await cells(page, 'tm-emil')).toEqual(emilBefore);

  // Die bisherige App zeigt Emil ebenfalls bei Bernd
  const old = await openOldApp(browser, USERS.managerB);
  await expect(oldMemberRow(old, 'Emil Probe').first()).toBeVisible({ timeout: 15000 });
  expect(old.__blocked).toEqual([]);
  await old.context().close();
  expect(guard.errors).toEqual([]);
});

test('Zweiter Wechsel hängt an, der erste Eintrag bleibt; ohne HR-Rechte gesperrt', async ({ page }) => {
  await openLines(page);
  const assign = async (label) => {
    await line(page, 'tm-emil').getByRole('button', { name: 'Emil Probe neu zuordnen' }).click();
    await page.getByRole('dialog').getByLabel('Neue Führungskraft').selectOption({ label });
    await page.getByRole('dialog').getByRole('button', { name: 'Zuordnen', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  };
  await assign(`Bernd Testmann (${USERS.managerB.email})`);
  await expect.poll(async () => ((await readDoc('teamMembers/tm-emil')).managerHistory || []).length).toBe(1);
  const first = (await readDoc('teamMembers/tm-emil')).managerHistory[0];
  await assign(`Anna Testleiterin (${USERS.managerA.email})`);
  await expect.poll(async () => ((await readDoc('teamMembers/tm-emil')).managerHistory || []).length).toBe(2);
  const m = await readDoc('teamMembers/tm-emil');
  expect(m.managerHistory[0]).toEqual(first);
  expect([m.managerHistory[1].fromName, m.managerHistory[1].toName, m.managerHistory[1].keptAccess]).toEqual(['Bernd Testmann', 'Anna Testleiterin', false]);
  expect(m.ownerEmail).toBe(USERS.managerA.email);
  // Suche
  const lines = page.getByTestId('lines-table').locator('tbody tr');
  const total = await lines.count();
  await page.getByLabel('Nach Mitarbeiter oder Führungskraft suchen').fill('bernd');
  await expect(lines).toHaveCount(1);
  // U05: Trefferzahl „n von gesamt“; ohne Treffer leert „Alle anzeigen“ die Suche und setzt den Fokus ins Suchfeld
  await expect(page.getByTestId('list-shown')).toHaveText(`1 von ${total}`);
  await page.getByLabel('Nach Mitarbeiter oder Führungskraft suchen').fill('niemand-xyz');
  await expect(page.getByText('Kein Mitarbeiter gefunden.')).toBeVisible();
  await page.getByRole('button', { name: 'Alle anzeigen' }).click();
  await expect(lines).toHaveCount(total);
  await expect(page.getByLabel('Nach Mitarbeiter oder Führungskraft suchen')).toBeFocused();
  await expect(page.getByTestId('list-shown')).toHaveCount(0);
  await logout(page);

  await login(page, USERS.managerA);
  await page.goto('/hr/zuordnung');
  await expect(page.getByTestId('hr-denied')).toBeVisible();
});

test('HR teilt ein Profil mit weiteren Führungskräften: nur die Teilen-Liste wächst, Besitzer und Unterlagen bleiben, die Führungskraft sieht alles am selben Platz', async ({ page, guard }) => {
  await openTeam(page, USERS.managerA);
  const emilBefore = await cells(page, 'tm-emil');
  await logout(page);
  const docsBefore = await appraisals();
  const before = await readDoc('teamMembers/tm-emil');

  await openLines(page);
  await more(page, 'tm-emil', 'Teilen');
  const dialog = page.getByRole('dialog', { name: 'Emil Probe teilen' });
  await expect(dialog).toContainText('Zuständig bleibt Anna Testleiterin.');
  const ok = dialog.getByRole('button', { name: 'Teilen', exact: true });
  await expect(ok).toBeDisabled();
  // fremde Adresse: Hinweis, kein Teilen; die Adresse der zuständigen Führungskraft allein ändert nichts
  await dialog.getByLabel('E-Mail-Adressen der Führungskräfte').fill('jemand@example.org');
  await expect(dialog).toContainText('Keine gültige Firmen-Adresse: jemand@example.org');
  await expect(ok).toBeDisabled();
  await dialog.getByLabel('E-Mail-Adressen der Führungskräfte').fill(USERS.managerA.email);
  await expect(ok).toBeDisabled();
  await axe(page);
  await dialog.getByLabel('E-Mail-Adressen der Führungskräfte').fill(`${USERS.managerB.email.toUpperCase()}, ${USERS.managerA.email}; dritte.leitung@niederwiesergroup.com`);
  await ok.click();
  await expect(page.getByRole('status').filter({ hasText: 'Emil Probe ist jetzt mit 2 weiteren Führungskräften geteilt' }).first()).toBeVisible();
  await expect(dialog.getByTestId('lines-share-list').locator('li')).toHaveText([USERS.managerB.email, 'dritte.leitung@niederwiesergroup.com']);
  await dialog.getByRole('button', { name: 'Abbrechen' }).click();
  // je Adresse eine Zeile mit Name, Adresse und Entfernen-Knopf (seit 03.12.2026)
  await expect(line(page, 'tm-emil').locator('[data-col="shared"] li')).toHaveCount(2);
  await expect(line(page, 'tm-emil').locator('[data-col="shared"]')).toContainText(USERS.managerB.email);
  await expect(line(page, 'tm-emil').locator('[data-col="shared"]')).toContainText('Dritte Leitung');
  await expect(line(page, 'tm-emil').locator('[data-col="manager"]')).toHaveText('Anna Testleiterin');

  // nur sharedWith hat sich geändert
  const after = await readDoc('teamMembers/tm-emil');
  expect(after.sharedWith).toEqual([USERS.managerB.email, 'dritte.leitung@niederwiesergroup.com']);
  expect({ ...after, sharedWith: undefined }).toEqual({ ...before, sharedWith: undefined });
  expect(await appraisals()).toBe(docsBefore);
  const log = (await listDocs('auditLog')).filter((d) => d.fields.action?.stringValue === 'member_shared_by_hr');
  expect(log).toHaveLength(1);
  await logout(page);

  // Bernd sieht Emil jetzt mit denselben Ständen wie Anna
  await openTeam(page, USERS.managerB);
  expect(await cells(page, 'tm-emil')).toEqual(emilBefore);
  await logout(page);

  // Teilen beenden: die Adresse verschwindet aus der Liste, sonst nichts
  await openLines(page);
  await more(page, 'tm-emil', 'Teilen');
  await page.getByRole('dialog').getByRole('button', { name: 'Teilen mit dritte.leitung@niederwiesergroup.com beenden' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Nicht mehr geteilt mit dritte.leitung@niederwiesergroup.com' }).first()).toBeVisible();
  expect((await readDoc('teamMembers/tm-emil')).sharedWith).toEqual([USERS.managerB.email]);
  expect(await appraisals()).toBe(docsBefore);
  expect(guard.errors).toEqual([]);
});

test('HR korrigiert Stammdaten, entfernt eine Freigabe direkt in der Liste und führt einen doppelten Eintrag zusammen', async ({ page, guard }) => {
  // doppelter Eintrag derselben Person bei Bernd, mit einer eigenen Unterlage aus einem anderen Jahr
  const bernd = (await readDoc('teamMembers/tm-frieda')).userId;
  await setDoc('teamMembers/tm-emil-doppelt', { userId: bernd, ownerEmail: USERS.managerB.email, name: 'Emil Probe', position: 'Monteur', email: '', sharedWith: ['dritte.leitung@niederwiesergroup.com'], createdAt: '2020-01-01T00:00:00.000Z' });
  await setDoc('teamAppraisals/appr-doppelt', { userId: bernd, employeeId: 'tm-emil-doppelt', employeeName: 'Emil Probe', type: 'review', period: '2019', status: 'completed', gpsScore: 3.1, formData: { employee: 'Emil Probe', position: 'Monteur' }, goals: [], updatedAt: '2020-01-10T00:00:00.000Z' });
  const emilDocs = async () => (await listDocs('teamAppraisals')).filter((d) => JSON.stringify(d).includes('tm-emil')).length;
  const total = (await listDocs('teamAppraisals')).length;
  const before = await readDoc('teamMembers/tm-emil');
  const moved = await readDoc('teamAppraisals/appr-doppelt');

  await openLines(page);
  // U18a: Solange das Menü „Weitere Aktionen“ offen ist, bleibt seine Zeile markiert (NW-Blau 6 %)
  await line(page, 'tm-emil').getByTestId('lines-more').click();
  await expect(page.getByRole('menuitem', { name: 'Korrigieren', exact: true })).toBeVisible();
  await expect.poll(() => bgOf(line(page, 'tm-emil'))).toBe(BLUE_06);
  await expect.poll(() => bgOf(line(page, 'tm-frieda'))).toBe(CLEAR);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect.poll(() => bgOf(line(page, 'tm-emil'))).toBe(CLEAR);
  // 1) Korrigieren: Name und Adresse; der alte Wert steht im Verlauf, die Unterlagen ziehen nach
  await more(page, 'tm-emil', 'Korrigieren');
  let dialog = page.getByRole('dialog', { name: 'Emil Probe korrigieren' });
  await expect(dialog.getByRole('button', { name: 'Speichern', exact: true })).toBeDisabled();
  await expect(dialog.getByTestId('lines-twins')).toContainText('Eintrag bei Bernd');
  await axe(page);
  await dialog.getByLabel('E-Mail-Adresse').fill('kaputt');
  await expect(dialog).toContainText('Das ist keine gültige E-Mail-Adresse.');
  await expect(dialog.getByRole('button', { name: 'Speichern', exact: true })).toBeDisabled();
  await dialog.getByLabel('E-Mail-Adresse').fill('emil.probe@niederwiesergroup.com');
  await dialog.getByLabel('Name', { exact: true }).fill('Emil Probe-Neu');
  await dialog.getByRole('button', { name: 'Speichern', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: /Emil Probe-Neu gespeichert/ }).first()).toBeVisible();
  const edited = await readDoc('teamMembers/tm-emil');
  expect([edited.name, edited.email, edited.userId, edited.position]).toEqual(['Emil Probe-Neu', 'emil.probe@niederwiesergroup.com', before.userId, before.position]);
  expect(edited.masterChanges.length).toBe(1);
  expect(edited.masterChanges[0].changes.name).toEqual({ from: 'Emil Probe', to: 'Emil Probe-Neu' });
  expect((await listDocs('teamAppraisals')).length).toBe(total);
  // zurück auf den alten Namen, damit der doppelte Eintrag wieder als derselbe Name gilt
  await more(page, 'tm-emil', 'Korrigieren');
  dialog = page.getByRole('dialog', { name: 'Emil Probe-Neu korrigieren' });
  await expect(dialog.getByTestId('lines-twins')).toHaveCount(0);
  await dialog.getByLabel('Name', { exact: true }).fill('Emil Probe');
  await dialog.getByRole('button', { name: 'Speichern', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: /Emil Probe gespeichert/ }).first()).toBeVisible();

  // 2) Zusammenführen: die Unterlage des doppelten Eintrags kommt zu Emil, sonst unverändert; der doppelte Eintrag liegt im Papierkorb
  const docsBefore = await emilDocs();
  await more(page, 'tm-emil', 'Korrigieren');
  dialog = page.getByRole('dialog', { name: 'Emil Probe korrigieren' });
  await dialog.getByRole('button', { name: 'Eintrag bei Bernd Testmann hierher zusammenführen' }).click();
  const ask = page.getByRole('dialog', { name: 'Einträge von Emil Probe zusammenführen?' });
  await expect(ask).toContainText('Inhalt, Jahr und Art jeder Unterlage bleiben unverändert.');
  await ask.getByRole('button', { name: 'Zusammenführen', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Emil Probe: 1 Unterlagen übernommen' }).first()).toBeVisible();
  await expect(page.getByTestId('lines-table').locator('tr[data-member="tm-emil-doppelt"]')).toHaveCount(0);
  expect(await readDoc('teamMembers/tm-emil-doppelt')).toBeNull();
  const after = await readDoc('teamAppraisals/appr-doppelt');
  expect(after.employeeId).toBe('tm-emil');
  expect(after.mergedFromEmployeeId).toBe('tm-emil-doppelt');
  expect({ ...after, employeeId: 0, mergedFromEmployeeId: 0, mergedAt: 0, mergedBy: 0 }).toEqual({ ...moved, employeeId: 0, mergedFromEmployeeId: 0, mergedAt: 0, mergedBy: 0 });
  expect((await listDocs('teamAppraisals')).length).toBe(total);
  expect(await emilDocs()).toBe(docsBefore);
  expect((await readDoc('teamMembers/tm-emil')).sharedWith || []).toContain('dritte.leitung@niederwiesergroup.com');
  const trash = (await listDocs('trash')).filter((d) => JSON.stringify(d).includes('tm-emil-doppelt'));
  expect(trash.length).toBe(1);

  // 3) Freigabe direkt in der Liste entfernen
  await page.keyboard.press('Escape');
  await line(page, 'tm-emil').getByRole('button', { name: 'Emil Probe nicht mehr mit dritte.leitung@niederwiesergroup.com teilen' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Nicht mehr geteilt mit dritte.leitung@niederwiesergroup.com' }).first()).toBeVisible();
  expect((await readDoc('teamMembers/tm-emil')).sharedWith || []).not.toContain('dritte.leitung@niederwiesergroup.com');
});
