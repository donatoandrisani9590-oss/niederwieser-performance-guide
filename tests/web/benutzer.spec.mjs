// Neue App, Etappe 3: Benutzer (nur HR). Namen ändern, sperren und entsperren, Passwort-Reset, Export.
// Geschrieben werden nur die Felder, die auch die bisherige App schreibt; ein gesperrtes Konto wird abgemeldet.
import { test, expect, seed, USERS, nav, login, axe, readDoc, patchDoc } from './helpers.mjs';
import { createUser, listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
const row = (page, user) => page.getByTestId('users-table').locator(`tr[data-user="${user.email}"]`);
const menu = async (page, user, name, item) => {
  await expect(page.getByRole('menuitem').filter({ visible: true })).toHaveCount(0); // ein vorheriges Menü ist geschlossen
  await row(page, user).getByRole('button', { name: `Aktionen für ${name}` }).click();
  await page.getByRole('menuitem', { name: item, exact: true }).filter({ visible: true }).click();
};
async function openUsers(page) {
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await page.getByTestId('hr-tools').getByRole('link', { name: 'Benutzer' }).click();
  await expect(page.getByTestId('users-table')).toBeVisible({ timeout: 15000 });
}
const bgOf = (loc) => loc.evaluate((el) => getComputedStyle(el).backgroundColor);
const BLUE_06 = 'rgb(242, 243, 248)'; // --color-nw-blue-06
const CLEAR = 'rgba(0, 0, 0, 0)';
const logout = async (page) => { await page.getByRole('button', { name: 'Abmelden' }).click(); await expect(page).toHaveURL(/\/anmelden$/); };
const signIn = async (page, user) => {
  await page.goto('/anmelden');
  await page.getByLabel('E-Mail-Adresse').fill(user.email);
  await page.getByLabel('Passwort').fill(user.password);
  await page.getByRole('button', { name: 'Anmelden' }).click();
};
const uidOf = async (user) => { for (const d of await listDocs('registeredUsers')) { const id = d.name.split('/').pop(); if ((await readDoc('registeredUsers/' + id)).email === user.email) return id; } return null; };

test('Konten ansehen, Namen ändern, sperren (meldet ab) und entsperren, Reset, Export', async ({ page, guard }) => {
  const bernd = await uidOf(USERS.managerB);
  const before = await readDoc('registeredUsers/' + bernd);
  await openUsers(page);
  await expect(page).toHaveTitle('Benutzer · Performance Manager · Niederwieser');
  await expect(page.getByTestId('users-table').locator('tbody tr')).toHaveCount(3);
  await expect(row(page, USERS.managerA)).toContainText('Führungskraft');
  await expect(row(page, USERS.hr)).toContainText('HR');
  await expect(page.getByRole('group', { name: 'Auswahl' }).getByRole('button')).toHaveText(['Alle (3)', 'Mit Team (2)', 'Ohne Team (1)', 'Gesperrt (0)']);
  expect(await axe(page)).toEqual([]);

  // HR-Konto: kein Sperren im Menü
  await row(page, USERS.hr).getByRole('button', { name: /^Aktionen für/ }).click();
  await expect(page.getByRole('menuitem', { name: 'Name ändern' }).filter({ visible: true })).toHaveCount(1);
  await expect(page.getByRole('menuitem', { name: 'Konto sperren' }).filter({ visible: true })).toHaveCount(0);
  // U18a: Solange das Menü offen ist, bleibt seine Zeile markiert (NW-Blau 6 %); die übrigen Zeilen bleiben neutral
  await expect.poll(() => bgOf(row(page, USERS.hr))).toBe(BLUE_06);
  await expect.poll(() => bgOf(row(page, USERS.managerA))).toBe(CLEAR);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menuitem').filter({ visible: true })).toHaveCount(0);
  await expect.poll(() => bgOf(row(page, USERS.hr))).toBe(CLEAR);

  // Name ändern: nur Vor- und Nachname
  await menu(page, USERS.managerB, 'Bernd Testmann', 'Name ändern');
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Vollständiger Name (Vor- und Nachname)').fill('Bernd');
  await expect(dialog.getByRole('button', { name: 'Speichern' })).toBeDisabled();
  await dialog.getByLabel('Vollständiger Name (Vor- und Nachname)').fill('Bernd  Neumann');
  await dialog.getByRole('button', { name: 'Speichern' }).click();
  await expect.poll(async () => (await readDoc('registeredUsers/' + bernd)).fullName).toBe('Bernd Neumann');
  let now = await readDoc('registeredUsers/' + bernd);
  expect(now).toEqual({ ...before, fullName: 'Bernd Neumann', fullNameChangedBy: USERS.hr.email, fullNameChangedAt: now.fullNameChangedAt });

  // Export (Datei, ändert nichts)
  const download = page.waitForEvent('download');
  await menu(page, USERS.managerA, 'Anna Testleiterin', 'Daten exportieren');
  expect((await download).suggestedFilename()).toMatch(/^Export_Anna_Testleiterin_\d{4}-\d{2}-\d{2}\.json$/);
  await expect(page.getByRole('status').filter({ hasText: 'Export erstellt: 3 Mitarbeiter' })).toBeVisible();

  // Passwort-Reset
  await menu(page, USERS.managerB, 'Bernd Neumann', 'Passwort-Reset senden');
  await page.getByRole('dialog').getByRole('button', { name: 'Reset-Mail senden' }).click();
  await expect(page.getByRole('status').filter({ hasText: `Reset-Mail an ${USERS.managerB.email} gesendet` })).toBeVisible();

  // Sperren
  await menu(page, USERS.managerB, 'Bernd Neumann', 'Konto sperren');
  await expect(page.getByRole('dialog')).toContainText('Alle Daten bleiben unverändert erhalten');
  await page.getByRole('dialog').getByRole('button', { name: 'Konto sperren' }).click();
  await expect(row(page, USERS.managerB).locator('[data-col="status"]')).toContainText('Gesperrt');
  await expect.poll(async () => (await readDoc('registeredUsers/' + bernd)).disabled).toBe(true);
  now = await readDoc('registeredUsers/' + bernd);
  expect([now.disabledBy, now.fullName, now.email]).toEqual([USERS.hr.email, 'Bernd Neumann', USERS.managerB.email]);
  await logout(page);

  // Bernd wird nach der Anmeldung wieder abgemeldet, die Anmeldeseite sagt, warum
  await signIn(page, USERS.managerB);
  await expect(page.getByTestId('login-locked')).toHaveText('Dieses Konto ist gesperrt. Wende dich an HR.', { timeout: 15000 });
  await expect(page).toHaveURL(/\/anmelden$/);

  // Entsperren: Bernd kann wieder arbeiten
  await openUsers(page);
  await page.getByRole('group', { name: 'Auswahl' }).getByRole('button', { name: 'Gesperrt (1)' }).click();
  await expect(page.getByTestId('users-table').locator('tbody tr')).toHaveCount(1);
  await menu(page, USERS.managerB, 'Bernd Neumann', 'Konto entsperren');
  await page.getByRole('dialog').getByRole('button', { name: 'Konto entsperren' }).click();
  await expect.poll(async () => (await readDoc('registeredUsers/' + bernd)).disabled).toBe(false);
  await logout(page);
  await login(page, USERS.managerB);
  expect(guard.errors).toEqual([]);
});

// U05: Suche zeigt „n von gesamt“; eine leere Auswahl lässt sich mit einem Klick zurücksetzen, der Fokus landet im Suchfeld
test('Suche mit Trefferzahl, leere Auswahl mit „Alle anzeigen“', async ({ page, guard }) => {
  await openUsers(page);
  const rows = page.getByTestId('users-table').locator('tbody tr');
  const search = page.getByLabel('Name oder E-Mail');
  await expect(page.getByTestId('list-shown')).toHaveCount(0);
  // U24: Die Live-Region der Trefferzahl steht schon vor der Suche da (leer); beim Suchen kommt nur ihr Inhalt dazu
  const live = search.locator('..').locator('..').getByRole('status');
  await expect(live).toHaveText('');
  await live.evaluate((el) => { el.dataset.probe = 'u24'; });
  await search.fill('anna');
  await expect(rows).toHaveCount(1);
  await expect(page.getByTestId('list-shown')).toHaveText('1 von 3');
  await expect(live).toHaveText('1 von 3');
  await expect(live).toHaveAttribute('data-probe', 'u24');
  await page.getByRole('group', { name: 'Auswahl' }).getByRole('button', { name: 'Gesperrt (0)' }).click();
  await expect(page.getByText('Kein Konto gefunden.')).toBeVisible();
  await expect(page.getByTestId('list-shown')).toHaveText('0 von 3');
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: 'Alle anzeigen' }).click();
  await expect(rows).toHaveCount(3);
  await expect(page.getByRole('group', { name: 'Auswahl' }).getByRole('button', { name: 'Alle (3)' })).toHaveAttribute('aria-pressed', 'true');
  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();
  await expect(page.getByTestId('list-shown')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Alle anzeigen' })).toHaveCount(0);
  expect(guard.errors).toEqual([]);
});

