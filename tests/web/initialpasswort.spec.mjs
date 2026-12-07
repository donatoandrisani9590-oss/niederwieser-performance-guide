// Neue App: Zugang mit Initialpasswort. HR erzeugt das Passwort (neues Konto und vorhandenes Konto); die Person
// muss bei der ersten Anmeldung ein eigenes festlegen und kommt erst danach in die App.
import { test, expect, seed, USERS, nav, login, readDoc } from './helpers.mjs';
import { listDocs, setDoc } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
const NEW = 'test.neu.zugang@niederwiesergroup.com';
const logout = async (page) => { await page.getByRole('button', { name: 'Abmelden' }).click(); await expect(page).toHaveURL(/\/anmelden$/); };
async function create(page, email, name) {
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await page.getByTestId('hr-tools').getByRole('link', { name: 'Benutzer' }).click();
  const box = page.getByTestId('initial-access');
  await expect(box).toBeVisible({ timeout: 15000 });
  await box.getByLabel('E-Mail-Adresse').fill(email);
  if (name) await box.getByLabel('Name').fill(name);
  await box.getByRole('button', { name: 'Initialpasswort erzeugen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Initialpasswort erzeugen' }).click();
  const pw = await page.getByTestId('initial-password').innerText();
  expect(pw).toMatch(/^[A-Za-z2-9]{4}-[A-Za-z2-9]{4}-[A-Za-z2-9]{4}$/);
  return pw;
}
async function signIn(page, email, password) {
  await page.goto('/anmelden');
  await page.getByLabel('E-Mail-Adresse').fill(email);
  await page.getByLabel('Passwort').fill(password);
  await page.getByRole('button', { name: 'Anmelden' }).click();
}

test('Neues Konto: HR erzeugt das Initialpasswort, die Person legt beim ersten Anmelden ein eigenes fest', async ({ page }) => {
  // eine fremde Adresse und die eigene nimmt das Formular nicht an
  await login(page, USERS.hr);
  await page.goto('/hr/benutzer');
  const box = page.getByTestId('initial-access');
  await expect(box).toBeVisible({ timeout: 15000 });
  await box.getByLabel('E-Mail-Adresse').fill('jemand@example.com');
  await expect(box.getByRole('button', { name: 'Initialpasswort erzeugen' })).toBeDisabled();
  await box.getByLabel('E-Mail-Adresse').fill(USERS.hr.email);
  await expect(box.getByRole('button', { name: 'Initialpasswort erzeugen' })).toBeDisabled();
  await logout(page);

  const pw = await create(page, NEW, 'Nora Neuzugang');
  await expect(page.getByTestId('initial-result')).toContainText('neu angelegt');
  await page.getByRole('dialog').getByRole('button', { name: 'Schließen' }).last().click();
  await logout(page);

  await signIn(page, NEW, pw);
  const gate = page.getByTestId('password-gate');
  await expect(gate).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('navigation')).toHaveCount(0);
  await gate.getByLabel('Neues Passwort', { exact: true }).fill('kurz');
  await gate.getByLabel('Neues Passwort wiederholen').fill('kurz');
  await gate.getByRole('button', { name: 'Passwort festlegen' }).click();
  await expect(page.locator('#password-gate-error')).toContainText('mindestens 8 Zeichen');
  await gate.getByLabel('Neues Passwort', { exact: true }).fill('Eigenes-Passwort-1');
  await gate.getByLabel('Neues Passwort wiederholen').fill('Eigenes-Passwort-2');
  await gate.getByRole('button', { name: 'Passwort festlegen' }).click();
  await expect(page.locator('#password-gate-error')).toContainText('stimmen nicht überein');
  await gate.getByLabel('Neues Passwort wiederholen').fill('Eigenes-Passwort-1');
  await gate.getByRole('button', { name: 'Passwort festlegen' }).click();
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toContainText('Hallo', { timeout: 15000 });
  await logout(page);

  // das Initialpasswort gilt nicht mehr; mit dem eigenen geht es ohne Sperrseite weiter
  await signIn(page, NEW, pw);
  await expect(page.locator('#login-error')).toBeVisible({ timeout: 15000 });
  await signIn(page, NEW, 'Eigenes-Passwort-1');
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toContainText('Hallo', { timeout: 15000 });
  await expect(page.getByTestId('password-gate')).toHaveCount(0);
});

