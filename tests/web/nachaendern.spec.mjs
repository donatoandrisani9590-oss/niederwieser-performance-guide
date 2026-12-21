// Neue App: Nachträgliche Änderung einer abgeschlossenen und freigegebenen Beurteilung (Wunsch der Führungskräfte,
// Entscheidungen des Auftraggebers vom 21.12.2026): alt und neu sichtbar, Begründung Pflicht und für den Mitarbeiter
// sichtbar, frühere Fassung lesbar, Mitteilung an Mitarbeiter und HR. Hinter dem Schalter NEXT_PUBLIC_NW_NACHAENDERN.
import { test, expect, seed, USERS, nav, login, axe, readDoc, patchDoc } from './helpers.mjs';
import { YEAR, listDocs, createUser } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });

const on = (page) => page.addInitScript(() => { try { window.sessionStorage.setItem('nw_web_nachaendern', '1'); window.sessionStorage.setItem('nw_web_glocke', '1'); } catch { /* ohne Speicher bleibt der Schalter aus */ } });
const row = (page, id) => page.getByTestId('team-table').locator(`tr[data-member="${id}"]`);
const bell = (page) => page.getByTestId('bell').filter({ visible: true });
const newItems = (page) => page.getByTestId('bell-panel').getByRole('region', { name: 'Neu seit deinem letzten Besuch' }).locator('li[data-notice]');
const CLARA = { id: 'tm-clara', email: 'test.c.beispiel@niederwiesergroup.com', password: 'Test-1234', name: 'Clara Beispiel' };
const SHARED_AT = `${YEAR}-12-01T10:00:00.000Z`;

