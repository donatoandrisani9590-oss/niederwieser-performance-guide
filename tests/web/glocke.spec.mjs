// Neue App: Glocke „Neu seit deinem letzten Besuch“ und Mitteilungen beim Teilen (Auftrag des Auftraggebers vom 07.12.2026).
// Hinter dem Schalter NEXT_PUBLIC_NW_GLOCKE; im Test der Browser-Schlüssel nw_web_glocke. Geschrieben wird nur in die
// neuen Sammlungen notifications und notificationState (durch den Server). Unterlagen ändern sich dabei nie.
import { test, expect, seed, USERS, nav, login, axe, readDoc, patchDoc } from './helpers.mjs';
import { YEAR, listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });

const bellOn = (page) => page.addInitScript(() => { try { window.sessionStorage.setItem('nw_web_glocke', '1'); } catch { /* ohne Speicher bleibt die Glocke aus */ } });
const bell = (page) => page.getByTestId('bell').filter({ visible: true });
const panel = (page) => page.getByTestId('bell-panel');
// nur die neuen Einträge: unter „Früher“ stehen auch abgegebene Selbstreflexionen aus den Testdaten
const newItems = (page) => panel(page).getByRole('region', { name: 'Neu seit deinem letzten Besuch' }).locator('li[data-notice]');
const row = (page, id) => page.getByTestId('team-table').locator(`tr[data-member="${id}"]`);
const menu = async (page, id, name, item) => {
  await row(page, id).getByRole('button', { name: `Aktionen für ${name}` }).click();
  await page.getByRole('menuitem', { name: item, exact: true }).click();
};
async function openTeam(page, user) {
  await login(page, user);
  await nav(page).getByRole('link', { name: 'Mein Team' }).click();
  await expect(page.getByTestId('team-table')).toBeVisible({ timeout: 15000 });
}
async function logout(page) {
  await page.getByRole('button', { name: 'Abmelden' }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/anmelden$/);
}
const id = (d) => d.name.split('/').pop();
const notices = async () => Promise.all((await listDocs('notifications')).map((d) => readDoc('notifications/' + id(d))));
const brief = (list) => list.map((n) => [n.to, n.kind, n.role, n.memberId, n.byName, n.othersNames].join(' | ')).sort();
const appraisals = async () => JSON.stringify(await listDocs('teamAppraisals'));
async function shareWith(page, memberId, name, email) {
  await menu(page, memberId, name, 'Mit Führungskraft teilen');
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('E-Mail-Adresse der Führungskraft').fill(email);
  await dialog.getByRole('button', { name: 'Teilen', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: `ist jetzt mit ${email} geteilt` })).toBeVisible();
}

test('Glocke: ohne Schalter nicht da, es wird nichts gespeichert', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await expect(page.getByTestId('bell')).toHaveCount(0);
  expect(await listDocs('notificationState')).toEqual([]);
  expect(guard.errors).toEqual([]);
});