test('Vorhandenes Konto: Das bisherige Passwort gilt nicht mehr, andere Felder des Konto-Eintrags bleiben', async ({ page }) => {
  await login(page, USERS.managerA);
  const uid = await page.evaluate(() => new Promise((res) => { const r = indexedDB.open('firebaseLocalStorageDb'); r.onsuccess = () => { const q = r.result.transaction('firebaseLocalStorage').objectStore('firebaseLocalStorage').getAll(); q.onsuccess = () => res(q.result.map((x) => x.value?.uid).find(Boolean)) } }));
  const before = await readDoc('registeredUsers/' + uid);
  await logout(page);
  const pw = await create(page, USERS.managerA.email, '');
  await expect(page.getByTestId('initial-result')).toContainText('gab es schon');
  await page.getByRole('dialog').getByRole('button', { name: 'Schließen' }).last().click();
  await logout(page);
  const after = await readDoc('registeredUsers/' + uid);
  expect(after.mustChangePassword).toBe(true);
  if (before) for (const k of Object.keys(before)) expect(after[k]).toEqual(before[k]);
  await signIn(page, USERS.managerA.email, USERS.managerA.password);
  await expect(page.locator('#login-error')).toBeVisible({ timeout: 15000 });
  await signIn(page, USERS.managerA.email, pw);
  await expect(page.getByTestId('password-gate')).toBeVisible({ timeout: 15000 });
});

test('Benutzerliste: HR vergibt einem Konto direkt ein neues Passwort, selbst festgelegt, mit Mail-Text auf Italienisch', async ({ page }) => {
  const row = (u) => page.getByTestId('users-table').locator(`tr[data-user="${u.email}"]`);
  await login(page, USERS.hr);
  await page.goto('/hr/benutzer');
  await expect(row(USERS.managerA).locator('[data-col="status"]')).toContainText('Adresse bestätigt', { timeout: 15000 });
  // das eigene Konto bekommt den Menüpunkt nicht
  await row(USERS.hr).getByRole('button', { name: /^Aktionen für/ }).click();
  await expect(page.getByRole('menuitem', { name: 'Neues Passwort vergeben' }).filter({ visible: true })).toHaveCount(0);
  await page.keyboard.press('Escape');

  await row(USERS.managerA).getByRole('button', { name: /^Aktionen für/ }).click();
  await page.getByRole('menuitem', { name: 'Neues Passwort vergeben' }).filter({ visible: true }).click();
  const box = page.getByRole('dialog', { name: /^Neues Passwort für/ });
  await expect(box).toContainText('gilt danach nicht mehr');
  await box.getByLabel('Selbst festlegen').check();
  const input = box.getByLabel('Neues Passwort', { exact: true });
  await input.fill('kurz1');
  await expect(box.locator('#new-pw-hint')).toHaveText('Mindestens 8 Zeichen.');
  await expect(box.getByRole('button', { name: 'Passwort setzen' })).toBeDisabled();
  await input.fill('nurbuchstaben');
  await expect(box.locator('#new-pw-hint')).toHaveText('Bitte Buchstaben und Ziffern verwenden.');
  await input.fill('Sommer-2026x');
  await expect(input).toHaveAttribute('type', 'password');
  await box.getByLabel('Passwort anzeigen').check();
  await expect(input).toHaveAttribute('type', 'text');
  await box.getByRole('button', { name: 'Passwort setzen' }).click();

  await expect(page.getByTestId('initial-password')).toHaveText('Sommer-2026x', { timeout: 15000 });
  await expect(page.getByTestId('initial-result')).toContainText('gilt ab sofort');
  await expect(page.getByTestId('access-mail')).toHaveValue(/Startpasswort: Sommer-2026x/);
  await page.getByRole('dialog').getByRole('button', { name: 'Italienisch' }).click();
  await expect(page.getByTestId('access-mail')).toHaveValue(/Password iniziale: Sommer-2026x/);
  await page.getByRole('dialog').getByRole('button', { name: 'Schließen' }).last().click();
  await logout(page);

  await signIn(page, USERS.managerA.email, USERS.managerA.password);
  await expect(page.locator('#login-error')).toBeVisible({ timeout: 15000 });
  await signIn(page, USERS.managerA.email, 'Sommer-2026x');
  await expect(page.getByTestId('password-gate')).toBeVisible({ timeout: 15000 });
});

