// Neue App: Registrieren mit Firmen-Adresse und Bestätigung der E-Mail-Adresse (wie in der bisherigen App).
import { test, expect, seed, login, readDoc } from './helpers.mjs';
import { createUser, confirmEmail, listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });

test('Registrieren: klare Meldungen, eigener Konto-Eintrag, Sperrseite bis zur Bestätigung, danach Start', async ({ page }) => {
  const mail = 'test.nora@niederwiesergroup.com';
  await page.goto('/anmelden');
  await page.getByTestId('login-mode').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Konto erstellen');
  const fill = async (name, email, pw, pw2) => {
    await page.getByLabel('Vollständiger Name').fill(name);
    await page.getByLabel('E-Mail-Adresse').fill(email);
    await page.getByLabel('Passwort', { exact: true }).fill(pw);
    await page.getByLabel('Passwort wiederholen').fill(pw2);
    await page.getByRole('button', { name: 'Konto erstellen', exact: true }).click();
  };
  await fill('Nora', mail, 'Test-1234', 'Test-1234');
  await expect(page.locator('#login-error')).toHaveText('Bitte gib Vor- und Nachname ein.');
  await fill('Nora Neu', 'nora@example.com', 'Test-1234', 'Test-1234');
  await expect(page.locator('#login-error')).toContainText('nur mit deiner Firmen-Adresse');
  await fill('Nora Neu', mail, 'Test-1234', 'Test-12345');
  await expect(page.locator('#login-error')).toHaveText('Die beiden Passwörter stimmen nicht überein.');
  const before = (await listDocs('registeredUsers')).length;
  await fill('Nora Neu', mail, 'Test-1234', 'Test-1234');

  // Sperrseite, bis die Adresse bestätigt ist
  await expect(page.getByTestId('verify-gate')).toContainText('Bestätige deine E-Mail-Adresse', { timeout: 15000 });
  await expect(page.getByTestId('verify-gate')).toContainText(mail);
  await expect.poll(async () => (await listDocs('registeredUsers')).length).toBe(before + 1);
  const ids = (await listDocs('registeredUsers')).map((d) => d.name.split('/').pop());
  let entry = null;
  for (const id of ids) { const d = await readDoc('registeredUsers/' + id); if (d.email === mail) entry = { ...d, id }; }
  expect([entry.fullName, entry.uid, entry.verifyRequired, Object.keys(entry).sort()]).toEqual(['Nora Neu', entry.id, true, ['createdAt', 'email', 'fullName', 'id', 'uid', 'verifyRequired']]);
  await page.getByRole('button', { name: 'Ich habe bestätigt' }).click();
  await expect(page.getByTestId('verify-gate').getByRole('alert')).toHaveText('Die Adresse ist noch nicht bestätigt. Öffne zuerst den Link in der E-Mail.');
  await page.getByRole('button', { name: 'E-Mail erneut senden' }).click();
  await expect(page.getByTestId('verify-gate').getByRole('status')).toContainText(`Bestätigungs-Mail an ${mail} gesendet.`);

  await confirmEmail(mail);
  await page.getByRole('button', { name: 'Ich habe bestätigt' }).click();
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toHaveText('Hallo Nora', { timeout: 15000 });

  // dieselbe Adresse noch einmal: klare Meldung
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await page.getByTestId('login-mode').click();
  await fill('Nora Neu', mail, 'Test-1234', 'Test-1234');
  await expect(page.locator('#login-error')).toContainText('gibt es schon ein Konto');
});

test('Bestehendes Konto mit unbestätigter Adresse arbeitet weiter (keine Sperrseite)', async ({ page }) => {
  const alt = { email: 'test.alt@niederwiesergroup.com', password: 'Test-1234', name: 'Alma Alt' };
  await createUser({ ...alt, verified: false });
  await login(page, alt);
  await expect(page.getByTestId('verify-gate')).toHaveCount(0);
});

test('Anmeldeseite: offizielles Logo oben links, Fläche in Niederwieser-Blau ohne Verlauf', async ({ page }) => {
  await page.goto('/anmelden');
  const logo = page.getByTestId('login-logo');
  await expect(logo).toBeVisible();
  await expect(logo).toHaveAttribute('src', '/nw-logo-weiss.svg');
  expect(await logo.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
  const box = await logo.boundingBox();
  expect(box.x).toBeLessThan(120);
  expect(box.y).toBeLessThan(120);
  const panel = await logo.evaluate((img) => { const s = getComputedStyle(img.closest('section')); return [s.backgroundColor, s.backgroundImage]; });
  expect(panel).toEqual(['rgb(36, 49, 134)', 'none']);
});
