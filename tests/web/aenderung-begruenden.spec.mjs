// Neue App: Änderung begründen und informieren, direkt beim Abschließen (freigegeben am 22.12.2026,
// docs/konzept/AENDERUNG-BEGRUENDEN.md). Hinter dem Schalter NEXT_PUBLIC_NW_NACHAENDERN.
import { test, expect, seed, USERS, nav, login, axe, readDoc, patchDoc } from './helpers.mjs';
import { YEAR, listDocs, createUser } from '../e2e/seed.mjs';

test.use({ readMode: 'keep' });
const REVIEW = 'teamAppraisals/ap-clara-review';
const CLARA = { id: 'tm-clara', email: 'test.c.beispiel@niederwiesergroup.com', password: 'Test-1234', name: 'Clara Beispiel' };
const SHARED_AT = `${YEAR}-12-01T10:00:00.000Z`;
const WHY = 'Nachweis zum Lieferanten B kam später.';

test.beforeEach(async ({ page }) => {
  await seed();
  // GPS der Testdaten so, wie der Bogen ihn rechnet (sonst wäre die Neuberechnung selbst eine Änderung)
  await patchDoc(REVIEW, { gpsScore: 3.4 });
  await page.addInitScript(() => { try { window.sessionStorage.setItem('nw_web_nachaendern', '1'); window.sessionStorage.setItem('nw_web_glocke', '1'); } catch { /* ohne Speicher bleibt der Schalter aus */ } });
});

