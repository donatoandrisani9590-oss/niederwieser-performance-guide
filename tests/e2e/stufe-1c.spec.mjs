// Umstellung auf Regel-Stufe 1c (nur bestätigte Firmen-Adressen), bisherige App. Läuft nur mit den 1c-Regeln (npm run rules:1c).
import { test, expect, openApp } from './fixtures.mjs';
import { seed, USERS, createUser, confirmEmail, setDoc, listDocs } from './seed.mjs';

test.skip(process.env.NW_RULES !== '1c', 'Nur mit den Regeln der Stufe 1c');

const MAIL = 'bestand.konto@niederwiesergroup.com';
const signIn = async (page, email) => {
  await openApp(page);
  await page.getByText('Team-Übersicht', { exact: true }).first().click();
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').first().fill('Test-1234');
  await page.locator('form button[type="submit"]').click();
};

test('Bestandskonto ohne bestätigte Adresse: Sperrseite, bestätigen, danach ist das Team wieder da', async ({ page, consoleErrors }) => {
  await seed();
  const uid = await createUser({ email: MAIL, password: 'Test-1234', name: 'Berta Bestand', verified: false });
  await setDoc(`registeredUsers/${uid}`, { email: MAIL, uid, fullName: 'Berta Bestand', createdAt: '2025-03-01T08:00:00.000Z' });
  await setDoc('teamMembers/tm-greta', { name: 'Greta Bestand', position: 'Logistik', department: '', email: 'tm-greta@test.local', userId: uid, ownerEmail: MAIL, accessCode: 'CODE-tm-greta', createdAt: '2025-02-01T08:00:00.000Z', invitedAt: null, lastReminderAt: null });
  await setDoc('appConfig/access', { requireVerifiedEmail: true });
  const before = JSON.stringify([await listDocs('teamMembers'), await listDocs('teamAppraisals')]);

  await signIn(page, MAIL);
  const gate = page.getByTestId('account-gate-verify');
  await expect(gate).toBeVisible({ timeout: 15000 });
  await gate.getByRole('button', { name: /E-Mail erneut senden|Bestätigungs-Mail senden/ }).click();
  await confirmEmail(MAIL);
  await page.getByRole('button', { name: 'Ich habe bestätigt' }).click();
  await expect(page.getByTestId('user-card')).toBeVisible({ timeout: 15000 });
  await expect(gate).toHaveCount(0);
  await page.getByText('Team-Übersicht', { exact: true }).first().click();
  await expect(page.getByRole('row').filter({ hasText: 'Greta Bestand' })).toBeVisible({ timeout: 15000 });
  expect(JSON.stringify([await listDocs('teamMembers'), await listDocs('teamAppraisals')])).toBe(before);
  expect(consoleErrors).toEqual([]);
});

test('Bestätigte Führungskraft merkt nichts von der Umstellung', async ({ page, consoleErrors }) => {
  await seed();
  await setDoc('appConfig/access', { requireVerifiedEmail: true });
  await signIn(page, USERS.managerA.email);
  await expect(page.getByText('4 Mitarbeiter')).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId('account-gate-verify')).toHaveCount(0);
  await expect(page.getByTestId('verify-hint')).toHaveCount(0);
  expect(consoleErrors).toEqual([]);
});
