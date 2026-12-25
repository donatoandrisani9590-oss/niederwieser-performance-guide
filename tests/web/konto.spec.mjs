// Neue App: Mein Konto in „Mein Bereich“. Eigenen Namen und eigenes Passwort ändern; die E-Mail-Adresse bleibt.
import { test, expect, seed, USERS, login, axe } from './helpers.mjs';
import { listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });

test('Name ändern: sofort sichtbar, im eigenen Konto-Eintrag gespeichert, im Protokoll vermerkt', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await page.goto('/ich');
  const box = page.getByTestId('my-account');
  await expect(box.getByTestId('account-name')).toHaveText('Anna Testleiterin');
  await expect(box).toContainText(USERS.managerA.email);
  await expect(box).toContainText('Ändern kann sie nur HR.');
  expect(await axe(page)).toEqual([]);
  await box.getByRole('button', { name: 'Name ändern' }).click();
  const dialog = page.getByRole('dialog', { name: 'Name ändern' });
  const input = dialog.getByLabel('Vor- und Nachname');
  await expect(input).toHaveValue('Anna Testleiterin');
  // unverändert oder nur ein Wort: nicht speicherbar, der Grund steht am Feld
  await expect(dialog.getByRole('button', { name: 'Speichern' })).toBeDisabled();
  await input.fill('Anna');
  await expect(dialog.getByText('Bitte gib Vor- und Nachname ein.')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Speichern' })).toBeDisabled();
  await input.fill('  Anna   Neuname ');
  expect(await axe(page)).toEqual([]);
  await dialog.getByRole('button', { name: 'Speichern' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText('Dein Name ist geändert.')).toBeVisible();
  await expect(box.getByTestId('account-name')).toHaveText('Anna Neuname');
  // nach neuem Laden weiter da
  await page.reload();
  await expect(page.getByTestId('account-name')).toHaveText('Anna Neuname');
  const f = (d, k) => d.fields[k]?.stringValue;
  const entry = (await listDocs('registeredUsers')).find((d) => f(d, 'fullName') === 'Anna Neuname');
  expect(entry).toBeTruthy();
  expect(f(entry, 'fullNameChangedBy')).toBe(USERS.managerA.email);
  expect(f(entry, 'email')).toBe(USERS.managerA.email); // Adresse unberührt
  const log = (await listDocs('auditLog')).filter((d) => f(d, 'action') === 'own_name_changed');
  expect(log.map((d) => [f(d, 'from'), f(d, 'to'), f(d, 'by')])).toEqual([['Anna Testleiterin', 'Anna Neuname', USERS.managerA.email]]);
  expect(guard.errors).toEqual([]);
});

test('Passwort ändern: falsches bisheriges wird abgelehnt, Regeln stehen am Feld, danach gilt nur das neue', async ({ page }) => {
  await login(page, USERS.managerB);
  await page.goto('/ich');
  await page.getByTestId('my-account').getByRole('button', { name: 'Passwort ändern' }).click();
  const dialog = page.getByRole('dialog', { name: 'Passwort ändern' });
  const save = dialog.getByRole('button', { name: 'Speichern' });
  await expect(dialog.getByText('Mindestens 6 Zeichen.')).toBeVisible();
  await expect(save).toBeDisabled();
  await dialog.getByLabel('Bisheriges Passwort').fill('falsch-9999');
  await dialog.getByLabel('Neues Passwort').fill('Neu-5678');
  await dialog.getByLabel('Passwort wiederholen').fill('Neu-567');
  await expect(dialog.getByText('Die beiden Passwörter stimmen nicht überein.')).toBeVisible();
  await expect(save).toBeDisabled();
  await dialog.getByLabel('Passwort wiederholen').fill('Neu-5678');
  expect(await axe(page)).toEqual([]);
  await save.click();
  await expect(dialog.getByRole('alert')).toHaveText('Das bisherige Passwort stimmt nicht.');
  // gleiches Passwort wie bisher: nicht speicherbar
  await dialog.getByLabel('Bisheriges Passwort').fill('Neu-5678');
  await expect(dialog.getByText('Das neue Passwort muss sich vom bisherigen unterscheiden.')).toBeVisible();
  await expect(save).toBeDisabled();
  await dialog.getByLabel('Bisheriges Passwort').fill(USERS.managerB.password);
  await save.click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText('Dein Passwort ist geändert.')).toBeVisible();
  // angemeldet geblieben
  await expect(page.getByTestId('my-account')).toBeVisible();
  // abmelden: altes Passwort geht nicht mehr, das neue schon
  await page.getByRole('button', { name: 'Abmelden' }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/anmelden/);
  await page.getByLabel('E-Mail-Adresse').fill(USERS.managerB.email);
  await page.getByLabel('Passwort', { exact: true }).fill(USERS.managerB.password);
  await page.getByRole('button', { name: 'Anmelden', exact: true }).click();
  await expect(page.locator('#login-error')).toBeVisible();
  await page.getByLabel('Passwort', { exact: true }).fill('Neu-5678');
  await page.getByRole('button', { name: 'Anmelden', exact: true }).click();
  await expect(page).not.toHaveURL(/\/anmelden/);
});

test('Leseprobe: Name und Passwort lassen sich nicht ändern, die Meldung sagt warum', async ({ page }) => {
  await login(page, USERS.managerA);
  await page.evaluate(() => sessionStorage.setItem('nw_web_readonly', '1'));
  await page.goto('/ich');
  await page.getByTestId('my-account').getByRole('button', { name: 'Name ändern' }).click();
  const dialog = page.getByRole('dialog', { name: 'Name ändern' });
  await dialog.getByLabel('Vor- und Nachname').fill('Anna Anders');
  await dialog.getByRole('button', { name: 'Speichern' }).click();
  await expect(dialog.getByRole('alert')).toContainText('Leseprobe');
  await page.evaluate(() => sessionStorage.removeItem('nw_web_readonly'));
});
