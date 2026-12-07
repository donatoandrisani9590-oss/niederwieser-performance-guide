// Neue App: HR trägt E-Mail-Adressen als bestätigt ein (Entscheidung des Auftraggebers vom 02.12.2026).
// Der Server prüft selbst: nur HR, nur Firmen-Adressen. Am Konto ändert sich sonst nichts.
import { test, expect, seed, USERS, login } from './helpers.mjs';
import { createUser, setDoc, listDocs } from '../e2e/seed.mjs';

const AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const OFFEN = { email: 'offen.konto@niederwiesergroup.com', password: 'Test-1234', name: 'Otto Offen' };
const FREMD = { email: 'fremd.konto@example.org', password: 'Test-1234', name: 'Frieda Fremd' };
let uidOffen, uidFremd;
test.beforeEach(async () => {
  await seed();
  uidOffen = await createUser({ ...OFFEN, verified: false });
  uidFremd = await createUser({ ...FREMD, verified: false });
  await setDoc(`registeredUsers/${uidOffen}`, { email: OFFEN.email, uid: uidOffen, fullName: OFFEN.name, createdAt: '2025-03-01T08:00:00.000Z' });
  await setDoc(`registeredUsers/${uidFremd}`, { email: FREMD.email, uid: uidFremd, fullName: FREMD.name, createdAt: '2025-03-01T08:00:00.000Z' });
});
const token = async (u) => (await (await fetch(`${AUTH}/accounts:signInWithPassword?key=fake-api-key`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: u.email, password: u.password, returnSecureToken: true }) })).json()).idToken;
const verifiedOf = async (u) => { const r = await (await fetch(`${AUTH}/accounts:lookup?key=fake-api-key`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idToken: await token(u) }) })).json(); return r.users[0].emailVerified === true; };
const row = (page, u) => page.getByTestId('users-table').locator(`tr[data-user="${u.email}"]`);

test('HR bestätigt eine Adresse einzeln; Stand in der Liste, Eintrag im Protokoll, fremde Adresse bleibt außen vor', async ({ page, guard }) => {
  expect(await verifiedOf(OFFEN)).toBe(false);
  await login(page, USERS.hr);
  await page.goto('/hr/benutzer');
  await expect(row(page, OFFEN).locator('[data-col="status"]')).toContainText('Adresse nicht bestätigt', { timeout: 15000 });
  await expect(row(page, USERS.managerA).locator('[data-col="status"]')).toContainText('Adresse bestätigt');
  // keine Firmen-Adresse: kein Menüpunkt, und der Sammel-Knopf zählt sie nicht mit
  await expect(page.getByTestId('verify-all')).toHaveText('Alle 1 Firmen-Adressen bestätigen');
  await row(page, FREMD).getByRole('button', { name: /^Aktionen für/ }).click();
  await expect(page.getByRole('menuitem', { name: 'Adresse bestätigen' }).filter({ visible: true })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await row(page, OFFEN).getByRole('button', { name: /^Aktionen für/ }).click();
  await page.getByRole('menuitem', { name: 'Adresse bestätigen', exact: true }).filter({ visible: true }).click();
  const box = page.getByRole('dialog', { name: 'Adresse als bestätigt eintragen?' });
  await expect(box).toContainText('Du trägst ein, dass die Adresse wirklich dieser Person gehört.');
  await expect(box).toContainText(OFFEN.email);
  await box.getByRole('button', { name: 'Als bestätigt eintragen' }).click();
  await expect(page.getByRole('status').filter({ hasText: '1 Adresse bestätigt' }).first()).toBeVisible();
  await expect(row(page, OFFEN).locator('[data-col="status"]')).toContainText('Adresse bestätigt');
  await expect(page.getByTestId('verify-all')).toHaveCount(0);
  expect(await verifiedOf(OFFEN)).toBe(true);
  expect(await verifiedOf(FREMD)).toBe(false);
  const log = (await listDocs('auditLog')).filter((d) => d.fields.action?.stringValue === 'email_confirmed_by_hr');
  expect(log.map((d) => d.fields.targetEmail.stringValue)).toEqual([OFFEN.email]);
  expect(guard.errors).toEqual([]);
});

test('Server prüft selbst: Führungskraft darf nicht bestätigen; fremde Adresse wird übersprungen; Sammel-Knopf bestätigt alle', async ({ page }) => {
  const call = async (u, body) => { const r = await fetch('http://127.0.0.1:5174/api/konten/bestaetigen', { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + (await token(u)), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, ...(await r.json()) }; };
  expect((await call(USERS.managerA, { uids: [uidOffen] })).status).toBe(403);
  expect((await call(USERS.managerA)).status).toBe(403);
  expect(await verifiedOf(OFFEN)).toBe(false);
  const mixed = await call(USERS.hr, { uids: [uidFremd, 'gibt-es-nicht'] });
  expect(mixed.confirmed).toEqual([]);
  expect(mixed.skipped.map((s) => s.code).sort()).toEqual(['nw/no-account', 'nw/not-company']);
  expect((await call(USERS.hr, { uids: [] })).status).toBe(400);
  await login(page, USERS.hr);
  await page.goto('/hr/benutzer');
  await page.getByTestId('verify-all').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Als bestätigt eintragen' }).click();
  await expect(page.getByTestId('verify-all')).toHaveCount(0);
  expect(await verifiedOf(OFFEN)).toBe(true);
  expect(await verifiedOf(FREMD)).toBe(false);
});

test('Konto aus der bisherigen App ohne Eintrag in der Liste: steht trotzdem in der Benutzerliste und wird mitbestätigt', async ({ page, guard }) => {
  const ALT = { email: 'alt.konto@niederwiesergroup.com', password: 'Test-1234', name: 'Alma Alt' };
  await createUser({ ...ALT, verified: false }); // kein Eintrag in registeredUsers
  await login(page, USERS.hr);
  await page.goto('/hr/benutzer');
  await expect(row(page, ALT).locator('[data-col="status"]')).toContainText('Aus der bisherigen App', { timeout: 15000 });
  await expect(row(page, ALT).locator('[data-col="status"]')).toContainText('Adresse nicht bestätigt');
  await expect(page.getByTestId('verify-all')).toHaveText('Alle 2 Firmen-Adressen bestätigen');
  // für so ein Konto gibt es nur, was ohne Eintrag geht (seit 07.12.2026 auch „Neues Passwort vergeben“: läuft über den Server, braucht keinen Eintrag)
  await row(page, ALT).getByRole('button', { name: /^Aktionen für/ }).click();
  await expect(page.getByRole('menuitem').filter({ visible: true })).toHaveText(['Neues Passwort vergeben', 'Passwort-Reset senden', 'Adresse bestätigen']);
  await page.keyboard.press('Escape');
  const entriesBefore = (await listDocs('registeredUsers')).length;
  await page.getByTestId('verify-all').click();
  await expect(page.getByRole('dialog')).toContainText(ALT.email);
  await page.getByRole('dialog').getByRole('button', { name: 'Als bestätigt eintragen' }).click();
  await expect(page.getByRole('status').filter({ hasText: '2 Adressen bestätigt' }).first()).toBeVisible();
  await expect(row(page, ALT).locator('[data-col="status"]')).toContainText('Adresse bestätigt');
  expect(await verifiedOf(ALT)).toBe(true);
  expect(await verifiedOf(OFFEN)).toBe(true);
  expect(await verifiedOf(FREMD)).toBe(false);
  expect((await listDocs('registeredUsers')).length).toBe(entriesBefore);
  expect(guard.errors).toEqual([]);
});