test('Glocke: neue Selbstreflexion im Team steht unter „Neu seit deinem letzten Besuch“, nach dem Öffnen unter „Früher“', async ({ page, guard }) => {
  await bellOn(page);
  await patchDoc('teamAppraisals/ap-clara-self', { submittedAt: new Date().toISOString() });
  const before = await appraisals();
  const uidA = (await readDoc('teamMembers/tm-clara')).userId;
  await login(page, USERS.managerA);
  const trigger = bell(page);
  await expect(trigger).toHaveAccessibleName('Mitteilungen, 1 neu', { timeout: 15000 });
  await expect(trigger.getByTestId('bell-count')).toHaveText('1');

  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  const fresh = panel(page).getByRole('region', { name: 'Neu seit deinem letzten Besuch' });
  await expect(fresh.locator('li[data-notice]')).toHaveCount(1);
  await expect(fresh.locator('li[data-notice]')).toContainText(`Clara Beispiel hat die Selbstreflexion ${YEAR} abgegeben.`);
  expect(await axe(page)).toEqual([]);
  // Öffnen merkt den Besuch: der Zähler geht weg, der Eintrag bleibt bis zum Schließen markiert
  await expect(trigger.getByTestId('bell-count')).toHaveCount(0);
  await expect(trigger).toHaveAccessibleName('Mitteilungen');
  await expect.poll(async () => typeof (await readDoc('notificationState/' + uidA))?.seenAt).toBe('string');
  await page.keyboard.press('Escape');
  await expect(panel(page)).toHaveCount(0);

  await trigger.click();
  await expect(panel(page).getByRole('region', { name: 'Neu seit deinem letzten Besuch' })).toHaveCount(0);
  const earlier = panel(page).getByRole('region', { name: 'Früher' });
  await expect(earlier.locator('li[data-notice]')).toContainText(`Clara Beispiel hat die Selbstreflexion ${YEAR} abgegeben.`);
  await earlier.getByRole('link', { name: /Clara Beispiel hat die Selbstreflexion/ }).click();
  await expect(page).toHaveURL(new RegExp(`/team/selbst\\?m=tm-clara&jahr=${YEAR}$`));
  await expect(panel(page)).toHaveCount(0);
  expect(await appraisals()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('Teilen beenden in allen Richtungen: Besitzerin beendet, die geteilte Führungskraft beendet für sich, jede Seite liest es mit Namen', async ({ page, guard }) => {
  await bellOn(page);
  const before = await appraisals();
  const friedaBefore = await readDoc('teamMembers/tm-frieda');
  await openTeam(page, USERS.managerA);

  // Anna teilt Emil (ihr Mitarbeiter) mit Bernd und beendet das Teilen wieder
  await shareWith(page, 'tm-emil', 'Emil Probe', USERS.managerB.email);
  await expect.poll(async () => (await notices()).length, { timeout: 15000 }).toBe(1);
  await menu(page, 'tm-emil', 'Emil Probe', 'Mit Führungskraft teilen');
  await page.getByRole('dialog').getByRole('button', { name: `Teilen mit ${USERS.managerB.email} beenden` }).click();
  await expect.poll(async () => (await readDoc('teamMembers/tm-emil')).sharedWith).toEqual([]);
  await expect.poll(async () => (await notices()).length, { timeout: 15000 }).toBe(2);
  // Klick-Prüfung 19.12.2026: das × lässt das Fenster offen, deshalb hier schließen
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // Bernd hat Frieda mit Anna geteilt: Anna beendet das Teilen für sich, Frieda verschwindet bei ihr
  await menu(page, 'tm-frieda', 'Frieda Geteilt', 'Teilen mit mir beenden');
  const leave = page.getByRole('dialog', { name: 'Teilen von Frieda Geteilt mit dir beenden?' });
  await leave.getByRole('button', { name: 'Teilen beenden', exact: true }).click();
  await expect(row(page, 'tm-frieda')).toHaveCount(0);
  await expect(page.getByRole('status').filter({ hasText: 'Teilen von Frieda Geteilt mit dir beendet' })).toBeVisible();
  await expect.poll(async () => (await notices()).length, { timeout: 15000 }).toBe(3);
  expect(await readDoc('teamMembers/tm-frieda')).toEqual({ ...friedaBefore, sharedWith: [] });

  // Wer selbst gehandelt hat, bekommt keine Mitteilung; Bernd bekommt alle drei
  const A = USERS.managerA.name, B = USERS.managerB.email;
  expect(brief(await notices())).toEqual([
    [B, 'share_started', 'added', 'tm-emil', A, USERS.managerB.name].join(' | '),
    [B, 'share_ended', 'removed', 'tm-emil', A, USERS.managerB.name].join(' | '),
    [B, 'share_ended', 'owner', 'tm-frieda', A, A].join(' | '),
  ].sort());
  // Protokoll: Teilen und Beenden durch Führungskräfte steht im zentralen Protokoll
  const log = await Promise.all((await listDocs('auditLog')).map((d) => readDoc('auditLog/' + id(d))));
  expect(log.filter((e) => e.action === 'member_shared' || e.action === 'member_unshared').map((e) => [e.action, e.employeeId, e.by, e.emails]).sort()).toEqual([
    ['member_shared', 'tm-emil', USERS.managerA.email, B],
    ['member_unshared', 'tm-emil', USERS.managerA.email, B],
    ['member_unshared', 'tm-frieda', USERS.managerA.email, USERS.managerA.email],
  ].sort());
  await expect(bell(page)).toHaveAccessibleName('Mitteilungen');

  await logout(page);
  await openTeam(page, USERS.managerB);
  await expect(row(page, 'tm-emil')).toHaveCount(0);
  await expect(bell(page)).toHaveAccessibleName('Mitteilungen, 3 neu', { timeout: 15000 });
  await bell(page).click();
  // neueste zuerst
  await expect(newItems(page)).toContainText([
    'Das Teilen von Frieda Geteilt wurde beendet von Anna Testleiterin.',
    'Das Teilen von Emil Probe mit dir wurde beendet von Anna Testleiterin.',
    'Anna Testleiterin hat Emil Probe mit dir geteilt.',
  ]);
  // Emil ist nicht mehr in Bernds Team: beide Einträge ohne Link; Frieda führt in ihre Akte
  await expect(newItems(page).nth(1).getByRole('link')).toHaveCount(0);
  await expect(newItems(page).nth(2).getByRole('link')).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
  await newItems(page).nth(0).getByRole('link').click();
  await expect(page).toHaveURL(/\/team\/akte\?m=tm-frieda$/);
  expect(await appraisals()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('HR beendet das Teilen, die Besitzerin beendet mit allen auf einmal: Mitteilungen an alle Betroffenen', async ({ page, guard }) => {
  await bellOn(page);
  const before = await appraisals();
  // HR beendet das Teilen von Frieda (Bernd) mit Anna
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await page.getByTestId('hr-tools').getByRole('link', { name: 'Teams der Führungskräfte' }).click();
  await expect(page.getByTestId('teams-screen')).toBeVisible({ timeout: 15000 });
  const pick = page.getByLabel('Führungskraft', { exact: true });
  await pick.selectOption({ label: await pick.locator('option', { hasText: 'Anna Testleiterin' }).innerText() });
  await page.getByRole('button', { name: 'Teilen von Frieda Geteilt beenden' }).click();
  await expect.poll(async () => (await readDoc('teamMembers/tm-frieda')).sharedWith, { timeout: 15000 }).toEqual([]);
  await expect.poll(async () => (await notices()).length, { timeout: 15000 }).toBe(2);
  expect(brief(await notices())).toEqual([
    [USERS.managerA.email, 'share_ended', 'removed', 'tm-frieda', USERS.hr.name, USERS.managerA.name].join(' | '),
    [USERS.managerB.email, 'share_ended', 'owner', 'tm-frieda', USERS.hr.name, USERS.managerA.name].join(' | '),
  ].sort());
  await logout(page);

  // Anna teilt Emil mit Bernd und HR und beendet dann mit allen auf einmal
  await openTeam(page, USERS.managerA);
  await shareWith(page, 'tm-emil', 'Emil Probe', USERS.managerB.email);
  await shareWith(page, 'tm-emil', 'Emil Probe', USERS.hr.email);
  await row(page, 'tm-emil').getByTestId('shared-with').click();
  const list = page.getByRole('dialog', { name: 'Emil Probe ist geteilt mit' });
  await list.getByTestId('shared-stop-all').click();
  await expect(page.getByRole('status').filter({ hasText: 'Teilen von Emil Probe mit allen beendet' })).toBeVisible();
  await expect.poll(async () => (await readDoc('teamMembers/tm-emil')).sharedWith).toEqual([]);
  await expect(row(page, 'tm-emil').getByTestId('shared-with')).toHaveCount(0);
  await expect.poll(async () => (await notices()).length, { timeout: 15000 }).toBe(6);
  const ended = (await notices()).filter((n) => n.memberId === 'tm-emil' && n.kind === 'share_ended');
  expect(ended.map((n) => [n.to, n.role, n.byName, n.others]).sort()).toEqual([
    [USERS.hr.email, 'removed', USERS.managerA.name, `${USERS.managerB.email}, ${USERS.hr.email}`],
    [USERS.managerB.email, 'removed', USERS.managerA.name, `${USERS.managerB.email}, ${USERS.hr.email}`],
  ].sort());

  // Anna liest, dass HR das Teilen von Frieda mit ihr beendet hat (ohne Link: Frieda ist nicht mehr bei ihr)
  await expect(bell(page)).toHaveAccessibleName('Mitteilungen, 1 neu', { timeout: 15000 });
  await bell(page).click();
  await expect(newItems(page)).toHaveCount(1);
  await expect(newItems(page)).toContainText('Das Teilen von Frieda Geteilt mit dir wurde beendet von HR Test.');
  await expect(newItems(page).getByRole('link')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await logout(page);

  // Bernd liest beides: HR hat Frieda nicht mehr mit Anna geteilt, Anna hat das Teilen von Emil mit ihm beendet
  await login(page, USERS.managerB);
  await expect(bell(page)).toHaveAccessibleName('Mitteilungen, 3 neu', { timeout: 15000 });
  await bell(page).click();
  await expect(newItems(page)).toContainText([
    'Das Teilen von Emil Probe mit dir wurde beendet von Anna Testleiterin.',
    'Anna Testleiterin hat Emil Probe mit dir geteilt.',
    'Das Teilen von Frieda Geteilt mit Anna Testleiterin wurde beendet von HR Test.',
  ]);
  expect(await appraisals()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('Server: Mitteilungen nur über Teilen, das wirklich so in der Datenbank steht, und nur durch Berechtigte', async () => {
  const token = async (u) => (await (await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake-api-key', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: u.email, password: u.password, returnSecureToken: true }) })).json()).idToken;
  const post = async (u, body) => (await fetch('http://127.0.0.1:5174/api/mitteilungen', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + await token(u) }, body: JSON.stringify(body) })).status;
  // Frieda ist noch mit Anna geteilt: „beendet“ wäre gelogen
  expect(await post(USERS.managerB, { action: 'share_ended', memberId: 'tm-frieda', emails: [USERS.managerA.email] })).toBe(409);
  // Anna ist weder Besitzerin von Frieda noch HR: sie darf kein Teilen mit anderen melden
  expect(await post(USERS.managerA, { action: 'share_started', memberId: 'tm-frieda', emails: [USERS.managerA.email] })).toBe(403);
  // ohne Anmeldung nichts
  expect((await fetch('http://127.0.0.1:5174/api/mitteilungen', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'seen' }) })).status).toBe(401);
  expect(await notices()).toEqual([]);
});

test('Glocke im Layout: Seitenleiste mit ungekürztem „Suchen“, am Handy (320 px) ohne Querscrollen und Liste im Bild', async ({ page, guard }) => {
  await bellOn(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  // nur eine Glocke zur Zeit: eine Anfrage beim Laden, nicht eine je Glocke
  const gets = [];
  page.on('request', (r) => { if (r.method() === 'GET' && r.url().includes('/api/mitteilungen')) gets.push(r.url()); });
  await login(page, USERS.managerA);
  await expect(bell(page)).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(1000);
  expect(gets.length).toBe(1);
  await expect(page.getByTestId('bell')).toHaveCount(1);
  const search = page.getByTestId('search-open').filter({ visible: true });
  expect(await search.getByText('Suchen', { exact: true }).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(bell(page)).toBeVisible();
    await expect(page.getByTestId('bell')).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${width} px`).toBe(0);
    await bell(page).click();
    await expect(panel(page)).toBeVisible();
    const box = await panel(page).boundingBox();
    expect(box.x, `${width} px`).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, `${width} px`).toBeLessThanOrEqual(width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${width} px`).toBe(0);
    expect(await axe(page)).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(panel(page)).toHaveCount(0);
  }
  expect(guard.errors).toEqual([]);
});

test('Glocke in der Schublade (Tablet, 800 px): nur in der Kopfzeile, „Suchen“ in der Schublade ungekürzt', async ({ page, guard }) => {
  await bellOn(page);
  await page.setViewportSize({ width: 800, height: 900 });
  await login(page, USERS.managerA);
  await expect(bell(page)).toHaveCount(1, { timeout: 15000 });
  await page.getByRole('button', { name: 'Menü öffnen' }).click();
  const drawer = page.getByRole('dialog', { name: 'Hauptnavigation' });
  await expect(drawer).toBeVisible();
  // in der Schublade keine zweite Glocke: ihr Fenster ginge dort nicht auf
  await expect(drawer.getByTestId('bell')).toHaveCount(0);
  const search = drawer.getByTestId('search-open');
  await expect(search).toBeVisible();
  expect(await search.getByText('Suchen', { exact: true }).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(drawer).toHaveCount(0);
  // die Glocke in der Kopfzeile öffnet ihr Fenster wie bisher
  await bell(page).click();
  await expect(panel(page)).toBeVisible();
  expect(guard.errors).toEqual([]);
});
