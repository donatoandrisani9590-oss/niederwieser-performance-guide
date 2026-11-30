// Neue App: „Zugänge vorbereiten“ (nur HR). Adressen bestätigen, Konten anlegen, einladen; HR bleibt dabei angemeldet.
import { test, expect, seed, USERS, nav, login, axe, readDoc, patchDoc } from './helpers.mjs';

test.beforeEach(async () => { await seed(); });
const row = (page, id) => page.getByTestId('access-table').locator(`tr[data-member="${id}"]`);

test('Adresse bestätigen, Konten gesammelt anlegen und einladen; nur die vorgesehenen Felder ändern sich', async ({ page, guard }) => {
  await patchDoc('teamMembers/tm-clara', { email: 'c.beispiel@niederwiesergroup.com' });
  await patchDoc('teamMembers/tm-david', { email: '' });
  const claraBefore = await readDoc('teamMembers/tm-clara');
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await page.getByTestId('hr-tools').getByRole('link', { name: 'Zugänge vorbereiten' }).click();
  await expect(page).toHaveTitle('Zugänge vorbereiten · Performance Manager · Niederwieser');
  await expect(row(page, 'tm-clara').locator('[data-col="state"]')).toHaveText('Bereit', { timeout: 15000 });
  await expect(row(page, 'tm-david')).toContainText('Vorschlag: d.muster@niederwiesergroup.com');
  await expect(row(page, 'tm-emil').locator('[data-col="state"]')).toHaveText('Keine Firmen-Adresse');
  expect(await axe(page)).toEqual([]);

  // fehlende Adresse: Vorschlag prüfen und speichern
  await row(page, 'tm-david').getByRole('button', { name: 'E-Mail-Adresse von David Muster bestätigen' }).click();
  await expect(page.getByRole('dialog').getByLabel('E-Mail-Adresse')).toHaveValue('d.muster@niederwiesergroup.com');
  await page.getByRole('dialog').getByRole('button', { name: 'Speichern' }).click();
  await expect(row(page, 'tm-david').locator('[data-col="state"]')).toHaveText('Bereit');

  // gesammelt anlegen
  await page.getByTestId('access-bulk').getByRole('button', { name: '2 Konten anlegen' }).click();
  await expect(page.getByRole('dialog')).toContainText('Zufallspasswort, das niemand kennt');
  await page.getByRole('dialog').getByRole('button', { name: '2 Konten anlegen' }).click();
  await expect(page.getByRole('status').filter({ hasText: '2 angelegt.' })).toBeVisible({ timeout: 20000 });
  await expect(row(page, 'tm-clara').locator('[data-col="state"]')).toHaveText('Konto vorhanden');
  const clara = await readDoc('teamMembers/tm-clara');
  expect(clara).toEqual({ ...claraBefore, accountExists: true, accountCreatedAt: clara.accountCreatedAt, accountCreatedBy: USERS.hr.email });
  // HR ist weiter angemeldet
  await expect(page.getByTestId('user-card')).toContainText('HR');

  // gesammelt einladen
  await page.getByTestId('access-bulk').getByRole('button', { name: '2 Einladungen senden' }).click();
  await page.getByRole('dialog').getByRole('button', { name: '2 Einladungen senden' }).click();
  await expect(page.getByRole('status').filter({ hasText: '2 gesendet.' })).toBeVisible({ timeout: 20000 });
  await expect(row(page, 'tm-david').locator('[data-col="state"]')).toContainText('Eingeladen am');
  const david = await readDoc('teamMembers/tm-david');
  expect([david.email, david.accountExists, david.accountInvitedBy, typeof david.accountInvitedAt]).toEqual(['d.muster@niederwiesergroup.com', true, USERS.hr.email, 'string']);
  await expect(page.getByTestId('access-bulk').getByRole('button', { name: /Einladung/ })).toBeDisabled();
  expect(guard.errors).toEqual([]);
});
