// Neue App, HR-Stammdaten (hinter dem Schalter, Standard: aus): mehrere Personen auf einmal zuordnen, Zuordnung aus
// einer Datei, letzten Wechsel zurücknehmen, Stammdaten ändern. Keine Unterlage wird angefasst.
import { test, expect, seed, USERS, nav, login, axe, readDoc } from './helpers.mjs';
import { listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
const appraisals = async () => JSON.stringify(await listDocs('teamAppraisals'));
const audit = async (action) => (await Promise.all((await listDocs('auditLog')).map((d) => readDoc('auditLog/' + d.name.split('/').pop())))).filter((e) => e.action === action);
const line = (page, id) => page.getByTestId('lines-table').locator(`tr[data-member="${id}"]`);
const switchOn = (page) => page.addInitScript(() => { try { window.sessionStorage.setItem('nw_web_stammdaten', '1'); } catch {} });
async function openLines(page) {
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await page.getByTestId('hr-tools').getByRole('link', { name: 'Berichtslinien' }).click();
  await expect(page.getByTestId('lines-table')).toBeVisible({ timeout: 15000 });
}

test('Schalter aus: Die Seite sieht aus wie bisher', async ({ page, guard }) => {
  await openLines(page);
  await expect(page.getByTestId('master-tools')).toHaveCount(0);
  await expect(page.getByTestId('lines-table').getByRole('checkbox')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Stammdaten/ })).toHaveCount(0);
  await line(page, 'tm-emil').getByRole('button', { name: 'Emil Probe neu zuordnen' }).click();
  await expect(page.getByTestId('lines-undo')).toHaveCount(0);
});

