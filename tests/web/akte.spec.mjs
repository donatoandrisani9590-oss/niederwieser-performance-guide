// Neue App, Ausbau: Akte je Person. Alles zu einem Mitarbeiter auf einer Seite, Jahr für Jahr. Nur lesen.
import { test, expect, seed, USERS, nav, login, axe, patchDoc, readDoc } from './helpers.mjs';
import { YEAR, PREV_YEAR, NEXT_YEAR, listDocs, setDoc } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
const snapshot = async () => JSON.stringify([await listDocs('teamMembers'), await listDocs('teamAppraisals')]);

test('Akte: Jahre mit Stand, GPS, Zielen und Zwischenstand; jede Zeile führt in den Bogen; nichts wird geschrieben', async ({ page, guard }) => {
  await patchDoc('teamAppraisals/ap-emil-goals', { goalCheckins: [{ goalId: '1', at: `${YEAR}-06-10T08:00:00.000Z`, by: 'x', byUid: 'x', light: 'red', note: '' }] });
  await patchDoc('teamMembers/tm-clara', { managerHistory: [{ at: `${PREV_YEAR}-03-01T08:00:00.000Z`, fromUserId: 'b', fromEmail: 'bernd@x', fromName: 'Bernd Testmann', toUserId: 'a', toEmail: USERS.managerA.email, toName: 'Anna Testleiterin', by: USERS.hr.email, reason: 'Umzug in den Einkauf', keptAccess: false }] });
  const before = await snapshot();
  await login(page, USERS.managerA);
  await nav(page).getByRole('link', { name: 'Mein Team', exact: true }).click();
  await page.locator('tr[data-member="tm-clara"]').getByRole('button', { name: 'Aktionen für Clara Beispiel' }).click();
  await page.getByRole('menuitem', { name: 'Akte', exact: true }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/team\/akte\?m=tm-clara$/);
  await expect(page).toHaveTitle('Akte · Performance Manager · Niederwieser');
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toHaveText('Clara Beispiel');
  await expect(page.getByTestId('file-line')).toContainText(USERS.managerA.email);
  await expect(page.getByTestId('file-line')).toContainText('von Bernd Testmann zu Anna Testleiterin');
  await expect(page.getByTestId('file-line')).toContainText('Umzug in den Einkauf');

  const cur = page.getByTestId('file-year-' + YEAR), prev = page.getByTestId('file-year-' + PREV_YEAR);
  await expect(cur.getByTestId('file-gps')).toHaveText('3,90');
  await expect(cur.getByTestId('file-review')).toContainText('Abgeschlossen');
  await expect(cur.getByTestId('file-review')).toContainText('Gespräch geführt am 20.11.' + YEAR);
  await expect(cur.getByTestId('file-self')).toContainText('Eingereicht');
  await expect(cur.getByTestId('file-goals-next')).toContainText('Offen');
  await expect(cur.getByTestId('file-goals-next').getByRole('link', { name: 'Beginnen' })).toHaveAttribute('href', `/team/ziele?m=tm-clara&jahr=${NEXT_YEAR}`);
  await expect(prev.getByTestId('file-gps')).toHaveText('3,20');
  expect(await axe(page)).toEqual([]);
  await cur.getByTestId('file-review').getByRole('link', { name: 'Öffnen' }).click();
  await expect(page).toHaveURL(new RegExp(`/team/beurteilung\\?m=tm-clara&jahr=${YEAR}&id=ap-clara-review$`));

  // Emil: Ziele des laufenden Jahres mit Zwischenstand, Ziele des Folgejahres vereinbart, Beurteilung noch offen
  await page.goto('/team/akte?m=tm-emil');
  const emil = page.getByTestId('file-year-' + YEAR);
  await expect(emil.getByTestId('file-goals')).toContainText('Wartungsquote 95 %', { timeout: 15000 });
  await expect(emil.getByTestId('file-goals')).toContainText('Kritisch');
  await expect(emil.getByTestId('file-goals-next')).toContainText('Vereinbart');
  await expect(emil.getByTestId('file-review').getByRole('link', { name: 'Beginnen' })).toBeVisible();
  await expect(emil.getByTestId('file-gps')).toHaveCount(0);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('Akte: fremdes Team gesperrt; HR sieht jede Person; am Handy ohne Querlauf', async ({ page }) => {
  await login(page, USERS.managerB);
  await page.goto('/team/akte?m=tm-clara');
  await expect(page.getByTestId('file-blocked')).toContainText('Dieser Mitarbeiter gehört nicht zu deinem Team.', { timeout: 15000 });
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, USERS.hr);
  await page.goto('/team/akte?m=tm-clara');
  await expect(page.getByTestId('file-year-' + YEAR)).toBeVisible({ timeout: 15000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(await axe(page)).toEqual([]);
});

// U06: Der Kopf der Akte nennt den Stand des laufenden Jahres mit dem nächsten Schritt (dieselbe Regel und dieselben
// Ziele wie in der Team-Liste). Den Knopf gibt es nur für die Person, die den Mitarbeiter selbst führt; HR sieht in
// fremden Teams nur den Stand. Initialen stehen außerhalb des h1 und sind nur Schmuck. Nur lesend.
test('Akte-Kopf: Initialen, Stand des laufenden Jahres und nächster Schritt; Knopf nur für die führende Person; nichts wird geschrieben', async ({ page, guard }) => {
  const before = await snapshot();
  await login(page, USERS.managerA);
  await page.goto('/team/akte?m=tm-clara');
  const head = page.locator('header', { has: page.getByRole('heading', { level: 1 }) }).filter({ visible: true });
  await expect(page.getByTestId('file-next')).toHaveText(`Stand ${YEAR}: Ziele für ${NEXT_YEAR} vereinbaren`, { timeout: 15000 });
  await expect(head.getByRole('heading', { level: 1 })).toHaveText('Clara Beispiel');
  await expect(head.locator('span[aria-hidden="true"]', { hasText: /^CB$/ })).toBeVisible();
  const step = page.getByTestId('file-next-step');
  await expect(step).toHaveText(`Ziele für ${NEXT_YEAR} vereinbaren`);
  // Zielvereinbarung immer für das Folgejahr (jahr wird bei einem neuen Bogen zur period)
  await expect(step).toHaveAttribute('href', `/team/ziele?m=tm-clara&jahr=${NEXT_YEAR}`);
  await expect(page.getByTestId('file-next-early')).toHaveCount(0);
  // Frist wie in der Team-Liste; die Zielvereinbarung hat im laufenden Jahr immer ein Datum
  await expect(head.getByTestId('due-note')).toContainText(/Frist \d{2}\.\d{2}\.\d{4}/);
  // Das Pane des laufenden Jahres bleibt, wie es war
  await expect(page.getByTestId('file-year-' + YEAR).getByTestId('file-goals-next').getByRole('link', { name: 'Beginnen' })).toHaveAttribute('href', `/team/ziele?m=tm-clara&jahr=${NEXT_YEAR}`);
  expect(await axe(page)).toEqual([]);
  await step.click();
  await expect(page).toHaveURL(new RegExp(`/team/ziele\\?m=tm-clara&jahr=${NEXT_YEAR}$`));

  // Emil: Selbstreflexion fehlt. Kein Hauptknopf, aber die Beurteilung lässt sich schon beginnen (wie in der Team-Liste)
  await page.goto('/team/akte?m=tm-emil');
  await expect(page.getByTestId('file-next')).toHaveText(`Stand ${YEAR}: Selbstreflexion anfordern`, { timeout: 15000 });
  await expect(page.getByTestId('file-next-step')).toHaveCount(0);
  const early = page.getByTestId('file-next-early');
  await expect(early).toHaveText('Beurteilung schon beginnen');
  await expect(early).toHaveAttribute('href', `/team/beurteilung?m=tm-emil&jahr=${YEAR}`);
  await expect(early).toHaveAttribute('title', 'Du musst nicht auf die Selbstreflexion warten.');
  expect(await axe(page)).toEqual([]);

  // Handy: Knopf über die volle Breite, kein Querlauf
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/team/akte?m=tm-clara');
  await expect(page.getByTestId('file-next-step')).toBeVisible({ timeout: 15000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(await axe(page)).toEqual([]);
  await page.setViewportSize({ width: 1440, height: 900 });

  // HR in einem fremden Team: derselbe Stand, aber kein Knopf
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);
  await login(page, USERS.hr);
  await page.goto('/team/akte?m=tm-clara');
  await expect(page.getByTestId('file-next')).toHaveText(`Stand ${YEAR}: Ziele für ${NEXT_YEAR} vereinbaren`, { timeout: 15000 });
  await expect(page.getByTestId('file-next-step')).toHaveCount(0);
  await expect(page.getByTestId('file-next-early')).toHaveCount(0);
  await page.goto('/team/akte?m=tm-emil');
  await expect(page.getByTestId('file-next')).toHaveText(`Stand ${YEAR}: Selbstreflexion anfordern`, { timeout: 15000 });
  await expect(page.getByTestId('file-next-early')).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

// U01: Der Name in den Personenlisten ist ein echter Link in die Akte (auch Strg-Klick, neuer Tab). Der Menü-Weg bleibt.
test('Name öffnet die Akte: Team-Tabelle und am Handy die Karten; Kennzeichen bleiben außerhalb des Links; nichts wird geschrieben', async ({ page, guard }) => {
  const before = await snapshot();
  await login(page, USERS.managerA);
  await nav(page).getByRole('link', { name: 'Mein Team', exact: true }).click();
  await expect(page.getByTestId('team-hint')).toContainText('Ein Klick auf den Namen öffnet die Akte.', { timeout: 15000 });
  const table = page.getByTestId('team-table');
  const clara = table.locator('tr[data-member="tm-clara"] th').getByRole('link', { name: 'Clara Beispiel', exact: true });
  await expect(clara).toHaveAttribute('href', '/team/akte?m=tm-clara');
  // „Geteilt“ steht neben dem Namen, nicht im Link
  await expect(table.locator('tr[data-member="tm-frieda"] th').getByRole('link')).toHaveText('Frieda Geteilt');
  await expect(table.locator('tr[data-member="tm-frieda"] th')).toContainText('Geteilt');
  expect(await axe(page)).toEqual([]);
  await clara.click();
  await expect(page).toHaveURL(/\/team\/akte\?m=tm-clara$/);
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toHaveText('Clara Beispiel');

  // Handy: derselbe Weg über die Karten, Zielgröße mindestens 24 px
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/team');
  const david = page.getByTestId('team-cards').locator('li[data-member="tm-david"]').getByRole('link', { name: 'David Muster', exact: true });
  await expect(david).toBeVisible({ timeout: 15000 });
  expect((await david.boundingBox()).height).toBeGreaterThanOrEqual(24);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(await axe(page)).toEqual([]);
  await david.click();
  await expect(page).toHaveURL(/\/team\/akte\?m=tm-david$/);
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toHaveText('David Muster');
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('Name öffnet die Akte: HR-Unterlagen und Berichtslinien; zu einer Person, die es nicht mehr gibt, kein Link', async ({ page, guard }) => {
  // Unterlage, deren Mitarbeiter-Eintrag fehlt (synthetisch): Der Name bleibt Text, damit kein Link ins „nicht gefunden“ führt
  const anna = (await readDoc('teamMembers/tm-clara')).userId;
  await setDoc('teamAppraisals/ap-weg-review', { id: 'ap-weg-review', type: 'review', status: 'draft', period: YEAR, employeeId: 'tm-weg', employeeName: 'Gustav Weg',
    userId: anna, managerId: anna, managerName: 'Testleitung', createdAt: `${YEAR}-11-01T08:00:00.000Z`, updatedAt: `${YEAR}-11-15T08:00:00.000Z` });
  await login(page, USERS.hr);
  await page.goto('/hr');
  const docs = page.getByTestId('hr-docs');
  await expect(docs.locator('tr[data-doc="ap-clara-review"] th').getByRole('link', { name: 'Clara Beispiel' })).toHaveAttribute('href', '/team/akte?m=tm-clara', { timeout: 15000 });
  await expect(docs.locator('tr[data-doc="ap-weg-review"] th')).toHaveText('Gustav Weg');
  await expect(docs.locator('tr[data-doc="ap-weg-review"] th').getByRole('link')).toHaveCount(0);
  // der Link zur Unterlage bleibt daneben
  await expect(docs.locator('tr[data-doc="ap-clara-review"]').getByRole('link', { name: /^Beurteilung \d{4} von Clara Beispiel öffnen$/ })).toBeVisible();

  await page.goto('/hr/zuordnung');
  const lines = page.getByTestId('lines-table');
  const frieda = lines.locator('tr[data-member="tm-frieda"] th').getByRole('link', { name: 'Frieda Geteilt' });
  await expect(frieda).toHaveAttribute('href', '/team/akte?m=tm-frieda', { timeout: 15000 });
  await expect(lines.locator('tr[data-member="tm-frieda"] th')).toContainText('Controllerin');
  await expect(lines.locator('tr[data-member="tm-frieda"] th').getByRole('link')).toHaveText('Frieda Geteilt');
  expect(await axe(page)).toEqual([]);
  await frieda.click();
  await expect(page).toHaveURL(/\/team\/akte\?m=tm-frieda$/);
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toHaveText('Frieda Geteilt');
  expect(guard.errors).toEqual([]);
});

// U23 (Entscheidung des Auftraggebers vom 04.12.2026): GPS auf dem Bildschirm überall mit zwei Nachkommastellen.
// Dieselbe Unterlage zeigt in Team-Liste, Akte, Kalibrierung und HR-Unterlagen dieselbe Zahl (vorher „3,8“ neben „3,75“).
test('GPS überall mit zwei Nachkommastellen: Team-Liste, Akte, Kalibrierung und HR zeigen für dieselbe Unterlage dieselbe Zahl; nichts wird geschrieben', async ({ page, guard }) => {
  // synthetischer Wert mit zwei Stellen: Mit einer Stelle zeigten Team-Liste und HR „3,8“, die Akte „3,75“.
  // Stufe 1 bei Kommunikation, damit die Kalibrierung den GPS auch in ihrem Hinweis nennt (wie in kalibrierung.spec)
  await patchDoc('teamAppraisals/ap-clara-review', { gpsScore: 3.75, coreScores: { fach: 4, komm: 1, prob: 4, adapt: 3, orga: 5 } });
  const before = await snapshot();
  await login(page, USERS.managerA);
  await nav(page).getByRole('link', { name: 'Mein Team', exact: true }).click();
  const clara = page.getByTestId('team-table').locator('tr[data-member="tm-clara"]');
  await expect(clara.locator('[data-col="review"]')).toContainText('GPS 3,75', { timeout: 15000 });
  await expect(page.getByTestId('team-table').locator('tr[data-member="tm-frieda"] [data-col="review"]')).toContainText('GPS 3,80');
  await clara.locator('th').getByRole('link', { name: 'Clara Beispiel', exact: true }).click();
  await expect(page).toHaveURL(/\/team\/akte\?m=tm-clara$/);
  await expect(page.getByTestId('file-year-' + YEAR).getByTestId('file-gps')).toHaveText('3,75');
  await expect(page.getByTestId('file-year-' + PREV_YEAR).getByTestId('file-gps')).toHaveText('3,20');
  expect(await axe(page)).toEqual([]);
  await page.goto('/team/kalibrierung');
  await expect(page.getByTestId('cal-heat').locator('tr[data-review="ap-clara-review"] td').first()).toHaveText('3,75', { timeout: 15000 });
  await expect(page.getByTestId('cal-warnings')).toContainText('Clara Beispiel: GPS 3,75 trotz Stufe 1');

  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);
  await login(page, USERS.hr);
  await page.goto('/hr');
  // Spalten der Unterlagen: Art, Stand, GPS
  await expect(page.getByTestId('hr-docs').locator('tr[data-doc="ap-clara-review"] td').nth(2)).toHaveText('3,75', { timeout: 15000 });
  await expect(page.getByTestId('hr-docs').locator('tr[data-doc="ap-frieda-review"] td').nth(2)).toHaveText('3,80');
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});
