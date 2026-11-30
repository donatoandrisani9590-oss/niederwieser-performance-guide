// Neue App, Ausbau: Zwischenstand je Ziel, messbare Ziele, Status der Entwicklungsmaßnahmen.
// Geschrieben werden nur die neuen Felder goalMeasures, goalCheckins (Zielvereinbarung) und measureStatus
// (Beurteilung). Alle vorhandenen Felder der Unterlagen bleiben Feld für Feld gleich.
import { test, expect, seed, USERS, nav, login, axe, readDoc } from './helpers.mjs';
import { YEAR, NEXT_YEAR, listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
const NEW = ['goalMeasures', 'goalCheckins', 'measureStatus'];
const without = (doc) => Object.fromEntries(Object.entries(doc).filter(([k]) => !NEW.includes(k)));
const others = async (skip) => JSON.stringify((await listDocs('teamAppraisals')).filter((d) => !skip.includes(d.name.split('/').pop())).map((d) => [d.name, d.fields]));
const goal = (page, id) => page.getByTestId('progress-goals').locator(`li[data-goal="${id}"]`);

test('Führungskraft: Ziel messbar machen, Zwischenstände eintragen, Verlauf; nur die neuen Felder entstehen', async ({ page, guard }) => {
  const before = await readDoc('teamAppraisals/ap-david-goals');
  const rest = await others(['ap-david-goals']);
  await login(page, USERS.managerA);
  await nav(page).getByRole('link', { name: 'Mein Team', exact: true }).click();
  await page.locator('tr[data-member="tm-david"]').getByRole('button', { name: 'Aktionen für David Muster' }).click();
  await page.getByRole('menuitem', { name: 'Zwischenstand', exact: true }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/team\/zwischenstand\?m=tm-david$/);
  await expect(page).toHaveTitle('Zwischenstand · Performance Manager · Niederwieser');
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toHaveText('Zwischenstand');
  await expect(goal(page, 1)).toContainText('OEE auf 85 %');
  await expect(goal(page, 1)).toContainText('Gewichtung 50 %');
  await expect(goal(page, 1).getByTestId('goal-last')).toHaveText('Noch kein Zwischenstand eingetragen.');
  expect(await axe(page)).toEqual([]);

  // Messgröße: falsche Eingaben sperren das Speichern
  await goal(page, 1).getByRole('button', { name: 'Messgröße für OEE auf 85 %' }).click();
  let dialog = page.getByRole('dialog', { name: 'Messgröße' });
  await dialog.getByLabel('Startwert').fill('70');
  await dialog.getByLabel('Zielwert').fill('70');
  await expect(dialog.getByRole('button', { name: 'Speichern' })).toBeDisabled();
  await dialog.getByLabel('Zielwert').fill('85');
  await dialog.getByLabel(/^Einheit/).fill('%');
  expect(await axe(page)).toEqual([]);
  await dialog.getByRole('button', { name: 'Speichern' }).click();
  await expect(goal(page, 1).getByTestId('goal-measure')).toContainText('Von 70 auf 85 %');

  // Erster Stand mit Wert
  await goal(page, 1).getByRole('button', { name: 'Stand eintragen für OEE auf 85 %' }).click();
  dialog = page.getByRole('dialog', { name: 'Zwischenstand eintragen' });
  await dialog.getByRole('group', { name: 'Einschätzung' }).getByRole('button', { name: 'Gefährdet' }).click();
  await dialog.getByLabel('Aktueller Wert (%)').fill('abc');
  await expect(dialog.getByRole('button', { name: 'Eintragen' })).toBeDisabled();
  await dialog.getByLabel('Aktueller Wert (%)').fill('79,5');
  await expect(dialog.getByText('63 % erreicht')).toBeVisible();
  await dialog.getByLabel('Notiz').fill('Linie 2 stand zwei Wochen');
  expect(await axe(page)).toEqual([]);
  await dialog.getByRole('button', { name: 'Eintragen' }).click();
  await expect(goal(page, 1).getByTestId('goal-last')).toContainText('Gefährdet');
  await expect(goal(page, 1).getByTestId('goal-last')).toContainText('Linie 2 stand zwei Wochen');
  await expect(goal(page, 1).getByTestId('goal-measure')).toContainText('63 % erreicht');

  // Zweiter Stand: der erste bleibt im Verlauf
  await goal(page, 1).getByRole('button', { name: 'Stand eintragen für OEE auf 85 %' }).click();
  dialog = page.getByRole('dialog', { name: 'Zwischenstand eintragen' });
  await dialog.getByRole('group', { name: 'Einschätzung' }).getByRole('button', { name: 'Im Plan' }).click();
  await dialog.getByLabel('Aktueller Wert (%)').fill('85');
  await dialog.getByRole('button', { name: 'Eintragen' }).click();
  await expect(goal(page, 1).getByTestId('goal-measure')).toContainText('100 % erreicht');
  await goal(page, 1).getByText('Verlauf (2 Einträge)').click();
  await expect(goal(page, 1).locator('ol li')).toHaveCount(2);

  // Ziel ohne Messgröße: nur Ampel und Notiz
  await goal(page, 2).getByRole('button', { name: 'Stand eintragen für Team-Schulungen' }).click();
  dialog = page.getByRole('dialog', { name: 'Zwischenstand eintragen' });
  await expect(dialog.getByLabel(/Aktueller Wert/)).toHaveCount(0);
  await dialog.getByRole('group', { name: 'Einschätzung' }).getByRole('button', { name: 'Kritisch' }).click();
  await dialog.getByRole('button', { name: 'Eintragen' }).click();
  await expect(goal(page, 2).getByTestId('goal-last')).toContainText('Kritisch');

  // In der Datenbank: nur die neuen Felder sind dazugekommen
  const after = await readDoc('teamAppraisals/ap-david-goals');
  expect(without(after)).toEqual(before);
  expect(after.goalMeasures).toEqual({ 1: { unit: '%', start: 70, target: 85 } });
  expect(after.goalCheckins.map((c) => [c.goalId, c.light, c.value, c.note, c.by])).toEqual([
    ['1', 'amber', 79.5, 'Linie 2 stand zwei Wochen', USERS.managerA.email], ['1', 'green', 85, '', USERS.managerA.email], ['2', 'red', undefined, '', USERS.managerA.email],
  ]);
  expect(await others(['ap-david-goals'])).toBe(rest);

  // Nach dem Neuladen steht alles wieder da
  await page.reload();
  await expect(goal(page, 1).getByTestId('goal-measure')).toContainText('100 % erreicht', { timeout: 15000 });
  await expect(goal(page, 2).getByTestId('goal-last')).toContainText('Kritisch');
  expect(guard.errors).toEqual([]);
});

test('Mehrere Jahre wählbar; Entwicklungsmaßnahmen: Status und Wiedervorlage, nur measureStatus entsteht', async ({ page }) => {
  await login(page, USERS.managerA);
  await page.goto('/team/zwischenstand?m=tm-emil');
  await expect(goal(page, 1)).toContainText('Neue Anlage einfahren', { timeout: 15000 });
  await page.getByRole('group', { name: 'Jahr' }).getByRole('button', { name: YEAR }).click();
  await expect(goal(page, 1)).toContainText('Wartungsquote 95 %');
  await expect(goal(page, 1)).toContainText('Messgröße laut Vereinbarung: 95 %');
  void NEXT_YEAR;

  const before = await readDoc('teamAppraisals/ap-clara-review');
  const rest = await others(['ap-clara-review']);
  await page.goto('/team/zwischenstand?m=tm-clara');
  const row = page.getByTestId('progress-measures').locator('tr[data-measure="1"]');
  await expect(row).toContainText('Schulung SAP MM', { timeout: 15000 });
  await expect(row.locator('[data-col="state"]')).toHaveText('Offen');
  await expect(page.getByText('Noch keine abgeschlossene Zielvereinbarung')).toBeVisible();
  await row.getByRole('button', { name: 'Status ändern für Schulung SAP MM' }).click();
  const dialog = page.getByRole('dialog', { name: 'Status der Maßnahme' });
  await dialog.getByLabel('Status').selectOption('in_progress');
  await dialog.getByLabel('Wiedervorlage am').fill('2026-01-15');
  await dialog.getByLabel('Notiz').fill('Termin angefragt');
  expect(await axe(page)).toEqual([]);
  await dialog.getByRole('button', { name: 'Speichern' }).click();
  await expect(row.locator('[data-col="state"]')).toHaveText('Läuft');
  await expect(row.locator('[data-col="followup"]')).toHaveText('Fällig seit 15.01.2026');
  await expect(row).toContainText('Termin angefragt');
  expect(await axe(page)).toEqual([]);
  const after = await readDoc('teamAppraisals/ap-clara-review');
  expect(without(after)).toEqual(before);
  expect(after.measureStatus['1']).toMatchObject({ state: 'in_progress', followUp: '2026-01-15', note: 'Termin angefragt', by: USERS.managerA.email });
  expect(await others(['ap-clara-review'])).toBe(rest);

  // Die fällige Wiedervorlage steht auf der Startseite unter „Jetzt dran“ und führt zurück zum Zwischenstand
  await nav(page).getByRole('link', { name: 'Start', exact: true }).click();
  const task = page.getByTestId('followup-task');
  await expect(task).toHaveCount(1, { timeout: 15000 });
  await expect(task).toContainText('1 Wiedervorlage fällig: Clara Beispiel');
  await expect(task).toContainText('Schulung SAP MM');
  await task.getByRole('link').click();
  await expect(page).toHaveURL(/\/team\/zwischenstand\?m=tm-clara$/);
});

test('Fremdes Team: kein Zugriff; Leseprobe: Eintragen ist gesperrt', async ({ page }) => {
  await login(page, USERS.managerB);
  await page.goto('/team/zwischenstand?m=tm-clara');
  await expect(page.getByTestId('progress-blocked')).toContainText('Dieser Mitarbeiter gehört nicht zu deinem Team.', { timeout: 15000 });
  await page.goto('/team/zwischenstand?m=gibt-es-nicht');
  await expect(page.getByTestId('progress-blocked')).toContainText('Der Mitarbeiter wurde nicht gefunden.', { timeout: 15000 });
  // Frieda ist mit Anna geteilt, gehört aber Bernd: Bernd sieht sie
  await page.goto('/team/zwischenstand?m=tm-frieda');
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toHaveText('Zwischenstand', { timeout: 15000 });
  await page.evaluate(() => window.sessionStorage.setItem('nw_web_readonly', '1'));
  await page.goto('/team/zwischenstand?m=tm-frieda');
  await expect(page.getByTestId('readonly-banner')).toBeVisible({ timeout: 15000 });
});

test('Beurteilung schlägt die Zielerreichung aus dem Zwischenstand vor; Mein Bereich zeigt die Ampel ohne Notiz', async ({ page, browser }) => {
  const { patchDoc } = await import('./helpers.mjs');
  const { createUser } = await import('../e2e/seed.mjs');
  await patchDoc('teamAppraisals/ap-emil-goals', {
    goalMeasures: { 1: { unit: '%', start: 80, target: 95 } },
    goalCheckins: [{ goalId: '1', at: `${YEAR}-06-10T08:00:00.000Z`, by: USERS.managerA.email, byUid: 'x', light: 'amber', value: 92, note: 'Vertrauliche Einschätzung' }],
  });
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-emil&jahr=${YEAR}`);
  const hint = page.getByTestId('goal-suggestions').locator('li');
  await expect(hint).toHaveCount(1, { timeout: 15000 });
  await expect(hint).toContainText(`Wartungsquote 95 %: Vorschlag aus dem Zwischenstand vom 10.06.${YEAR}: 80 %`);
  expect(await axe(page)).toEqual([]);
  await hint.getByRole('button', { name: 'Übernehmen: Wartungsquote 95 %' }).click();
  await expect(page.getByTestId('goal-suggestions')).toHaveCount(0); // übernommen: kein Vorschlag mehr
  await expect(page.getByTestId('sec-goals').locator('input[inputmode="decimal"], input[type="number"]').filter({ visible: true }).nth(1)).toHaveValue('80');

  // Emil selbst sieht in „Mein Bereich“ Ampel, Datum und Fortschritt, aber nicht die Notiz
  const EMIL = { email: 'test.e.probe@niederwiesergroup.com', password: 'Test-1234', name: 'Emil Probe' };
  await createUser(EMIL);
  await patchDoc('teamMembers/tm-emil', { email: EMIL.email });
  const context = await browser.newContext({ baseURL: 'http://127.0.0.1:5174', viewport: { width: 1440, height: 900 }, locale: 'de-DE' });
  const mine = await context.newPage();
  await login(mine, EMIL);
  await nav(mine).getByRole('link', { name: 'Mein Bereich' }).click();
  const pane = mine.getByTestId('my-year-' + YEAR);
  await pane.getByText('Ziele ansehen').click();
  await expect(pane.getByTestId('my-goal-progress')).toHaveCount(1, { timeout: 15000 });
  await expect(pane.getByTestId('my-goal-progress')).toHaveText(`Gefährdet10.06.${YEAR} · 80 % erreicht`);
  await expect(mine.getByText('Vertrauliche Einschätzung')).toHaveCount(0);
  expect(await axe(mine)).toEqual([]);
  await context.close();
});
