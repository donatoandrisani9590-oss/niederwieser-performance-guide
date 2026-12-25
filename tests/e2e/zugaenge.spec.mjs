// HR: „Zugänge vorbereiten“ und Sammel-Freigabe (Schalter userAdmin, standardmäßig aus).
// Konzept: docs/konzept/MEIN-BEREICH.md, Abschnitt „Zugänge für alle einrichten“. Nur Emulator und Testdaten.
import { test, expect, openApp, manualDialogs } from './fixtures.mjs';
import { seed, USERS, YEAR, PREV_YEAR, getDoc, setDoc, listDocs, createUser } from './seed.mjs';

const AUTH = 'http://127.0.0.1:9099';
const field = (doc, name) => { const v = doc && doc.fields && doc.fields[name]; return v ? Object.values(v)[0] : undefined; };
const plain = (v) => { const [k, x] = Object.entries(v)[0]; return k === 'mapValue' ? Object.fromEntries(Object.entries(x.fields || {}).map(([a, b]) => [a, plain(b)])) : k === 'arrayValue' ? (x.values || []).map(plain) : k === 'nullValue' ? null : k === 'integerValue' || k === 'doubleValue' ? Number(x) : x; };
const docPlain = (d) => Object.fromEntries(Object.entries(d.fields).map(([k, v]) => [k, plain(v)]));
const patch = async (path, changes) => setDoc(path, { ...docPlain(await getDoc(path)), ...changes });
const nav = (page) => page.getByRole('navigation', { name: 'Hauptnavigation' });
const oob = async (type) => ((await (await fetch(`${AUTH}/emulator/v1/projects/demo-nw-test/oobCodes`)).json()).oobCodes || []).filter((c) => c.requestType === type);
const audit = async (action) => (await listDocs('auditLog')).filter((d) => field(d, 'action') === action);
const D = 'niederwiesergroup.com';

async function login(page, user) {
  await openApp(page);
  await nav(page).getByText('Team-Übersicht', { exact: true }).click();
  await page.locator('input[type="email"]').fill(user.email);
  await page.locator('input[type="password"]').first().fill(user.password);
  await page.locator('form button[type="submit"]').click();
  await expect(page.getByTestId('user-card')).toBeVisible({ timeout: 15000 });
}
async function openAccess(page) {
  manualDialogs(page, true); // der Test liest und bedient die Nachfragen selbst
  await page.addInitScript(() => { window.__NW_FEATURES__ = { userAdmin: true, employeeArea: true }; });
  await login(page, USERS.hr);
  await page.getByText('HR Dashboard', { exact: true }).first().click();
  await page.getByRole('tab', { name: 'Benutzer' }).click();
  await page.getByRole('radio', { name: 'Zugänge vorbereiten' }).or(page.getByRole('button', { name: 'Zugänge vorbereiten' })).first().click();
  await expect(page.getByTestId('hr-access-table')).toBeVisible();
}
const row = (page, id) => page.locator(`[data-testid="hr-access-table"] tr[data-member="${id}"]`);
const confirm = async (page, name) => { const dlg = page.getByRole('dialog').last(); await dlg.getByRole('button', { name }).click(); await expect(page.getByRole('dialog')).toHaveCount(0); };

test.beforeEach(async () => { await seed(); });

