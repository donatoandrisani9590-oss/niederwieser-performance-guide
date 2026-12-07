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

// U26: Die Akte nennt eine angefangene, nicht abgeschickte Selbstreflexion „Begonnen“ wie die Team-Liste; Beurteilung und
// Ziele im Entwurf heißen weiter „Entwurf“. Ist sonst alles erledigt, sagen Kopf der Akte und Team-Liste das dazu.
test('Akte: angefangene Selbstreflexion heißt „Begonnen“, die Beurteilung bleibt „Entwurf“; Zusatz bei „Alles erledigt“', async ({ page, guard }) => {
  const before = await snapshot();
  await login(page, USERS.managerA);
  await page.goto('/team/akte?m=tm-david');
  const cur = page.getByTestId('file-year-' + YEAR);
  const self = cur.getByTestId('file-self');
  await expect(self).toContainText('Begonnen', { timeout: 15000 });
  await expect(self).not.toContainText('Entwurf');
  // Vorleser hören „noch nicht abgeschickt“ dazu; zu sehen ist es nicht
  expect(await self.ariaSnapshot()).toMatch(/Begonnen\s*, noch nicht abgeschickt/); // Leerzeichen vor dem Komma: Chromium trennt den absolut positionierten sr-only-Text ab, Vorleser sprechen es gleich
  expect((await self.locator('.sr-only').boundingBox()).width).toBeLessThanOrEqual(1);
  await expect(cur.getByTestId('file-review')).toContainText('Entwurf');
  await expect(cur.getByTestId('file-review')).not.toContainText('Begonnen');
  // Beurteilung noch offen: kein Zusatz im Kopf
  await expect(page.getByTestId('file-next')).toHaveText(`Stand ${YEAR}: Beurteilung abschließen`);
  await expect(page.getByTestId('file-next-self-draft')).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
  expect(await snapshot()).toBe(before);

  // Alles erledigt (Beurteilung abgeschlossen, Gespräch geführt, Ziele für das Folgejahr vereinbart), die Selbstreflexion
  // aber nur begonnen (synthetische Testdaten): Kopf der Akte und Team-Liste sagen das dazu
  await patchDoc('teamAppraisals/ap-david-draft', { status: 'completed' });
  await patchDoc('teamMembers/tm-david', { meetingsByYear: { [YEAR]: { reviewDone: true, reviewDoneAt: `${YEAR}-11-26T08:00:00.000Z` } } });
  const goals = await readDoc('teamAppraisals/ap-emil-goals-next');
  await setDoc('teamAppraisals/ap-david-goals-next', { ...goals, id: 'ap-david-goals-next', employeeId: 'tm-david', employeeName: 'David Muster', employeePosition: 'Teamleiter Produktion', position: 'Teamleiter Produktion' });
  await page.reload();
  await expect(page.getByTestId('file-next')).toHaveText(`Stand ${YEAR}: Alles erledigt`, { timeout: 15000 });
  await expect(page.getByTestId('file-next-self-draft')).toHaveText('Selbstreflexion begonnen, aber nicht abgeschickt');
  await expect(cur.getByTestId('file-self')).toContainText('Begonnen');
  await page.goto('/team');
  await expect(page.getByTestId('team-table').locator('tr[data-member="tm-david"]').getByTestId('next-self-draft')).toHaveText('Selbstreflexion begonnen, aber nicht abgeschickt', { timeout: 15000 });
  expect(guard.errors).toEqual([]);
});