const withMail = async () => { await createUser({ email: CLARA.email, password: CLARA.password, name: CLARA.name, verified: true }); await patchDoc('teamMembers/tm-clara', { email: CLARA.email }); };
const release = async () => { const live = await readDoc(REVIEW); const snap = { ...live }; delete snap.versionHistory; await patchDoc(REVIEW, { sharedWithEmployee: true, sharedWithEmployeeAt: SHARED_AT, sharedWithEmployeeBy: USERS.managerA.email, sharedEmployeeEmail: CLARA.email, sharedSnapshot: snap, employeeAcknowledgedAt: `${YEAR}-12-02T09:00:00.000Z`, employeeAcknowledgedBy: CLARA.email }); };
const goal = (page) => page.getByLabel(/Erreichung in %/).first();
const unlock = async (page) => { await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}`); await page.getByTestId('read-unlock').click({ timeout: 15000 }); await expect(goal(page)).toBeEditable(); };
const finish = (page) => page.getByRole('button', { name: 'Abschließen', exact: true }).filter({ visible: true }).last().click();
const dialog = (page) => page.getByRole('dialog', { name: 'Was hast du geändert?' });
const reason = (page) => dialog(page).getByLabel('Begründung für die Änderung (mindestens 10 Zeichen)');
const logout = async (page) => { await page.getByRole('button', { name: 'Abmelden' }).filter({ visible: true }).click(); await expect(page).toHaveURL(/\/anmelden$/); };

test('Freigegeben: Grund ist Pflicht, ein Klick schließt ab und informiert; Clara sieht Änderung und Grund', async ({ page, guard }) => {
  await withMail(); await release();
  await login(page, USERS.managerA);
  await unlock(page);
  await goal(page).fill('125');
  await finish(page);
  await expect(dialog(page)).toBeVisible();
  const items = dialog(page).getByTestId('complete-changes').locator('li');
  await expect(items.first()).toContainText('Ziel „Lieferantenbasis erweitern“ · Zielerreichung');
  await expect(items.first().getByTestId('change-from')).toHaveText('110 %');
  await expect(items.first().getByTestId('change-to')).toHaveText('125 %');
  await expect(items.last().getByTestId('change-to')).toHaveText('3,70');
  await expect(dialog(page)).not.toContainText('Weitere Angaben geändert');
  await expect(dialog(page).getByTestId('change-effect')).toContainText('Clara Beispiel sieht danach die neue Fassung');
  expect(await axe(page)).toEqual([]);
  const ok = dialog(page).getByRole('button', { name: 'Abschließen und informieren' });
  await expect(ok).toBeDisabled();
  await reason(page).fill('zu kurz');
  await expect(ok).toBeDisabled();
  // Abbrechen speichert nichts, der Grund bleibt stehen
  const before = await readDoc(REVIEW);
  await dialog(page).getByRole('button', { name: 'Abbrechen' }).click();
  await expect(dialog(page)).toHaveCount(0);
  expect(await readDoc(REVIEW)).toEqual(before);
  await finish(page);
  await expect(reason(page)).toHaveValue('zu kurz');
  await reason(page).fill(WHY);
  await ok.click();
  await expect(page.getByText('Beurteilung abgeschlossen. Clara Beispiel bekommt eine Mitteilung.')).toBeVisible();
  await expect(page.getByTestId('team-table')).toBeVisible({ timeout: 15000 });

  const doc = await readDoc(REVIEW);
  expect([doc.status, doc.goals[0].achievement, doc.sharedSnapshot.goals[0].achievement, doc.sharedWithEmployeeAt, doc.sharedChangedBy, doc.employeeAcknowledgedAt, doc.userId, doc.period, doc.employeeId])
    .toEqual(['completed', 125, 125, SHARED_AT, USERS.managerA.email, before.employeeAcknowledgedAt, before.userId, before.period, before.employeeId]);
  expect(doc.sharedSnapshot.gpsScore).toBe(doc.gpsScore);
  expect(doc.sharedHistory).toHaveLength(1);
  expect([doc.sharedHistory[0].reason, doc.sharedHistory[0].prev.goals[0].achievement]).toEqual([WHY, 110]);
  expect([doc.versionHistory[0].changeNote, doc.versionHistory[0].goals[0].achievement, doc.versionHistory[0].changeReason]).toEqual([{ reason: WHY, by: USERS.managerA.email, byName: USERS.managerA.name }, 110, undefined]);
  await expect.poll(async () => (await listDocs('auditLog')).map((d) => d.fields.action?.stringValue)).toContain('review_reshared');
  // Nichts mehr offen: kein zweiter Schritt in der Team-Liste
  await page.getByTestId('team-table').locator('tr[data-member="tm-clara"]').getByRole('button', { name: 'Aktionen für Clara Beispiel' }).click();
  await expect(page.getByRole('menuitem', { name: 'Freigabe zurücknehmen' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Änderung freigeben' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await logout(page);

  await login(page, CLARA);
  await page.getByTestId('bell').filter({ visible: true }).click();
  await page.getByTestId('bell-panel').getByText(`Deine Beurteilung ${YEAR} wurde nachträglich geändert von ${USERS.managerA.name}.`).click();
  const history = page.getByTestId('review-history');
  await expect(history).toContainText(WHY, { timeout: 15000 });
  await expect(history.getByTestId('change-to').first()).toHaveText('125 %');
  await expect(history.getByRole('button', { name: /^Fassung vom/ })).toHaveCount(1);
  expect(guard.errors).toEqual([]);
});

test('Noch nicht freigegeben, „Nur abschließen“: Grund im Verlauf, Clara sieht nichts', async ({ page, guard }) => {
  await withMail();
  await login(page, USERS.managerA);
  await unlock(page);
  await goal(page).fill('125');
  await finish(page);
  await expect(dialog(page).getByTestId('change-effect')).toContainText('Clara Beispiel sieht diese Beurteilung bisher nicht.');
  const only = dialog(page).getByRole('button', { name: 'Nur abschließen' });
  await expect(only).toBeDisabled();
  await reason(page).fill(WHY);
  await only.click();
  await expect(page.getByTestId('team-table')).toBeVisible({ timeout: 15000 });
  const doc = await readDoc(REVIEW);
  expect([doc.status, doc.goals[0].achievement, doc.sharedWithEmployee ?? null, doc.sharedSnapshot ?? null, doc.sharedHistory ?? null, doc.versionHistory[0].changeNote.reason]).toEqual(['completed', 125, null, null, null, WHY]);
  // Der Grund steht bei der Führungskraft im Verlauf und nicht als HR-Änderung
  await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}`);
  await page.getByTestId('review-versions').filter({ visible: true }).first().locator('summary').click();
  await expect(page.getByTestId('version-note').filter({ visible: true }).first()).toContainText(`Danach geändert von ${USERS.managerA.name}: ${WHY}`);
  await expect(page.getByTestId('version-reason')).toHaveCount(0);
  await logout(page);
  await login(page, CLARA);
  await page.goto('/ich');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 15000 });
  await expect(page.getByText(WHY)).toHaveCount(0);
  expect(guard.errors).toEqual([]);
});