// Bogen geladen: der Abschluss-Stand steht im Kopf (erst dann ist ein fehlender Hinweis aussagekräftig)
const form = async (page) => { await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}`); await expect(page.getByRole('heading', { level: 1 })).toContainText(`Beurteilung ${YEAR}`, { timeout: 15000 }); await expect(page.getByText('Abgeschlossen', { exact: true }).first()).toBeVisible(); };
async function openTeam(page, user) {
  await login(page, user);
  await nav(page).getByRole('link', { name: 'Mein Team' }).click();
  await expect(page.getByTestId('team-table')).toBeVisible({ timeout: 15000 });
}
async function logout(page) {
  await page.getByRole('button', { name: 'Abmelden' }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/anmelden$/);
}
// Synthetisch: Clara hat ein Konto, ihre Beurteilung ist abgeschlossen und freigegeben (Zielerreichung 110 %);
// danach hat Anna die Zielerreichung auf 120 % erhöht und erneut abgeschlossen.
async function sharedThenChanged() {
  await createUser({ email: CLARA.email, password: CLARA.password, name: CLARA.name, verified: true });
  await patchDoc('teamMembers/tm-clara', { email: CLARA.email });
  const live = await readDoc('teamAppraisals/ap-clara-review');
  const snap = { ...live }; delete snap.versionHistory;
  const goals = live.goals.map((g, i) => (i === 0 ? { ...g, achievement: 120 } : g));
  await patchDoc('teamAppraisals/ap-clara-review', { goals, sharedWithEmployee: true, sharedWithEmployeeAt: SHARED_AT, sharedWithEmployeeBy: USERS.managerA.email,
    sharedEmployeeEmail: CLARA.email, sharedSnapshot: snap, employeeAcknowledgedAt: `${YEAR}-12-02T09:00:00.000Z`, employeeAcknowledgedBy: CLARA.email });
  return live;
}

test('Ohne Schalter: kein Eintrag „Änderung freigeben“, es wird nichts geschrieben', async ({ page, guard }) => {
  await sharedThenChanged();
  const before = JSON.stringify(await listDocs('teamAppraisals'));
  await openTeam(page, USERS.managerA);
  await row(page, 'tm-clara').getByRole('button', { name: 'Aktionen für Clara Beispiel' }).click();
  await expect(page.getByRole('menuitem', { name: 'Freigabe zurücknehmen' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Änderung freigeben' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await form(page);
  await expect(page.getByTestId('reshare-pending')).toHaveCount(0);
  expect(JSON.stringify(await listDocs('teamAppraisals'))).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('Änderung freigeben: alt und neu, Begründung Pflicht; Mitarbeiterin sieht Glocke, Verlauf und frühere Fassung; HR wird benachrichtigt', async ({ page, guard }) => {
  await on(page);
  const live = await sharedThenChanged();
  await openTeam(page, USERS.managerA);
  // Im Bogen sagt ein Hinweis, dass Clara noch die bisherige Fassung sieht
  await form(page);
  await expect(page.getByTestId('reshare-pending')).toContainText('Der Mitarbeiter sieht noch die bisherige Fassung');
  await nav(page).getByRole('link', { name: 'Mein Team' }).click();
  await expect(page.getByTestId('team-table')).toBeVisible({ timeout: 15000 });

  // Unveränderte Mitarbeiter haben keinen Eintrag; Clara schon
  await row(page, 'tm-clara').getByRole('button', { name: 'Aktionen für Clara Beispiel' }).click();
  await page.getByRole('menuitem', { name: 'Änderung freigeben', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Geänderte Beurteilung für Clara Beispiel freigeben?' });
  const changes = dialog.getByTestId('reshare-changes');
  await expect(changes.locator('li')).toHaveCount(1);
  await expect(changes).toContainText('Ziel „Lieferantenbasis erweitern“ · Zielerreichung');
  await expect(changes.getByTestId('change-from')).toHaveText('110 %');
  await expect(changes.getByTestId('change-to')).toHaveText('120 %');
  expect(await axe(page)).toEqual([]);
  const ok = dialog.getByRole('button', { name: 'Änderung freigeben' });
  const reason = dialog.getByLabel('Begründung für die Änderung (mindestens 10 Zeichen)');
  await reason.fill('zu kurz');
  await expect(ok).toBeDisabled();
  await reason.fill('Nachtrag: Lieferant B kam im Dezember dazu.');
  await ok.click();
  await expect(page.getByRole('status').filter({ hasText: 'Geänderte Beurteilung für Clara Beispiel freigegeben' })).toBeVisible();

  // Geschrieben werden nur neue Felder und die neue Lese-Fassung; Freigabe-Datum und Bestätigung bleiben, wie sie waren
  await expect.poll(async () => (await readDoc('teamAppraisals/ap-clara-review')).sharedHistory?.length).toBe(1);
  const doc = await readDoc('teamAppraisals/ap-clara-review');
  expect([doc.sharedWithEmployee, doc.sharedWithEmployeeAt, doc.employeeAcknowledgedAt, doc.sharedChangedBy, doc.sharedChangedByName, doc.sharedSnapshot.goals[0].achievement, doc.goals[0].achievement, doc.gpsScore])
    .toEqual([true, SHARED_AT, `${YEAR}-12-02T09:00:00.000Z`, USERS.managerA.email, USERS.managerA.name, 120, 120, live.gpsScore]);
  const [entry] = doc.sharedHistory;
  expect([entry.prevAt, entry.reason, entry.prevAcknowledgedAt, entry.prev.goals[0].achievement, entry.changes.length, entry.at]).toEqual([SHARED_AT, 'Nachtrag: Lieferant B kam im Dezember dazu.', `${YEAR}-12-02T09:00:00.000Z`, 110, 1, doc.sharedChangedAt]);
  expect([entry.prev.versionHistory, entry.prev.sharedSnapshot, entry.prev.sharedHistory]).toEqual([undefined, undefined, undefined]);
  await expect.poll(async () => (await listDocs('auditLog')).map((d) => d.fields.action?.stringValue)).toContain('review_reshared');

  // Ohne weitere Änderung gibt es nichts mehr freizugeben
  await row(page, 'tm-clara').getByRole('button', { name: 'Aktionen für Clara Beispiel' }).click();
  await expect(page.getByRole('menuitem', { name: 'Änderung freigeben' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await form(page);
  await expect(page.getByTestId('reshare-pending')).toHaveCount(0);
  await logout(page);

  // Clara: Glocke, Hinweis im Bogen, Verlauf mit alt und neu und Begründung, frühere Fassung nur lesen
  await login(page, CLARA);
  await expect(bell(page)).toHaveAccessibleName(/Mitteilungen, \d neu/, { timeout: 15000 });
  await bell(page).click();
  await expect(newItems(page).first()).toContainText(`Deine Beurteilung ${YEAR} wurde nachträglich geändert von ${USERS.managerA.name}.`);
  await newItems(page).first().getByRole('link').click();
  // Angepasst (Rollen-Durchgang M1, 21.12.2026): Die Mitteilung öffnet die Beurteilung direkt, ohne Umweg über „Mein Bereich“
  await expect(page).toHaveURL(new RegExp(`/ich\\?beurteilung=${YEAR}$`));
  const reader = page.getByTestId('doc-reader');
  await expect(reader).toBeVisible({ timeout: 15000 });
  await expect(reader.getByTestId('reader-goals')).toContainText('120 %');
  await expect(reader.getByTestId('reader-ack-again')).toBeVisible();
  const history = page.getByTestId('review-history');
  await expect(history.getByTestId('review-history-entry')).toHaveCount(1);
  await expect(history).toContainText(`von ${USERS.managerA.name}`);
  await expect(history).toContainText('Nachtrag: Lieferant B kam im Dezember dazu.');
  await expect(history.getByTestId('change-from')).toHaveText('110 %');
  await expect(history.getByTestId('change-to')).toHaveText('120 %');
  expect(await axe(page)).toEqual([]);
  await history.getByRole('button', { name: 'Fassung vom 01.12.' + YEAR + ' öffnen' }).click();
  await expect(page.getByTestId('reader-prev')).toContainText('Diese Fassung gilt nicht mehr.');
  await expect(page.getByTestId('doc-reader').getByTestId('reader-goals')).toContainText('110 %');
  await expect(page.getByRole('button', { name: 'Gelesen und besprochen' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Zur aktuellen Fassung' }).click();
  await expect(page.getByTestId('doc-reader').getByTestId('reader-goals')).toContainText('120 %');
  await page.getByTestId('doc-reader').getByRole('button', { name: 'Gelesen und besprochen' }).click();
  await expect(page.getByTestId('reader-ack-again')).toHaveCount(0);
  const acked = await readDoc('teamAppraisals/ap-clara-review');
  expect(acked.employeeAcknowledgedAt > acked.sharedChangedAt).toBe(true);
  expect(acked.sharedHistory).toEqual(doc.sharedHistory);
  await logout(page);

  // HR: Mitteilung mit Link zur Beurteilung
  await login(page, USERS.hr);
  await expect(bell(page)).toHaveAccessibleName(/Mitteilungen, \d+ neu/, { timeout: 15000 });
  await bell(page).click();
  await expect(newItems(page).filter({ hasText: `Die Beurteilung ${YEAR} von Clara Beispiel wurde nachträglich geändert und erneut freigegeben von ${USERS.managerA.name}.` })).toHaveCount(1);
  expect(guard.errors).toEqual([]);
});