test('Neues Passwort (Prüfung 07.12.): während des Setzens sind „Abbrechen“, Strg K und Neuladen gesperrt, der Fokus bleibt im Dialog und steht danach auf „Kopieren“, ohne Namen grüßt die Mail neutral', async ({ page }) => {
  // Konto-Eintrag wie aus der bisherigen App, ohne Namen: Gruß „Hallo,“ statt des Teils vor dem @
  for (const d of await listDocs('registeredUsers')) {
    const path = 'registeredUsers/' + d.name.split('/').pop();
    const u = await readDoc(path);
    if (u.email === USERS.managerB.email) await setDoc(path, { email: u.email, uid: u.uid, createdAt: u.createdAt });
  }
  const row = page.getByTestId('users-table').locator(`tr[data-user="${USERS.managerB.email}"]`);
  await login(page, USERS.hr);
  await page.goto('/hr/benutzer');
  await expect(row).toBeVisible({ timeout: 15000 });
  await row.getByRole('button', { name: /^Aktionen für/ }).click();
  await page.getByRole('menuitem', { name: 'Neues Passwort vergeben' }).filter({ visible: true }).click();
  const box = page.getByRole('dialog', { name: /^Neues Passwort für/ });
  // die Antwort des Servers wird zurückgehalten: In dieser Zeit sind „Abbrechen“ und die Suche (Strg K) gesperrt
  let release;
  const held = new Promise((r) => { release = r; });
  await page.route('**/api/konten/zugang', async (route) => { await held; await route.continue(); });
  const ok = box.getByRole('button', { name: 'Passwort setzen' });
  await ok.click();
  await expect(box.getByRole('button', { name: 'Abbrechen' })).toBeDisabled();
  // OK zeigt den Ladezustand und behält den Fokus; Tab bleibt im Dialog
  await expect(ok).toHaveAttribute('aria-busy', 'true');
  await expect(ok).toBeFocused();
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]')), `Tab ${i + 1}`).toBe(true);
  }
  // die Seite dahinter ist für die Tastatur gesperrt (inert), solange der Dialog offen ist
  for (const sel of ['#nw-main', 'aside', '[data-testid="skip-link"]']) await expect(page.locator(sel).first()).toHaveAttribute('inert', '');
  await page.keyboard.press('Control+k');
  await page.waitForTimeout(300);
  await expect(page.getByRole('dialog', { name: 'Suchen' })).toHaveCount(0);
  // Neuladen fragt erst nach (beforeunload); abgelehnt bleibt der Dialog
  const unload = [];
  page.on('dialog', (d) => { unload.push(d.type()); d.dismiss().catch(() => {}); });
  await page.evaluate(() => { setTimeout(() => window.location.reload(), 0); });
  await expect.poll(() => unload.join(' ')).toContain('beforeunload');
  await expect(box).toBeVisible();
  release();
  await expect(page.getByTestId('initial-password')).toBeVisible({ timeout: 15000 });
  const copyPw = page.getByRole('dialog').getByRole('button', { name: 'Kopieren', exact: true });
  await expect(copyPw).toBeFocused();
  // der Screenreader hört mit dem Knopf Bestätigung und Passwort
  await expect(copyPw).toHaveAccessibleDescription(new RegExp(`gilt ab sofort.*${await page.getByTestId('initial-password').innerText()}`));
  await expect(page.getByTestId('access-mail')).toHaveValue(/\n\nHallo,\n/);
  await page.unroute('**/api/konten/zugang');
  // das angezeigte Passwort gilt
  const pw = await page.getByTestId('initial-password').innerText();
  await page.getByRole('dialog').getByRole('button', { name: 'Schließen' }).last().click();
  await expect(page.locator('#nw-main')).not.toHaveAttribute('inert', '');
  await logout(page);
  await signIn(page, USERS.managerB.email, pw);
  await expect(page.getByTestId('password-gate')).toBeVisible({ timeout: 15000 });
});