// U15 (04.12.2026): Die Konten lassen sich nach Name, Rolle, Team und Registriert ordnen (nur Anzeige, nur im
// Arbeitsspeicher). Start ist die bisherige Reihenfolge (nach Name), ehrlich als aufsteigend angezeigt.
test('Sortieren: Registriert auf- und absteigend, Team beginnt mit der größten Zahl, Zustand in aria-sort; nichts wird geschrieben', async ({ page, guard }) => {
  // synthetische Registrierungsdaten, damit sich die Reihenfolge nach Datum von der nach Name unterscheidet
  const dates = [[USERS.managerB, '2024-05-01T08:00:00.000Z'], [USERS.hr, '2025-01-10T08:00:00.000Z'], [USERS.managerA, '2025-06-01T08:00:00.000Z']];
  for (const [u, createdAt] of dates) await patchDoc('registeredUsers/' + (await uidOf(u)), { createdAt });
  const snapshot = async () => JSON.stringify(await Promise.all((await listDocs('registeredUsers')).map((d) => readDoc('registeredUsers/' + d.name.split('/').pop()))));
  const before = await snapshot();
  await openUsers(page);
  const table = page.getByTestId('users-table');
  const head = table.locator('thead th');
  const rows = table.locator('tbody tr');
  const order = () => rows.evaluateAll((trs) => trs.map((tr) => tr.getAttribute('data-user')));
  // Angepasst für U24: Der Knopf heißt wie die Spalte; „Nach … sortieren“ steht weiter im title
  const by = (name) => table.getByRole('button', { name, exact: true });
  await expect(rows).toHaveCount(3);
  // Name, Rolle, Team und Registriert lassen sich sortieren; E-Mail und Stand nicht; die Spaltenköpfe behalten ihren Text
  await expect(table.locator('thead button')).toHaveCount(4);
  await expect(head).toHaveText(['Name', 'E-Mail', 'Rolle', 'Team', 'Registriert', 'Stand', 'Aktionen']);
  await expect(head.nth(0)).toHaveAttribute('aria-sort', 'ascending');
  await expect(by('Registriert')).toHaveAttribute('title', 'Nach Registriert sortieren');
  for (const i of [2, 3, 4]) await expect(head.nth(i)).toHaveAttribute('aria-sort', 'none');
  for (const i of [1, 5, 6]) await expect(head.nth(i)).not.toHaveAttribute('aria-sort', /./);
  expect(await order()).toEqual([USERS.managerA.email, USERS.managerB.email, USERS.hr.email]);

  // Registriert: zuerst aufsteigend (ältestes Konto oben), zweiter Klick dreht um
  await by('Registriert').click();
  await expect(head.nth(4)).toHaveAttribute('aria-sort', 'ascending');
  await expect(head.nth(0)).toHaveAttribute('aria-sort', 'none');
  expect(await order()).toEqual([USERS.managerB.email, USERS.hr.email, USERS.managerA.email]);
  await expect(rows).toHaveCount(3);
  expect(await axe(page)).toEqual([]);
  await by('Registriert').click();
  await expect(head.nth(4)).toHaveAttribute('aria-sort', 'descending');
  expect(await order()).toEqual([USERS.managerA.email, USERS.hr.email, USERS.managerB.email]);
  await expect(rows).toHaveCount(3);

  // Team ist eine Zahl: der erste Klick beginnt mit dem größten Team; Rolle in der Reihenfolge HR, Führungskraft, ohne Team
  await by('Team').click();
  await expect(head.nth(3)).toHaveAttribute('aria-sort', 'descending');
  expect(await order()).toEqual([USERS.managerA.email, USERS.managerB.email, USERS.hr.email]);
  await by('Rolle').click();
  await expect(head.nth(2)).toHaveAttribute('aria-sort', 'ascending');
  expect(await order()).toEqual([USERS.hr.email, USERS.managerA.email, USERS.managerB.email]);
  // Zähler und Auswahl bleiben unverändert
  await expect(page.getByRole('group', { name: 'Auswahl' }).getByRole('button')).toHaveText(['Alle (3)', 'Mit Team (2)', 'Ohne Team (1)', 'Gesperrt (0)']);
  expect(await axe(page)).toEqual([]);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('Erste Anmeldung trägt das Konto nach; ohne HR-Rechte ist die Seite gesperrt', async ({ page }) => {
  const neu = { email: 'test.neu@niederwiesergroup.com', password: 'Test-1234', name: 'Nora Neu' };
  const uid = await createUser(neu);
  expect(await readDoc('registeredUsers/' + uid)).toBeNull();
  await login(page, neu);
  await expect.poll(async () => await readDoc('registeredUsers/' + uid)).not.toBeNull();
  const entry = await readDoc('registeredUsers/' + uid);
  expect([entry.email, entry.uid, Object.keys(entry).sort()]).toEqual([neu.email, uid, ['createdAt', 'email', 'uid']]);
  await page.goto('/hr/benutzer');
  await expect(page.getByTestId('hr-denied')).toBeVisible();
});
