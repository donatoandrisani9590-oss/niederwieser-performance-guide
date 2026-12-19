// Klick-Prüfung 19.12.2026: Knöpfe tun, was ihre Beschriftung verspricht. Je behobenem Fund ein Test.
import { test, expect, seed, USERS, nav, login, patchDoc } from './helpers.mjs';

test.beforeEach(async () => { await seed(); });

// K1: Solange eine Sammel-Aktion läuft, ist „Abbrechen“ gesperrt wie X und Escape. Vorher schloss es nur das Fenster,
// die Schleife lief unsichtbar weiter (hier: Konten wurden trotzdem angelegt).
test('K1: „Abbrechen“ ist gesperrt, solange „Konten anlegen“ läuft; danach geht es wieder', async ({ page, guard }) => {
  await patchDoc('teamMembers/tm-clara', { email: 'c.beispiel@niederwiesergroup.com' });
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await page.getByTestId('hr-tools').getByRole('link', { name: 'Zugänge vorbereiten' }).click();
  await page.getByTestId('access-bulk').getByRole('button', { name: /Kont(o|en) anlegen/ }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Abbrechen' })).toBeEnabled();
  let release; const held = new Promise((r) => { release = r; });
  await page.route('**/accounts:signUp**', async (route) => { await held; await route.continue(); });
  await dialog.getByRole('button', { name: /Kont(o|en) anlegen/ }).click();
  await expect(dialog.getByRole('button', { name: 'Abbrechen' })).toBeDisabled();
  await expect(dialog.getByRole('button', { name: 'Schließen' })).toBeDisabled();
  release();
  await expect(page.getByRole('status').filter({ hasText: 'angelegt' })).toBeVisible({ timeout: 20000 });
  await expect(dialog).toHaveCount(0);
  await page.unroute('**/accounts:signUp**');
  expect(guard.errors).toEqual([]);
});
