// Neue App: wartende Selbstreflexionen übernehmen und Einladung senden (Felder und Ablauf wie in der bisherigen App).
import { test, expect, seed, USERS, nav, login, readDoc } from './helpers.mjs';
import { createUser, setDoc, listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });

test('Wartende Selbstreflexion: Hinweis auf der Startseite, Übernahme legt den Mitarbeiter an und ordnet die Unterlage zu', async ({ page }) => {
  const chef = { email: 'test.chefin@niederwiesergroup.com', password: 'Test-1234', name: 'Carla Chefin' };
  const uid = await createUser(chef);
  await setDoc('teamAppraisals/ap-wartend', { type: 'self_assessment_standalone', status: 'completed', isStandalone: true, employeeName: 'Nils Neuling', employeeEmail: 'nils.neuling@niederwiesergroup.com',
    formData: { employee: 'Nils Neuling', position: 'Lagerist' }, pendingForEmail: chef.email, pendingStatus: 'pending_claim', period: '2026', createdAt: '2026-11-01T08:00:00.000Z', finalGPS: 3.4 });
  const before = await readDoc('teamAppraisals/ap-wartend');
  const members = (await listDocs('teamMembers')).length;
  await login(page, chef);
  await expect(nav(page).getByRole('link', { name: 'Mein Team' })).toHaveCount(0);
  const box = page.getByTestId('pending-self');
  await expect(box).toContainText('1 Selbstreflexion wartet auf dich');
  await expect(box).toContainText('Nils Neuling');
  await box.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page).toHaveURL(/\/team$/, { timeout: 15000 });
  await expect(page.getByTestId('team-table').locator('tbody tr')).toHaveCount(1, { timeout: 15000 });
  await expect(page.getByTestId('team-table')).toContainText('Nils Neuling');
  const after = await readDoc('teamAppraisals/ap-wartend');
  expect((await listDocs('teamMembers')).length).toBe(members + 1);
  const member = await readDoc('teamMembers/' + after.employeeId);
  expect([member.name, member.position, member.email, member.userId, member.ownerEmail]).toEqual(['Nils Neuling', 'Lagerist', 'nils.neuling@niederwiesergroup.com', uid, chef.email]);
  expect(after).toEqual({ ...before, userId: uid, employeeId: after.employeeId, pendingStatus: 'claimed', claimedAt: after.claimedAt, claimedByEmail: chef.email });
  // erledigt: kein Hinweis mehr
  await nav(page).getByRole('link', { name: 'Start', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toContainText('Hallo');
  await expect(page.getByTestId('pending-self')).toHaveCount(0);
});

test('Einladung senden: fertiger Text mit persönlichem Link, Mail-Programm und Kopieren', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await login(page, USERS.managerA);
  await nav(page).getByRole('link', { name: 'Mein Team' }).click();
  await page.getByTestId('team-table').locator('tr[data-member="tm-emil"]').getByRole('button', { name: 'Aktionen für Emil Probe' }).click();
  await page.getByRole('menuitem', { name: 'Einladung senden', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByTestId('invite-to')).toHaveText('An: tm-emil@test.local');
  const text = await dialog.getByLabel('Text der Einladung').inputValue();
  expect(text).toContain('Vorbereitung Jahresgespräch – Selbstreflexion');
  expect(text).toContain('Hallo Emil Probe,');
  expect(text).toMatch(/http:\/\/127\.0\.0\.1:5174\/s\?accessCode=CODE-tm-emil/);
  const href = await dialog.getByTestId('invite-mailto').getAttribute('href');
  expect(href.startsWith('mailto:tm-emil@test.local?subject=Vorbereitung%20Jahresgespr')).toBe(true);
  expect(decodeURIComponent(href)).toContain('/s?accessCode=CODE-tm-emil');
  await dialog.getByRole('button', { name: 'Text kopieren' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Einladung kopiert' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(text);
});