test('Adresse bestätigen, Konto anlegen, einladen: die Person meldet sich mit eigenem Passwort an, HR bleibt angemeldet', async ({ page, consoleErrors }) => {
  await patch('teamMembers/tm-clara', { email: '' });
  await patch('teamMembers/tm-david', { email: `test.d.muster@${D}` });
  await patch('teamMembers/tm-emil', { email: `x.doppelt@${D}` });
  await patch('teamMembers/tm-frieda', { email: `x.doppelt@${D}` });
  const appraisalsBefore = JSON.stringify((await listDocs('teamAppraisals')).map((d) => d.fields));
  await openAccess(page);

  // 1. Fehlende Adresse: Vorschlag nach Firmenmuster, HR bestätigt
  await expect(row(page, 'tm-clara')).toContainText(`Vorschlag: c.beispiel@${D}`);
  await expect(row(page, 'tm-clara')).toContainText('E-Mail fehlt');
  await row(page, 'tm-clara').getByRole('button', { name: 'Vorschlag prüfen' }).click();
  await expect(page.getByRole('dialog').locator('input')).toHaveValue(`c.beispiel@${D}`);
  await confirm(page, 'Speichern');
  await expect(row(page, 'tm-clara')).toContainText('Bereit');
  // Die Anzeige zeigt die Änderung schon, bevor der Server sie bestätigt hat: deshalb warten statt einmal lesen
  await expect.poll(async () => field(await getDoc('teamMembers/tm-clara'), 'email')).toBe(`c.beispiel@${D}`);
  const clara = await getDoc('teamMembers/tm-clara');
  expect(field(clara, 'emailAddedBy')).toBe(USERS.hr.email);

  // 2. Dieselbe Adresse bei zwei verschiedenen Personen: kein Konto möglich, wird benannt
  await expect(row(page, 'tm-emil')).toContainText('Adresse mehrfach vergeben');
  await expect(row(page, 'tm-emil')).toContainText('Auch bei: Frieda Geteilt');
  await expect(row(page, 'tm-emil').getByRole('button')).toHaveCount(0);

  // 3. Konto anlegen: noch keine E-Mail, HR bleibt angemeldet
  const resetBefore = (await oob('PASSWORD_RESET')).length;
  await row(page, 'tm-david').getByRole('button', { name: 'Konto anlegen' }).click();
  await expect(page.getByRole('dialog')).toContainText('Es wird noch keine E-Mail verschickt');
  await confirm(page, 'Konto anlegen');
  await expect(row(page, 'tm-david')).toContainText('Konto vorhanden');
  expect((await oob('PASSWORD_RESET')).length).toBe(resetBefore);
  await expect(page.getByTestId('user-card')).toContainText(USERS.hr.name);
  await expect.poll(async () => field(await getDoc('teamMembers/tm-david'), 'accountExists')).toBe(true);
  const david = await getDoc('teamMembers/tm-david');
  expect(field(david, 'accountCreatedBy')).toBe(USERS.hr.email);
  await expect.poll(async () => (await audit('account_created')).length).toBe(1); // das Protokoll folgt nach der Markierung

  // 4. Einladung: Link zum Festlegen des Passworts
  await row(page, 'tm-david').getByRole('button', { name: 'Einladung senden' }).click();
  await confirm(page, 'Einladung senden');
  await expect(row(page, 'tm-david')).toContainText('Eingeladen am');
  const codes = (await oob('PASSWORD_RESET')).filter((c) => c.email === `test.d.muster@${D}`);
  expect((await oob('PASSWORD_RESET')).length).toBe(resetBefore + 1); // der Emulator behält Codes früherer Läufe, deshalb vorher/nachher
  await expect.poll(async () => field(await getDoc('teamMembers/tm-david'), 'accountInvitedBy')).toBe(USERS.hr.email);
  await expect.poll(async () => (await audit('account_invited')).length).toBe(1); // das Protokoll folgt nach der Markierung

  // Unterlagen bleiben unberührt; HR ist nach dem Neuladen weiter HR
  expect(JSON.stringify((await listDocs('teamAppraisals')).map((d) => d.fields))).toBe(appraisalsBefore);
  await page.reload();
  await expect(page.getByTestId('user-card')).toContainText(USERS.hr.name, { timeout: 15000 });

  // 5. Die Person legt über den Link ihr Passwort fest und meldet sich an
  const r = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:resetPassword?key=fake-api-key`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ oobCode: codes[codes.length - 1].oobCode, newPassword: 'Eigenes-Passwort-1' }) });
  expect(r.ok).toBe(true);
  await page.getByTestId('user-card').click();
  await page.getByRole('menuitem', { name: /Abmelden/ }).or(page.getByRole('button', { name: /Abmelden/ })).first().click();
  await login(page, { email: `test.d.muster@${D}`, password: 'Eigenes-Passwort-1' });
  await expect(page.getByTestId('user-card')).toContainText('David Muster');
  await nav(page).getByText('Mein Bereich', { exact: true }).click();
  await expect(page.getByTestId('my-area')).toBeVisible({ timeout: 15000 });
  expect(consoleErrors.filter((x) => !/auth\/|Failed to load resource/.test(x))).toEqual([]);
});

test('Sammel-Lauf: alle bereiten Konten anlegen (vorhandenes Konto wird erkannt), dann alle einladen', async ({ page }) => {
  await patch('teamMembers/tm-clara', { email: `test.c.beispiel@${D}` });
  await patch('teamMembers/tm-david', { email: `test.d.muster@${D}` });
  await patch('teamMembers/tm-emil', { email: `test.e.probe@${D}` });
  await createUser({ email: `test.e.probe@${D}`, password: 'Test-1234', name: 'Emil Probe' }); // Konto gibt es schon, HR weiß es noch nicht
  await openAccess(page);
  await page.getByRole('button', { name: 'Alle bereiten Konten anlegen (3)' }).click();
  await expect(page.getByRole('dialog')).toContainText('3 Konten anlegen?');
  await confirm(page, 'Konten anlegen');
  await expect(page.getByText('2 angelegt, 1 gab es schon.')).toBeVisible({ timeout: 20000 });
  for (const id of ['tm-clara', 'tm-david', 'tm-emil']) await expect(row(page, id)).toContainText('Konto vorhanden');
  expect(field(await getDoc('teamMembers/tm-emil'), 'accountCreatedAt')).toBeUndefined();
  const before = (await oob('PASSWORD_RESET')).length;
  // Eingeladen werden nur die hier angelegten Konten; das schon vorhandene bekommt keine ungefragte E-Mail
  await page.getByRole('button', { name: 'Einladungen senden (2)' }).click();
  await confirm(page, 'Einladungen senden');
  await expect(page.getByText('2 gesendet.')).toBeVisible({ timeout: 20000 });
  expect((await oob('PASSWORD_RESET')).length).toBe(before + 2);
  await expect(page.getByRole('button', { name: 'Einladungen senden (0)' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Alle bereiten Konten anlegen (0)' })).toBeDisabled();
  await expect(row(page, 'tm-emil').getByRole('button', { name: 'Einladung senden' })).toBeVisible();
});

test('Sammel-Freigabe eines Jahres: nur abgeschlossene Beurteilungen mit E-Mail, Entwurf und Zurückgenommenes bleiben', async ({ page }) => {
  const uidA = field(await getDoc('teamMembers/tm-clara'), 'userId');
  const mk = (id, employeeId, name, extra) => setDoc('teamAppraisals/' + id, { id, type: 'review', status: 'completed', period: PREV_YEAR, employeeId, employeeName: name, userId: uidA,
    createdAt: `${PREV_YEAR}-12-15T09:00:00.000Z`, updatedAt: `${YEAR}-01-20T09:00:00.000Z`, goals: [], coreScores: { fach: 4 }, formData: { employee: name }, ...extra });
  await mk('zz-david-draft', 'tm-david', 'David Muster', { status: 'draft' });
  await mk('zz-frieda-revoked', 'tm-frieda', 'Frieda Geteilt', { sharedWithEmployee: false, sharedRevokedAt: `${YEAR}-02-01T09:00:00.000Z` });
  await mk('zz-emil-noemail', 'tm-emil', 'Emil Probe', {});
  await patch('teamMembers/tm-emil', { email: '' });
  const untouched = async () => JSON.stringify((await listDocs('teamAppraisals')).filter((d) => field(d, 'sharedWithEmployeeAt') === undefined).map((d) => [d.name, d.fields]));
  await openAccess(page);
  const box = page.getByTestId('hr-share-year');
  await box.locator('select').selectOption(PREV_YEAR);
  await expect(box).toContainText('1 ohne E-Mail-Adresse');
  await expect(box).toContainText('1 zurückgenommen');
  const n = Number((await box.getByText(/bereit zur Freigabe/).textContent()).match(/(\d+) bereit zur Freigabe/)[1]);
  expect(n).toBeGreaterThan(0);
  const before = await untouched();
  await box.getByRole('button', { name: `${n} Beurteilungen ${PREV_YEAR} freigeben` }).click();
  await expect(page.getByRole('dialog')).toContainText('Entwürfe werden nie freigegeben');
  await confirm(page, `${n} freigeben`);
  await expect(page.getByText(`${n} Beurteilungen ${PREV_YEAR} freigegeben.`)).toBeVisible({ timeout: 20000 });
  await expect(box).toContainText('0 bereit zur Freigabe');
  const prev = await getDoc('teamAppraisals/ap-clara-review-prev');
  expect(field(prev, 'sharedWithEmployee')).toBe(true);
  expect(field(prev, 'sharedWithEmployeeBy')).toBe(USERS.hr.email);
  expect(prev.fields.sharedSnapshot.mapValue.fields.status.stringValue).toBe('completed');
  expect(field(await getDoc('teamAppraisals/zz-david-draft'), 'sharedWithEmployee')).toBeUndefined();
  expect(field(await getDoc('teamAppraisals/zz-frieda-revoked'), 'sharedWithEmployee')).toBe(false);
  expect(field(await getDoc('teamAppraisals/zz-emil-noemail'), 'sharedWithEmployee')).toBeUndefined();
  await expect.poll(async () => (await audit('share_with_employee')).length).toBe(n);
  // Alle nicht freigegebenen Unterlagen sind Feld für Feld unverändert
  const after = JSON.parse(await untouched());
  expect(after).toEqual(JSON.parse(before).filter(([name]) => after.some(([x]) => x === name)));
});