test('Noch nicht freigegeben, „Abschließen und freigeben“: Clara sieht Beurteilung, Änderung und Grund, aber nicht die alte Fassung', async ({ page, guard }) => {
  await withMail();
  await login(page, USERS.managerA);
  await unlock(page);
  await goal(page).fill('125');
  await finish(page);
  await reason(page).fill(WHY);
  expect(await axe(page)).toEqual([]);
  if (process.env.NW_SHOTS) await page.screenshot({ path: `${process.env.NW_SHOTS}/freigeben.png` });
  await dialog(page).getByRole('button', { name: 'Abschließen und freigeben' }).click();
  await expect(page.getByText('Beurteilung abgeschlossen und für Clara Beispiel freigegeben.')).toBeVisible();
  const doc = await readDoc(REVIEW);
  expect([doc.status, doc.sharedWithEmployee, doc.sharedSnapshot.goals[0].achievement, doc.sharedEmployeeEmail, doc.sharedChangedAt ?? null, Object.keys(doc.sharedHistory[0].prev).length, doc.sharedSnapshot.versionHistory ?? null]).toEqual(['completed', true, 125, CLARA.email, null, 0, null]);
  await expect(page.getByTestId('team-table')).toBeVisible({ timeout: 15000 });
  await logout(page);
  await login(page, CLARA);
  await page.goto(`/ich?beurteilung=${YEAR}`);
  await expect(page.getByTestId('reader-goals')).toContainText('125 %', { timeout: 15000 });
  const history = page.getByTestId('review-history');
  await expect(history).toContainText(WHY);
  await expect(history.getByTestId('change-from').first()).toHaveText('110 %');
  await expect(history.getByRole('button', { name: /^Fassung vom/ })).toHaveCount(0);
  expect(guard.errors).toEqual([]);
});

test('Nichts geändert: es bleibt bei der einfachen Frage', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await unlock(page);
  await finish(page);
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(dialog(page)).toHaveCount(0);
  await page.getByRole('dialog').getByRole('button', { name: /bschließen/ }).last().click();
  await expect(page.getByTestId('team-table')).toBeVisible({ timeout: 15000 });
  expect((await readDoc(REVIEW)).versionHistory.every((v) => !v.changeNote)).toBe(true);
  expect(guard.errors).toEqual([]);
});

test('Zwischendurch als Entwurf gespeichert, ohne E-Mail: trotzdem Frage nach dem Grund, Freigabe nicht angeboten', async ({ page, guard }) => {
  await patchDoc('teamMembers/tm-clara', { email: '' });
  await login(page, USERS.managerA);
  await unlock(page);
  await page.getByLabel('Fachliche Stärken').first().fill('Verhandlungsgeschick und Ruhe');
  await page.getByRole('button', { name: 'Entwurf speichern' }).filter({ visible: true }).last().click();
  await page.getByRole('dialog').getByRole('button').last().click();
  await expect.poll(async () => (await readDoc(REVIEW)).status).toBe('draft');
  await page.reload();
  await expect(goal(page)).toBeEditable({ timeout: 15000 });
  await finish(page);
  await expect(dialog(page).getByTestId('complete-changes').locator('li')).toHaveCount(1);
  await expect(dialog(page).getByTestId('complete-changes')).toContainText('Verhandlungsgeschick und Ruhe');
  await expect(dialog(page).getByTestId('change-effect')).toContainText('Für die Freigabe braucht Clara Beispiel eine E-Mail-Adresse.');
  await expect(dialog(page).getByRole('button', { name: /freigeben|informieren/ })).toHaveCount(0);
  await reason(page).fill(WHY);
  await dialog(page).getByRole('button', { name: 'Abschließen', exact: true }).click();
  await expect.poll(async () => (await readDoc(REVIEW)).status).toBe('completed');
  expect(guard.errors).toEqual([]);
});