test('Auswahl neu zuordnen: Vorschau, jeder Wechsel im Verlauf, Unterlagen unverändert, danach zurücknehmen', async ({ page, guard }) => {
  await switchOn(page);
  const docsBefore = await appraisals();
  const before = { emil: await readDoc('teamMembers/tm-emil'), clara: await readDoc('teamMembers/tm-clara'), frieda: await readDoc('teamMembers/tm-frieda') };
  const bernd = before.frieda.userId;
  await openLines(page);
  await page.getByRole('checkbox', { name: 'Emil Probe auswählen' }).check();
  await page.getByRole('checkbox', { name: 'Clara Beispiel auswählen' }).check();
  await page.getByRole('checkbox', { name: 'Frieda Geteilt auswählen' }).check();
  await expect(page.getByTestId('master-tools')).toContainText('3 Personen ausgewählt');
  await page.getByRole('button', { name: 'Auswahl neu zuordnen' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: /zuordnen$/ })).toBeDisabled();
  await dialog.getByLabel('Neue Führungskraft').selectOption({ label: `Bernd Testmann (${USERS.managerB.email})` });
  await expect(page.getByTestId('bulk-preview')).toContainText('Emil Probe: Anna Testleiterin → Bernd Testmann');
  await expect(page.getByTestId('bulk-preview')).toContainText('Frieda Geteilt: bleibt bei Bernd Testmann');
  await expect(page.getByTestId('move-preview')).toContainText(/Unterlagen? aus \d+ Jahr(en)? erschein(t|en) danach bei Bernd Testmann, am selben Platz wie heute\./);
  await dialog.getByLabel('Grund').fill('Neue Abteilung');
  expect(await axe(page)).toEqual([]);
  await dialog.getByRole('button', { name: '2 Personen zuordnen' }).click();
  await expect(page.getByRole('status').filter({ hasText: '2 Personen neu zugeordnet' })).toBeVisible();
  await expect(line(page, 'tm-emil').locator('[data-col="manager"]')).toHaveText('Bernd Testmann');
  await expect(line(page, 'tm-clara').locator('[data-col="manager"]')).toHaveText('Bernd Testmann');
  await expect(page.getByTestId('lines-table').getByRole('checkbox', { checked: true })).toHaveCount(0);

  for (const key of ['emil', 'clara']) {
    const after = await readDoc(`teamMembers/tm-${key}`);
    expect(after.userId).toBe(bernd);
    expect(after.managerHistory).toHaveLength(1);
    expect(after.managerHistory[0]).toMatchObject({ fromUserId: before[key].userId, toUserId: bernd, by: USERS.hr.email, reason: 'Neue Abteilung', keptAccess: false });
    // sonst ändert sich am Eintrag nichts
    expect(after).toEqual({ ...before[key], userId: bernd, ownerEmail: USERS.managerB.email, managerHistory: after.managerHistory });
  }
  expect(await readDoc('teamMembers/tm-frieda')).toEqual(before.frieda);
  expect(await appraisals()).toBe(docsBefore);

  // Letzten Wechsel zurücknehmen: Emil gehört wieder zu Anna, der Verlauf hat zwei Einträge
  await line(page, 'tm-emil').getByRole('button', { name: 'Emil Probe neu zuordnen' }).click();
  await expect(page.getByTestId('lines-undo')).toContainText('Ordnet die Person wieder Anna Testleiterin zu.');
  await page.getByRole('button', { name: 'Letzten Wechsel zurücknehmen' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Zurückgenommen: Emil Probe gehört wieder zum Team von Anna Testleiterin' })).toBeVisible();
  const back = await readDoc('teamMembers/tm-emil');
  expect(back.userId).toBe(before.emil.userId);
  expect(back.ownerEmail).toBe(USERS.managerA.email);
  expect(back.managerHistory).toHaveLength(2);
  expect(back.managerHistory[1]).toMatchObject({ fromUserId: bernd, toUserId: before.emil.userId, reason: 'Wechsel zurückgenommen' });
  expect(await appraisals()).toBe(docsBefore);
});

test('Zuordnung aus Datei: Vorschau je Zeile, nur eindeutige Zeilen werden ausgeführt', async ({ page, guard }) => {
  await switchOn(page);
  const docsBefore = await appraisals();
  const bernd = (await readDoc('teamMembers/tm-frieda')).userId;
  const davidBefore = await readDoc('teamMembers/tm-david');
  await openLines(page);
  const csv = [
    'Mitarbeiter;Führungskraft',
    `Emil Probe;${USERS.managerB.email}`,
    `Frieda Geteilt;${USERS.managerB.email}`,
    `Niemand Bekannt;${USERS.managerB.email}`,
    'David Muster;kein.konto@niederwiesergroup.com',
    'Clara Beispiel;keine-adresse',
    `emil probe;${USERS.managerA.email}`,
  ].join('\n');
  await page.getByTestId('lines-file').setInputFiles({ name: 'zuordnung.csv', mimeType: 'text/csv', buffer: Buffer.from(csv, 'utf8') });
  const dialog = page.getByTestId('csv-dialog');
  await expect(dialog.locator('tbody tr')).toHaveCount(6);
  await expect(dialog.locator('tr[data-status="same"]')).toContainText('Schon dort');
  await expect(dialog.locator('tr[data-status="noEmployee"]')).toContainText('Mitarbeiter nicht gefunden');
  await expect(dialog.locator('tr[data-status="noManager"]')).toContainText('Führungskraft hat noch kein Konto');
  await expect(dialog.locator('tr[data-status="badManager"]')).toContainText('fehlt oder ist ungültig');
  await expect(dialog.locator('tr[data-status="duplicate"]')).toHaveCount(2); // Emil steht zweimal in der Datei: keine der beiden Zeilen wird ausgeführt
  await expect(page.getByTestId('csv-summary')).toHaveText('0 Zeilen werden ausgeführt, 6 werden übersprungen.');
  await expect(page.getByRole('dialog').getByRole('button', { name: '0 Personen zuordnen' })).toBeDisabled();
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.getByTestId('lines-file').setInputFiles({ name: 'zuordnung.csv', mimeType: 'text/csv', buffer: Buffer.from(`Emil Probe;${USERS.managerB.email}\nDavid Muster;kein.konto@niederwiesergroup.com\n`, 'utf8') });
  await expect(page.getByTestId('csv-summary')).toHaveText('1 Zeile wird ausgeführt, 1 wird übersprungen.');
  await page.getByRole('dialog').getByRole('button', { name: '1 Person zuordnen' }).click();
  await expect(page.getByRole('status').filter({ hasText: '1 Person neu zugeordnet' })).toBeVisible();
  await expect.poll(async () => (await readDoc('teamMembers/tm-emil')).userId).toBe(bernd);
  expect(await readDoc('teamMembers/tm-david')).toEqual(davidBefore);
  expect(await appraisals()).toBe(docsBefore);
});

test('Stammdaten ändern: nur geänderte Felder, alt und neu im Protokoll, doppelte Adresse wird abgelehnt', async ({ page, guard }) => {
  await switchOn(page);
  const docsBefore = await appraisals();
  const before = await readDoc('teamMembers/tm-emil');
  const clara = await readDoc('teamMembers/tm-clara');
  await openLines(page);
  await page.getByRole('button', { name: 'Stammdaten von Emil Probe ändern' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel('Stelle')).toHaveValue('Techniker');
  await expect(dialog.getByRole('button', { name: 'Speichern' })).toBeDisabled();
  if (clara.email) {
    await dialog.getByLabel('E-Mail-Adresse').fill(String(clara.email).toUpperCase());
    await expect(dialog.getByRole('alert')).toContainText('Diese Adresse ist schon bei Clara Beispiel eingetragen.');
    await expect(dialog.getByRole('button', { name: 'Speichern' })).toBeDisabled();
    await dialog.getByLabel('E-Mail-Adresse').fill(String(before.email || ''));
  }
  await dialog.getByLabel('Stelle').fill('Servicetechniker');
  await dialog.getByLabel('Abteilung').fill('Service');
  expect(await axe(page)).toEqual([]);
  await dialog.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Stammdaten von Emil Probe gespeichert' })).toBeVisible();
  await expect(line(page, 'tm-emil').locator('th')).toContainText('Servicetechniker · Service');
  const after = await readDoc('teamMembers/tm-emil');
  expect(after).toEqual({ ...before, position: 'Servicetechniker', department: 'Service', masterChangedAt: after.masterChangedAt, masterChangedBy: USERS.hr.email });
  const log = await audit('member_master_changed');
  expect(log).toHaveLength(1);
  expect(log[0]).toMatchObject({ by: USERS.hr.email, employeeId: 'tm-emil', memberName: 'Emil Probe' });
  expect(log[0].reason).toContain('position: Techniker → Servicetechniker');
  expect(await appraisals()).toBe(docsBefore);
});

test('Passwort zurücksetzen: Hinweis zum Link, mit Schalter auch „zuletzt gesendet“', async ({ page, guard }) => {
  await switchOn(page);
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await page.getByTestId('hr-tools').getByRole('link', { name: 'Benutzer' }).click();
  const open = async () => {
    await page.getByRole('button', { name: /Aktionen für Anna Testleiterin/ }).click();
    await page.getByRole('menuitem', { name: /Passwort/ }).click();
  };
  await open();
  await expect(page.getByTestId('reset-hint')).toContainText('Der Link in der E-Mail gilt eine Stunde.');
  await expect(page.getByTestId('reset-last')).toHaveText('Bisher wurde keine Reset-Mail gesendet.');
  await page.getByRole('dialog').getByRole('button', { name: /senden/i }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await open();
  await expect(page.getByTestId('reset-last')).toContainText(/^Zuletzt gesendet: \d{2}\.\d{2}\.\d{4}/);
});
