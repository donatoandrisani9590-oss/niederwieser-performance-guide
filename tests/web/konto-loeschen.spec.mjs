// Neue App, Etappe 4: Konto löschen durch HR über den Server-Teil. Der Server prüft die Rechte selbst:
// nur HR, nie das eigene oder ein HR-Konto, kein Konto mit eigenem Team. Unterlagen bleiben unberührt.
import { test, expect, seed, USERS, nav, login, axe, readDoc } from './helpers.mjs';
import { createUser, listDocs, setDoc } from '../e2e/seed.mjs';

const AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const GAST = { email: 'gast.konto@niederwiesergroup.com', password: 'Test-1234', name: 'Gabi Gast' };
let gastUid;
test.beforeEach(async () => {
  await seed();
  gastUid = await createUser(GAST);
  await setDoc(`registeredUsers/${gastUid}`, { email: GAST.email, uid: gastUid, fullName: GAST.name, createdAt: '2025-03-01T08:00:00.000Z' });
});
const row = (page, user) => page.getByTestId('users-table').locator(`tr[data-user="${user.email}"]`);
const openMenu = async (page, user, name) => {
  await expect(page.getByRole('menuitem').filter({ visible: true })).toHaveCount(0);
  await row(page, user).getByRole('button', { name: `Aktionen für ${name}` }).click();
};
async function openUsers(page) {
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await page.getByTestId('hr-tools').getByRole('link', { name: 'Benutzer' }).click();
  await expect(page.getByTestId('users-table')).toBeVisible({ timeout: 15000 });
}
const signIn = async (user) => {
  const res = await fetch(`${AUTH}/accounts:signInWithPassword?key=fake-api-key`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: user.email, password: user.password, returnSecureToken: true }) });
  return { ok: res.ok, ...(await res.json()) };
};
const snapshot = async () => {
  const out = {};
  for (const c of ['teamMembers', 'teamAppraisals', 'salaryReviewData', 'salaryReviewAccess']) for (const d of await listDocs(c)) out[d.name] = JSON.stringify(d.fields);
  return out;
};
const audits = async () => (await Promise.all((await listDocs('auditLog')).map((d) => readDoc('auditLog/' + d.name.split('/').pop())))).filter((a) => a.action === 'user_deleted');

test('HR löscht ein Konto ohne Team: Anmeldung weg, Eintrag gesperrt, Protokoll, keine Unterlage verändert', async ({ page }) => {
  const before = await snapshot();
  await openUsers(page);
  await expect(page.getByTestId('users-table').locator('tbody tr')).toHaveCount(4);

  // HR-Konto (das eigene): kein Löschen im Menü
  await openMenu(page, USERS.hr, USERS.hr.name);
  await expect(page.getByRole('menuitem', { name: 'Konto löschen' }).filter({ visible: true })).toHaveCount(0);
  await page.keyboard.press('Escape');

  await openMenu(page, GAST, GAST.name);
  await page.getByRole('menuitem', { name: 'Konto löschen', exact: true }).filter({ visible: true }).click();
  const dialog = page.getByRole('dialog', { name: `Konto von ${GAST.name} löschen?` });
  await expect(dialog).toContainText('Alle Unterlagen bleiben unverändert erhalten');
  expect(await axe(page)).toEqual([]);
  const ok = dialog.getByRole('button', { name: 'Endgültig löschen' });
  await expect(ok).toBeDisabled();
  await dialog.getByLabel(/Zur Bestätigung die Adresse eintippen/).fill('falsch@niederwiesergroup.com');
  await expect(ok).toBeDisabled();
  await dialog.getByLabel(/Zur Bestätigung die Adresse eintippen/).fill(GAST.email);
  await ok.click();
  await expect(page.getByRole('status').filter({ hasText: 'Konto gelöscht' })).toBeVisible();
  await expect(row(page, GAST).locator('[data-col="status"]')).toContainText('Gesperrt');

  expect((await signIn(GAST)).ok).toBe(false); // das Anmelde-Konto gibt es nicht mehr
  expect((await signIn(USERS.managerA)).ok).toBe(true);
  const entry = await readDoc('registeredUsers/' + gastUid);
  expect(entry).toMatchObject({ email: GAST.email, uid: gastUid, fullName: GAST.name, disabled: true, disabledBy: USERS.hr.email });
  const log = await audits();
  expect(log).toHaveLength(1);
  expect(log[0]).toMatchObject({ by: USERS.hr.email, target: 'registeredUsers/' + gastUid, targetEmail: GAST.email });
  expect(await snapshot()).toEqual(before);
});

test('Konto mit Team: Hinweis statt Löschen; der Server lehnt auch den direkten Aufruf ab', async ({ page, request }) => {
  await openUsers(page);
  await openMenu(page, USERS.managerB, USERS.managerB.name);
  await page.getByRole('menuitem', { name: 'Konto löschen', exact: true }).filter({ visible: true }).click();
  const dialog = page.getByRole('dialog', { name: `Konto von ${USERS.managerB.name} löschen?` });
  await expect(dialog.getByTestId('delete-blocked')).toContainText('Ordne sie zuerst einer anderen Führungskraft zu');
  await expect(dialog.getByRole('button', { name: 'Endgültig löschen' })).toHaveCount(0);
  await expect(dialog.getByRole('link', { name: 'Zu den Berichtslinien' })).toHaveAttribute('href', '/hr/zuordnung');

  const hr = await signIn(USERS.hr), anna = await signIn(USERS.managerA), bernd = await signIn(USERS.managerB);
  const post = (token, body) => request.post('/api/konten', { headers: token ? { authorization: 'Bearer ' + token } : {}, data: body });
  const code = async (res) => res.status() + ' ' + (await res.json()).code;
  expect(await code(await post(null, { uid: gastUid, entryId: gastUid }))).toBe('401 nw/not-signed-in');
  expect(await code(await post('kein-token', { uid: gastUid, entryId: gastUid }))).toBe('401 nw/not-signed-in');
  expect(await code(await post(anna.idToken, { uid: gastUid, entryId: gastUid }))).toBe('403 nw/only-hr'); // Führungskraft
  expect(await code(await post(hr.idToken, { uid: bernd.localId, entryId: bernd.localId }))).toBe('409 nw/has-team');
  expect(await code(await post(hr.idToken, { uid: hr.localId, entryId: hr.localId }))).toBe('409 nw/own-account');
  expect(await code(await post(hr.idToken, { uid: 'gibt-es-nicht', entryId: 'gibt-es-nicht' }))).toBe('404 nw/no-account');
  expect(await code(await post(hr.idToken, { uid: '../x', entryId: gastUid }))).toBe('400 nw/bad-request');
  expect((await request.get('/api/konten', { headers: { authorization: 'Bearer ' + anna.idToken } })).status()).toBe(403);
  expect((await request.get('/api/konten')).status()).toBe(401);

  // nichts davon hat etwas verändert
  for (const u of [GAST, USERS.managerA, USERS.managerB, USERS.hr]) expect((await signIn(u)).ok).toBe(true);
  expect((await readDoc('registeredUsers/' + gastUid)).disabled).toBeUndefined();
  expect(await audits()).toHaveLength(0);
});

test('Leseprobe: kein „Konto löschen“ im Menü', async ({ page }) => {
  await page.addInitScript(() => window.sessionStorage.setItem('nw_web_readonly', '1'));
  await openUsers(page);
  await openMenu(page, GAST, GAST.name);
  await expect(page.getByRole('menuitem', { name: 'Name ändern' }).filter({ visible: true })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Konto löschen' }).filter({ visible: true })).toHaveCount(0);
});