// U30: Den Inhalt einer begonnenen Selbstreflexion zeigt der Leser nur HR. Die Führungskraft sieht in der Akte den Stand
// „Begonnen“ und das Datum, aber keinen Link „Öffnen“, der in der Sperre enden würde. Abgeschickt öffnet sie wie bisher;
// HR behält den Link und liest den Zwischenstand. Nur lesend.
test('Akte: begonnene Selbstreflexion ohne „Öffnen“ für die Führungskraft; HR öffnet den Zwischenstand; abgeschickte für alle (U30)', async ({ page, guard }) => {
  const before = await snapshot();
  await login(page, USERS.managerA);
  await page.goto('/team/akte?m=tm-david');
  const cur = page.getByTestId('file-year-' + YEAR);
  const self = cur.getByTestId('file-self');
  await expect(self).toContainText('Begonnen', { timeout: 15000 });
  // Plakette und Datum bleiben, nur der Link entfällt
  await expect(self).toContainText(/\d{2}\.\d{2}\.\d{4}/);
  await expect(self.getByRole('link')).toHaveCount(0);
  // die anderen Zeilen führen wie bisher in ihren Bogen
  await expect(cur.getByTestId('file-review').getByRole('link', { name: 'Öffnen' })).toHaveAttribute('href', `/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  // Claras Selbstreflexion ist abgeschickt: „Öffnen“ führt in den Leser
  await page.goto('/team/akte?m=tm-clara');
  const claraSelf = page.getByTestId('file-year-' + YEAR).getByTestId('file-self');
  await expect(claraSelf).toContainText('Eingereicht', { timeout: 15000 });
  await expect(claraSelf.getByRole('link', { name: 'Öffnen' })).toHaveAttribute('href', `/team/selbst?m=tm-clara&jahr=${YEAR}`);
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);

  // HR sieht den Zwischenstand: Der Link bleibt und der Leser zeigt den Inhalt, keine Sperre
  await login(page, USERS.hr);
  await page.goto('/team/akte?m=tm-david');
  const hrSelf = page.getByTestId('file-year-' + YEAR).getByTestId('file-self');
  await expect(hrSelf).toContainText('Begonnen', { timeout: 15000 });
  const open = hrSelf.getByRole('link', { name: 'Öffnen' });
  await expect(open).toHaveAttribute('href', `/team/selbst?m=tm-david&jahr=${YEAR}`);
  expect(await axe(page)).toEqual([]);
  await open.click();
  await expect(page).toHaveURL(new RegExp(`/team/selbst\\?m=tm-david&jahr=${YEAR}$`));
  await expect(page.getByTestId('doc-reader')).toContainText('Entwurf-Kommentar', { timeout: 15000 });
  await expect(page.getByTestId('form-notice')).toHaveCount(0);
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
  // U29: Links in den Jahreszeilen sind am Handy 44 px hohe Tippflächen, am Rechner bleiben sie einfache Textlinks
  const open = page.getByTestId('file-year-' + YEAR).getByTestId('file-review').getByRole('link', { name: 'Öffnen', exact: true });
  expect(Math.round((await open.boundingBox()).height)).toBeGreaterThanOrEqual(44);
  await page.setViewportSize({ width: 1440, height: 900 });
  expect(Math.round((await open.boundingBox()).height)).toBeLessThan(44);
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

// U21 (Entscheidung des Auftraggebers vom 04.12.2026): Die Akte hat im Kopf dieselben „Aktionen“ wie die Team-Liste, mit
// denselben Rechten und Schreibwegen. Vermerkt wird immer für das laufende Jahr (die Gruppe „Gespräch“ nennt es), danach
// zeigt die Akte den neuen Stand ohne Neuladen. In der Akte selbst gibt es keinen Eintrag „Akte“.
test('Akte-Aktionen: Termin und „Gespräch geführt“ aus dem Kopf, sofort sichtbar und nur im laufenden Jahr vermerkt; kein Eintrag „Akte“', async ({ page, guard }) => {
  // synthetischer Vermerk im Vorjahr: Er muss unverändert stehen bleiben
  const prevMeeting = { reviewDone: true, reviewDoneAt: `${PREV_YEAR}-11-15T09:00:00.000Z` };
  await patchDoc('teamMembers/tm-david', { meetingsByYear: { [PREV_YEAR]: prevMeeting } });
  const others = async () => JSON.stringify([(await listDocs('teamMembers')).filter((d) => !d.name.endsWith('/tm-david')), await listDocs('teamAppraisals')]);
  const before = await others();
  await login(page, USERS.managerA);
  await page.goto('/team/akte?m=tm-david');
  const head = page.locator('header', { has: page.getByRole('heading', { level: 1 }) }).filter({ visible: true });
  const review = page.getByTestId('file-year-' + YEAR).getByTestId('file-review');
  await expect(review).toBeVisible({ timeout: 15000 });
  await page.evaluate(() => { window.__u21 = 'ohne Neuladen'; });
  const trigger = head.getByRole('button', { name: 'Aktionen für David Muster' });
  // sekundärer Knopf neben dem Hauptschritt; das Menü geht auch per Tastatur auf
  await expect(head.getByTestId('file-next-step')).toBeVisible();
  // N2b: beide in einer Reihe und gleich hoch (32 px wie der Hauptknopf); die Team-Liste behält das kleine Zeilenmenü
  const stepBox = await head.getByTestId('file-next-step').boundingBox(), menuBox = await trigger.boundingBox();
  expect([Math.round(stepBox.height), Math.round(menuBox.height)]).toEqual([32, 32]);
  expect(Math.round(menuBox.y)).toBe(Math.round(stepBox.y));
  await trigger.focus();
  await page.keyboard.press('Enter');
  const menu = page.getByRole('menu');
  await expect(page.getByRole('menuitem', { name: 'Termin planen', exact: true })).toBeFocused();
  await expect(menu.getByText(`Gespräch ${YEAR}`, { exact: true })).toBeVisible();
  await expect(menu.getByRole('menuitem', { name: 'Akte', exact: true })).toHaveCount(0);
  await expect(menu.getByRole('menuitem', { name: 'Zwischenstand', exact: true })).toBeVisible();
  await expect(menu.getByRole('menuitem', { name: 'Mitarbeiter entfernen', exact: true })).toBeVisible();
  expect(await axe(page)).toEqual([]);

  // Termin planen: steht danach in der Beurteilungs-Zeile des laufenden Jahres, das Menü sagt „Termin ändern“
  await page.getByRole('menuitem', { name: 'Termin planen', exact: true }).click();
  await page.getByRole('dialog').getByLabel('Datum und Uhrzeit').fill(`${YEAR}-12-05T14:30`);
  await page.getByRole('dialog').getByRole('button', { name: 'Termin speichern' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Termin für David Muster gespeichert' })).toBeVisible();
  await expect(review).toContainText(`Termin 05.12.${YEAR}`);
  await trigger.click();
  await expect(page.getByRole('menuitem', { name: 'Termin ändern', exact: true })).toBeVisible();

  // „Gespräch geführt“: der Vermerk steht sofort in der Akte, der geplante Termin tritt dahinter zurück
  await page.getByRole('menuitem', { name: 'Gespräch geführt', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: `Gespräch ${YEAR} mit David Muster als geführt vermerkt` })).toBeVisible();
  await expect(review).toContainText(/Gespräch geführt am \d{2}\.\d{2}\.\d{4}/);
  await expect(review).not.toContainText(`Termin 05.12.${YEAR}`);
  expect(await page.evaluate(() => window.__u21)).toBe('ohne Neuladen');
  await expect.poll(async () => (await readDoc('teamMembers/tm-david')).meetingsByYear?.[YEAR]?.reviewDone).toBe(true);
  const david = await readDoc('teamMembers/tm-david');
  expect([david.meetingDone, david.meetingDoneByName, typeof david.meetingsByYear[YEAR].reviewDoneAt, david.scheduledSource]).toEqual([true, 'Anna Testleiterin', 'string', 'manual']);
  // nur das laufende Jahr: der Vorjahres-Vermerk bleibt, wie er war, kein weiteres Jahr kommt hinzu
  expect(david.meetingsByYear[PREV_YEAR]).toEqual(prevMeeting);
  expect(Object.keys(david.meetingsByYear).sort()).toEqual([PREV_YEAR, YEAR].sort());
  expect(await others()).toBe(before);
  expect(guard.errors).toEqual([]);
});

// N2a: Die Akte bleibt beim Wechsel in einen Bogen als verstecktes Activity stehen (cacheComponents). Wer dort abschließt
// und zur Akte derselben Person zurückkehrt, sieht nie den überholten Schritt: erst „lädt“, dann den neuen Stand.
test('Akte: nach dem Abschließen eines Bogens zeigt die Rückkehr nie den überholten Schritt, sondern gleich den neuen', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await page.goto('/team/akte?m=tm-emil');
  await expect(page.getByTestId('file-next').filter({ visible: true })).toHaveText(`Stand ${YEAR}: Selbstreflexion anfordern`, { timeout: 15000 });
  await page.getByTestId('file-next-early').filter({ visible: true }).click();
  await expect(page).toHaveURL(new RegExp(`/team/beurteilung\\?m=tm-emil&jahr=${YEAR}$`));
  await page.getByRole('button', { name: 'Abschließen' }).first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Trotzdem abschließen' }).click();
  await expect(page).toHaveURL(/\/team$/);
  // Ab jetzt jede sichtbare Fassung des Kopfs mitschreiben (vor jedem Bild und bei jeder Änderung im Baum)
  await page.evaluate(() => {
    window.__stale = [];
    const look = () => {
      for (const el of document.querySelectorAll('[data-testid="file-next"], [data-testid="file-next-early"]')) {
        if (el.checkVisibility() && (el.dataset.testid === 'file-next-early' || el.textContent.includes('Selbstreflexion anfordern'))) window.__stale.push(el.textContent);
      }
    };
    new MutationObserver(look).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true });
    const tick = () => { look(); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  await page.getByTestId('team-table').filter({ visible: true }).locator('tr[data-member="tm-emil"]').getByTestId('person-link').click();
  await expect(page).toHaveURL(/\/team\/akte\?m=tm-emil$/);
  await expect(page.getByTestId('file-next').filter({ visible: true })).toHaveText(`Stand ${YEAR}: Gespräch führen`, { timeout: 15000 });
  await expect(page.getByTestId('file-year-' + YEAR).filter({ visible: true }).getByTestId('file-review')).toContainText('Abgeschlossen');
  expect(await page.evaluate(() => window.__stale)).toEqual([]);
  await expect(page.getByTestId('file-next-early').filter({ visible: true })).toHaveCount(0);
  expect(guard.errors).toEqual([]);
});

test('Akte-Aktionen: HR in fremder Akte ohne Menü; geteilte Person ohne Freigabe, Teilen und Entfernen, austragen führt zur Team-Liste', async ({ page, guard }) => {
  await login(page, USERS.hr);
  for (const id of ['tm-clara', 'tm-frieda']) {
    await page.goto('/team/akte?m=' + id);
    await expect(page.getByTestId('file-year-' + YEAR)).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('button', { name: /^Aktionen für/ })).toHaveCount(0);
  }
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);

  // Frieda ist mit Anna geteilt: dieselben Einträge wie in der Team-Liste für eine geteilte Person
  await login(page, USERS.managerA);
  await page.goto('/team/akte?m=tm-frieda');
  const head = page.locator('header', { has: page.getByRole('heading', { level: 1 }) }).filter({ visible: true });
  await head.getByRole('button', { name: 'Aktionen für Frieda Geteilt' }).click({ timeout: 15000 });
  const menu = page.getByRole('menu');
  await expect(menu.getByText(`Gespräch ${YEAR}`, { exact: true })).toBeVisible();
  await expect(menu.getByRole('menuitem', { name: /Beurteilung freigeben|Freigabe zurücknehmen/ })).toHaveCount(0);
  // Text angepasst am 07.12.2026 (Auftrag des Auftraggebers): „Teilen mit mir beenden“ statt „Aus meiner Ansicht entfernen“
  await expect(menu.getByRole('menuitem', { name: /^(?!Teilen mit mir beenden$).*(teilen|Mitarbeiter entfernen)/i })).toHaveCount(0);
  await expect(menu.getByRole('menuitem', { name: 'Akte', exact: true })).toHaveCount(0);
  await menu.getByRole('menuitem', { name: 'Teilen mit mir beenden', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Teilen beenden', exact: true }).click();
  // statt „gehört nicht zu deinem Team“ geht es zurück in die Team-Liste
  await expect(page).toHaveURL(/\/team$/);
  await expect(page.getByTestId('team-table').filter({ visible: true }).locator('tr[data-member="tm-clara"]')).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId('team-table').filter({ visible: true }).locator('tr[data-member="tm-frieda"]')).toHaveCount(0);
  await expect(page.getByTestId('file-blocked').filter({ visible: true })).toHaveCount(0);
  const frieda = await readDoc('teamMembers/tm-frieda');
  expect([frieda.userId === (await readDoc('teamMembers/tm-clara')).userId, (frieda.sharedWith || []).includes(USERS.managerA.email)]).toEqual([false, false]);
  expect(guard.errors).toEqual([]);
});

test('Akte-Aktionen: Entfernen führt zur Team-Liste; am Handy ohne Querlauf und mit dem Menü im Bild', async ({ page, guard }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, USERS.managerA);
  await page.goto('/team/akte?m=tm-david');
  const head = page.locator('header', { has: page.getByRole('heading', { level: 1 }) }).filter({ visible: true });
  const trigger = head.getByRole('button', { name: 'Aktionen für David Muster' });
  await expect(trigger).toBeVisible({ timeout: 15000 });
  await expect(head.getByTestId('file-next-step')).toBeVisible();
  // N2b: am Handy beide 44 px hoch
  expect(Math.round((await trigger.boundingBox()).height)).toBe(Math.round((await head.getByTestId('file-next-step').boundingBox()).height));
  expect(Math.round((await trigger.boundingBox()).height)).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(await axe(page)).toEqual([]);
  await trigger.click();
  const box = await page.getByRole('menu').boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(await axe(page)).toEqual([]);

  await page.getByRole('menuitem', { name: 'Mitarbeiter entfernen', exact: true }).click();
  await page.getByRole('dialog').getByLabel(/Zum Bestätigen den Namen eintippen/).fill('David Muster');
  await page.getByRole('dialog').getByRole('button', { name: 'In den Papierkorb' }).click();
  await expect(page).toHaveURL(/\/team$/);
  await expect(page.getByTestId('file-blocked').filter({ visible: true })).toHaveCount(0);
  await expect.poll(async () => await readDoc('teamMembers/tm-david')).toBeNull();
  // Das Entfernen läuft in mehreren Schritten: erst weiter, wenn auch alle Unterlagen im Papierkorb sind
  await expect.poll(async () => (await listDocs('teamAppraisals')).some((d) => d.name.includes('david'))).toBe(false);
  await expect(page.getByTestId('team-cards').filter({ visible: true }).locator('li[data-member="tm-clara"]')).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId('team-cards').filter({ visible: true }).locator('li[data-member="tm-david"]')).toHaveCount(0);
  expect(guard.errors).toEqual([]);
});
