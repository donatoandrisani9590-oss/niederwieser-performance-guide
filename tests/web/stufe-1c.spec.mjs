// Umstellung auf Regel-Stufe 1c (nur bestätigte Firmen-Adressen), neue App. Läuft nur mit den 1c-Regeln:
//   NW_RULES=1c npx playwright test -c playwright.web.config.mjs web/stufe-1c.spec.mjs
import { test, expect, seed, USERS, login, readDoc } from './helpers.mjs';
import { createUser, setDoc, listDocs } from '../e2e/seed.mjs';

test.skip(process.env.NW_RULES !== '1c', 'Nur mit den Regeln der Stufe 1c');

const AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const BESTAND = { email: 'bestand.konto@niederwiesergroup.com', password: 'Test-1234', name: 'Berta Bestand' };
const token = async (u) => (await (await fetch(`${AUTH}/accounts:signInWithPassword?key=fake-api-key`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: u.email, password: u.password, returnSecureToken: true }) })).json()).idToken;
const signIn = async (page, u) => {
  await page.goto('/anmelden');
  await page.getByLabel('E-Mail-Adresse').fill(u.email);
  await page.getByLabel('Passwort').fill(u.password);
  await page.getByRole('button', { name: 'Anmelden' }).click();
};
let uid;
test.beforeEach(async () => {
  await seed();
  // Bestandskonto von vor der Umstellung: Eintrag ohne verifyRequired, Adresse nicht bestätigt, eigene Mitarbeiterin
  uid = await createUser({ ...BESTAND, verified: false });
  await setDoc(`registeredUsers/${uid}`, { email: BESTAND.email, uid, fullName: BESTAND.name, createdAt: '2025-03-01T08:00:00.000Z' });
  await setDoc('teamMembers/tm-greta', { name: 'Greta Bestand', position: 'Logistik', department: '', email: 'tm-greta@test.local', userId: uid, ownerEmail: BESTAND.email, accessCode: 'CODE-tm-greta', createdAt: '2025-02-01T08:00:00.000Z', invitedAt: null, lastReminderAt: null });
  await setDoc('appConfig/access', { requireVerifiedEmail: true });
});

test('Bestandskonto ohne bestätigte Adresse: Sperrseite; HR trägt die Bestätigung ein; danach ist alles wieder da', async ({ page, guard }) => {
  const before = JSON.stringify([await listDocs('teamMembers'), await listDocs('teamAppraisals')]);
  await signIn(page, BESTAND);
  await expect(page.getByTestId('verify-gate')).toContainText(BESTAND.email, { timeout: 15000 });
  await page.getByRole('button', { name: 'Ich habe bestätigt' }).click();
  await expect(page.getByTestId('verify-gate').getByRole('alert')).toContainText('noch nicht bestätigt');

  const r = await fetch('http://127.0.0.1:5174/api/konten/bestaetigen', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + (await token(USERS.hr)) }, body: JSON.stringify({ uids: [uid] }) });
  expect((await r.json()).confirmed).toEqual([uid]);
  await page.getByRole('button', { name: 'Ich habe bestätigt' }).click();
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toHaveText('Hallo Berta', { timeout: 15000 });
  await page.goto('/team');
  await expect(page.getByText('Greta Bestand').filter({ visible: true }).first()).toBeVisible({ timeout: 15000 });
  expect(JSON.stringify([await listDocs('teamMembers'), await listDocs('teamAppraisals')])).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('Bestätigte Konten merken nichts: Führungskraft und HR kommen ohne Sperrseite hinein', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await expect(page.getByTestId('verify-gate')).toHaveCount(0);
  await page.goto('/team');
  await expect(page.getByText('David Muster').filter({ visible: true }).first()).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await login(page, USERS.hr);
  await expect(page.getByTestId('verify-gate')).toHaveCount(0);
  await page.goto('/hr/benutzer');
  await expect(page.getByTestId('users-table').locator(`tr[data-user="${BESTAND.email}"]`)).toContainText('Adresse nicht bestätigt', { timeout: 15000 });
  expect(guard.errors).toEqual([]);
});

test('Mitarbeiter-Link: öffnen, ausfüllen und abschicken geht ohne Konto und ohne Sperrseite', async ({ page, guard }) => {
  const ids = async () => (await listDocs('teamAppraisals')).map((d) => d.name.split('/').pop());
  const before = await ids();
  await page.goto('/s?accessCode=CODE-tm-emil');
  await page.getByRole('button', { name: 'Selbstreflexion starten' }).click({ timeout: 15000 });
  await page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ }).fill('Anlagen im Griff');
  await page.getByRole('button', { name: 'Abschicken' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Jetzt abschicken' }).click();
  await expect(page.getByTestId('self-thanks')).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId('verify-gate')).toHaveCount(0);
  const created = (await ids()).filter((id) => !before.includes(id));
  expect(created).toHaveLength(1);
  const doc = await readDoc('teamAppraisals/' + created[0]);
  expect([doc.employeeId, doc.status, doc.formData.strengths1]).toEqual(['tm-emil', 'completed', 'Anlagen im Griff']);
  expect(guard.errors).toEqual([]);
});