test('Mitbeurteilende: Grund wird vermerkt, informiert erst die zuständige Führungskraft (Grund ist vorbelegt)', async ({ page, guard }) => {
  await withMail(); await release();
  await patchDoc('teamMembers/tm-clara', { sharedWith: [USERS.managerB.email] });
  await login(page, USERS.managerB);
  await unlock(page);
  await goal(page).fill('125');
  await finish(page);
  await expect(dialog(page).getByTestId('change-effect')).toContainText('wird informiert, sobald die zuständige Führungskraft die Änderung freigibt');
  await expect(dialog(page).getByRole('button', { name: /freigeben|informieren|Nur/ })).toHaveCount(0);
  await reason(page).fill(WHY);
  await dialog(page).getByRole('button', { name: 'Abschließen', exact: true }).click();
  await expect.poll(async () => (await readDoc(REVIEW)).goals[0].achievement).toBe(125);
  const doc = await readDoc(REVIEW);
  expect([doc.sharedSnapshot.goals[0].achievement, doc.sharedChangedAt ?? null, doc.versionHistory[0].changeNote.reason]).toEqual([110, null, WHY]);
  await expect(page.getByTestId('team-table')).toBeVisible({ timeout: 15000 });
  await logout(page);
  await login(page, USERS.managerA);
  await nav(page).getByRole('link', { name: 'Mein Team' }).click();
  await page.getByTestId('team-table').locator('tr[data-member="tm-clara"]').getByRole('button', { name: 'Aktionen für Clara Beispiel' }).click();
  await page.getByRole('menuitem', { name: 'Änderung freigeben', exact: true }).click();
  await expect(page.getByRole('dialog').getByLabel('Begründung für die Änderung (mindestens 10 Zeichen)')).toHaveValue(WHY);
  expect(guard.errors).toEqual([]);
});

test('Freigabe inzwischen zurückgenommen: abgeschlossen wird, freigegeben nicht, und die App sagt es', async ({ page, guard }) => {
  await withMail(); await release();
  await login(page, USERS.managerA);
  await unlock(page);
  await goal(page).fill('125');
  await finish(page);
  await reason(page).fill(WHY);
  await patchDoc(REVIEW, { sharedWithEmployee: false });
  await dialog(page).getByRole('button', { name: 'Abschließen und informieren' }).click();
  await expect(page.getByText('wurde nicht informiert, weil die Freigabe inzwischen zurückgenommen wurde')).toBeVisible();
  const doc = await readDoc(REVIEW);
  expect([doc.status, doc.goals[0].achievement, doc.sharedWithEmployee, doc.sharedHistory ?? null, doc.versionHistory[0].changeNote.reason]).toEqual(['completed', 125, false, null, WHY]);
  expect(guard.errors).toEqual([]);
});

test('Handy: Fenster passt in die Breite, alle Knöpfe erreichbar', async ({ page, guard }) => {
  await withMail();
  await page.setViewportSize({ width: 375, height: 700 });
  await login(page, USERS.managerA);
  await unlock(page);
  // Am Handy steht ein Schritt je Bildschirm: die Ziele sind Schritt 2, „Abschließen“ liegt im Menü
  for (let i = 0; i < 5 && !(await goal(page).isVisible()); i++) await page.getByRole('button', { name: 'Weiter', exact: true }).filter({ visible: true }).click();
  await goal(page).fill('125');
  await page.getByRole('button', { name: 'Weitere Aktionen' }).click();
  await page.getByRole('menuitem', { name: 'Abschließen', exact: true }).click();
  await reason(page).fill(WHY);
  for (const name of ['Abbrechen', 'Nur abschließen', 'Abschließen und freigeben']) {
    const b = dialog(page).getByRole('button', { name, exact: true });
    await b.scrollIntoViewIfNeeded();
    const box = await b.boundingBox();
    expect(box.x >= 0 && box.x + box.width <= 375, name).toBe(true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  if (process.env.NW_SHOTS) await page.screenshot({ path: `${process.env.NW_SHOTS}/handy.png` });
  expect(guard.errors).toEqual([]);
});
