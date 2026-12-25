// Neue App, Etappe 3: HR-Übersicht (nur lesen). Stand je Führungskraft und alle Unterlagen eines Jahres.
import { test, expect, seed, USERS, nav, crumbs, login, axe, readDoc, patchDoc } from './helpers.mjs';
import { YEAR, PREV_YEAR, NEXT_YEAR, listDocs, setDoc } from '../e2e/seed.mjs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

test.beforeEach(async () => { await seed(); });
const snapshot = async () => JSON.stringify([await listDocs('teamMembers'), await listDocs('teamAppraisals')]);

test('HR: Stand je Führungskraft und Unterlagen des Jahres, Suche und Filter, Öffnen einer Unterlage; nichts wird geschrieben', async ({ page, guard }) => {
  const before = await snapshot();
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await expect(page).toHaveTitle('HR · Performance Manager · Niederwieser');
  const process = page.getByTestId('hr-process').locator('tbody tr');
  await expect(process).toHaveCount(2, { timeout: 15000 });
  await expect(page.getByTestId('hr-summary')).toHaveText('2 von 4 Beurteilungen sind abgeschlossen. Oben steht, wo am meisten offen ist.');
  // Anna: 3 Mitarbeiter, 1 Beurteilung abgeschlossen (Clara), David und Emil offen; Bernd: Frieda abgeschlossen
  await expect(process.nth(0)).toContainText('Anna Testleiterin');
  await expect(process.nth(0)).toContainText('3 Mitarbeiter');
  await expect(process.nth(0).locator('td').nth(1)).toContainText('1 von 3');
  await expect(process.nth(0).locator('td').nth(3)).toHaveText('David Muster, Emil Probe');
  await expect(process.nth(1)).toContainText('Bernd Testmann');
  await expect(process.nth(1).locator('td').nth(3)).toHaveText('Niemand');
  await expect(page.getByTestId('hr-process').locator('thead th').nth(3)).toHaveText(`Ziele für ${NEXT_YEAR} (Folgejahr)`);
  expect(await axe(page)).toEqual([]);

  const docs = page.getByTestId('hr-docs').locator('tbody tr');
  const all = await docs.count();
  expect(all).toBeGreaterThan(4);
  await expect(page.getByTestId('hr-docs').locator('tr[data-doc="ap-clara-review"]')).toContainText('3,90');
  await expect(page.getByTestId('hr-docs').locator('tr[data-doc="ap-david-draft"]')).toContainText('Entwurf');
  // N4: Die Selbstreflexion heißt auch hier „Begonnen“ bzw. „Eingereicht“ wie in Team, Akte und Suche; Beurteilungen bleiben „Entwurf“
  await expect(page.getByTestId('hr-docs').locator('tr[data-doc="ap-david-self-draft"]')).toContainText('Begonnen');
  await expect(page.getByTestId('hr-docs').locator('tr[data-doc="ap-david-self-draft"]')).not.toContainText('Entwurf');
  await expect(page.getByTestId('hr-docs').locator('tr[data-doc="ap-clara-self"]')).toContainText('Eingereicht');
  // Davids im Januar geführte Vorjahres-Beurteilung steht nicht im laufenden Jahr
  await expect(page.getByTestId('hr-docs').locator('tr[data-doc="ap-david-review-legacy"]')).toHaveCount(0);
  await expect(page.getByTestId('list-shown')).toHaveCount(0); // ohne Filter nennt der Kopf nur die Zahl
  // U24: Die Trefferzahl steht in einer Live-Region, die schon vor dem Filtern da ist (eine erst eingehängte sagt der
  // Screenreader nicht zuverlässig an). Ohne Filter ist sie leer, die Zahl der Unterlagen steht sichtbar außerhalb.
  const docsHead = page.getByRole('heading', { level: 2, name: 'Unterlagen', exact: true }).locator('..');
  const live = docsHead.getByRole('status');
  await expect(live).toHaveText('');
  await expect(docsHead).toContainText(`${all} Unterlagen`);
  await live.evaluate((el) => { el.dataset.probe = 'u24'; });
  await page.getByLabel('Nach Name suchen').fill('clara');
  await expect(docs.filter({ hasNotText: 'Clara Beispiel' })).toHaveCount(0);
  await page.locator('#hr-kind').selectOption('review');
  await expect(docs).toHaveCount(1);
  await expect(page.getByTestId('list-shown')).toHaveText(`1 von ${all}`); // U05: bei aktivem Filter „n von gesamt“
  await expect(live).toHaveText(`1 von ${all}`); // U24: dieselbe Region, nur ihr Inhalt kam dazu
  await expect(live).toHaveAttribute('data-probe', 'u24');
  await expect(docsHead).not.toContainText(`${all} Unterlagen`);
  await page.getByLabel('Nach Name suchen').fill('');
  await page.locator('#hr-status').selectOption('draft');
  await expect(docs).toHaveCount(1);
  await expect(docs.first()).toContainText('David Muster');
  await expect(page.getByTestId('list-shown')).toHaveText(`1 von ${all}`);
  // U05: kein Treffer; „Alle anzeigen“ setzt Suche, Art und Stand zurück, das Jahr bleibt, der Fokus landet im Suchfeld
  await page.getByLabel('Nach Name suchen').fill('niemand-xyz');
  await expect(page.getByText('Keine Unterlage passt zu dieser Auswahl.')).toBeVisible();
  await expect(page.getByTestId('list-shown')).toHaveText(`0 von ${all}`);
  await page.getByRole('button', { name: 'Alle anzeigen' }).click();
  await expect(docs).toHaveCount(all);
  await expect(page.locator('#hr-kind')).toHaveValue('all');
  await expect(page.locator('#hr-status')).toHaveValue('all');
  await expect(page.getByLabel('Nach Name suchen')).toHaveValue('');
  await expect(page.getByLabel('Nach Name suchen')).toBeFocused();
  await expect(page.getByTestId('list-shown')).toHaveCount(0);
  // U20: Suche, Art, Stand und die Knöpfe „CSV exportieren“ und „Drucken“ stehen in einer Zeile gleich hoch (32 px wie im Designsystem)
  const filterRow = page.locator('#hr-search').locator('xpath=../..');
  const boxes = await Promise.all([page.locator('#hr-search'), page.locator('#hr-kind'), page.locator('#hr-status'), filterRow.getByRole('button', { name: 'CSV exportieren', exact: true }), filterRow.getByRole('button', { name: 'Drucken', exact: true })].map((l) => l.boundingBox()));
  expect(boxes.map((b) => Math.round(b.height))).toEqual([32, 32, 32, 32, 32]);
  expect(new Set(boxes.map((b) => Math.round(b.y + b.height))).size).toBe(1);

  // Vorjahr
  await page.getByRole('group', { name: 'Jahr' }).getByRole('button', { name: PREV_YEAR }).click();
  await page.locator('#hr-status').selectOption('all');
  await expect(page.getByTestId('hr-docs').locator('tr[data-doc="ap-david-review-legacy"]')).toContainText('3,40');

  // Öffnen führt in den Bogen der Unterlage (die Zeile hat seit U01 zwei Links: Name → Akte, Unterlage → Bogen)
  await page.getByTestId('hr-docs').locator('tr[data-doc="ap-david-review-legacy"]').getByRole('link', { name: /^Beurteilung \d{4} von David Muster öffnen$/ }).click();
  await expect(page).toHaveURL(/\/team\/beurteilung\?m=tm-david&jahr=\d{4}&id=ap-david-review-legacy$/);
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toHaveText(`Beurteilung ${PREV_YEAR}`);
  await page.getByRole('button', { name: 'Schließen', exact: true }).click();
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
  void YEAR;
});

test('Ohne HR-Rolle: die Seite sagt, dass sie HR vorbehalten ist, und lädt keine Unternehmensdaten', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, USERS.managerA);
  await page.goto('/hr');
  await expect(page.getByTestId('hr-denied')).toContainText('Dieser Bereich ist HR vorbehalten.');
  await expect(page.getByTestId('hr-process')).toHaveCount(0);
  await expect(page.getByText('Frieda Geteilt')).toHaveCount(0);
});

test('Sicherung: eine Datei im Format der bisherigen App mit allen Unterlagen; es wird nichts geschrieben', async ({ page }) => {
  const before = await snapshot();
  await login(page, USERS.hr);
  await page.goto('/hr');
  const download = page.waitForEvent('download');
  await page.getByTestId('hr-tools').getByRole('button', { name: 'Sicherung erstellen' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^niederwieser_backup_\d{4}-\d{2}-\d{2}_\d+\.json$/);
  const { readFileSync } = await import('node:fs');
  const backup = JSON.parse(readFileSync(await file.path(), 'utf8'));
  expect([backup.version, backup.formatVersion, backup.exportedBy, backup.incomplete]).toEqual(['v83', 2, USERS.hr.email, []]);
  // cycleLocks und managerNotes: neue Sammlungen der neuen App, gehören mit in die Sicherung
  expect(Object.keys(backup.data).sort()).toEqual(['auditLog', 'cycleLocks', 'managerNotes', 'registeredUsers', 'salaryReviewAccess', 'salaryReviewData', 'salaryReviewHistory', 'teamAppraisals', 'teamMembers', 'trash']);
  expect(backup.data.teamAppraisals).toHaveLength((await listDocs('teamAppraisals')).length);
  expect(backup.data.teamMembers.map((m) => m.id).sort()).toEqual(['tm-clara', 'tm-david', 'tm-emil', 'tm-frieda']);
  const clara = backup.data.teamAppraisals.find((d) => d.id === 'ap-clara-review');
  expect([clara.gpsScore, clara.goals.length, clara.formData.strengths1]).toEqual([3.9, 2, 'Verhandlungsgeschick']);
  expect(backup.data.salaryReviewData[0].budget).toBe(10000);
  expect(backup.notIncluded).toHaveLength(2);
  await expect(page.getByRole('status').filter({ hasText: 'Sicherung mit' })).toBeVisible();
  expect(await snapshot()).toBe(before);
});

test('Sammel-Freigabe: alle abgeschlossenen Beurteilungen des Jahres auf einmal, Entwürfe bleiben unberührt', async ({ page }) => {
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  const bulk = page.getByTestId('hr-bulk');
  await expect(bulk).toContainText('2 bereit zur Freigabe, 0 schon freigegeben.', { timeout: 15000 });
  const draftBefore = await readDoc('teamAppraisals/ap-david-draft');
  await bulk.getByRole('button', { name: `2 Beurteilungen ${YEAR} freigeben` }).click();
  await expect(page.getByRole('dialog')).toContainText('schreibgeschützt in „Mein Bereich“');
  await page.getByRole('dialog').getByRole('button', { name: '2 freigeben' }).click();
  await expect(bulk).toContainText('0 bereit zur Freigabe, 2 schon freigegeben.', { timeout: 15000 });
  for (const id of ['ap-clara-review', 'ap-frieda-review']) {
    const d = await readDoc('teamAppraisals/' + id);
    expect([d.sharedWithEmployee, d.sharedWithEmployeeBy, typeof d.sharedSnapshot]).toEqual([true, USERS.hr.email, 'object']);
  }
  expect(await readDoc('teamAppraisals/ap-david-draft')).toEqual(draftBefore);
  // UX-Auftrag vom 03.12.2026, Punkt 34: statt eines blassen, gesperrten Knopfs steht der Grund da
  await expect(bulk.getByRole('button')).toHaveCount(0);
  await expect(bulk.getByTestId('hr-bulk-none')).toHaveText(`Keine Beurteilungen ${YEAR} zur Freigabe`);
});

test('Kennzahlen, CSV-Export wie bisher, Unterlage löschen geht über den Papierkorb und lässt sich wiederherstellen', async ({ page }) => {
  const before = await readDoc('teamAppraisals/ap-frieda-review');
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await expect(page.getByTestId('hr-kpis')).toContainText('Beurteilungen abgeschlossen2', { timeout: 15000 });
  await expect(page.getByTestId('hr-kpis')).toContainText('3,85');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'CSV exportieren' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^HR_Dashboard_Export_\d{4}-\d{2}-\d{2}\.csv$/);
  const text = require('node:fs').readFileSync(await file.path(), 'utf8');
  const lines = text.replace(/^﻿/, '').split('\n');
  expect(lines[0].split(';').slice(0, 6)).toEqual(['Mitarbeiter', 'Position', 'Führungskraft', 'Typ', 'Status', 'GPS']);
  expect(lines[0].split(';')).toHaveLength(26);
  expect(lines.find((l) => l.startsWith('Frieda Geteilt;'))).toContain(';Bernd Testmann;Review;Fertig;3,8;');
  // U15: Umsortieren der Tabelle ändert den Export nicht (Kopfzeile, Zeilen und ihre Reihenfolge bleiben wie bisher)
  await page.getByTestId('hr-docs').getByRole('button', { name: 'Stand', exact: true }).click(); // U24: der Knopf heißt wie die Spalte
  await expect(page.getByTestId('hr-docs').locator('thead th').nth(2)).toHaveAttribute('aria-sort', 'ascending');
  await expect(page.getByTestId('hr-docs').locator('tbody tr').first()).toHaveAttribute('data-doc', 'ap-david-draft');
  const again = page.waitForEvent('download');
  await page.getByRole('button', { name: 'CSV exportieren' }).click();
  const sorted = require('node:fs').readFileSync(await (await again).path(), 'utf8');
  expect(sorted).toBe(text);
  expect(sorted.replace(/^\uFEFF/, '').split('\n').find((l) => l.startsWith('Frieda Geteilt;'))).toBe(lines.find((l) => l.startsWith('Frieda Geteilt;')));

  await page.getByRole('button', { name: `Beurteilung ${YEAR} von Frieda Geteilt löschen` }).click();
  await expect(page.getByRole('dialog')).toContainText('lässt sich dort wiederherstellen');
  await page.getByRole('dialog').getByRole('button', { name: 'In den Papierkorb' }).click();
  await expect.poll(async () => await readDoc('teamAppraisals/ap-frieda-review')).toBeNull();
  await page.getByTestId('hr-tools').getByRole('link', { name: 'Papierkorb' }).click();
  await page.getByRole('button', { name: 'Frieda Geteilt wiederherstellen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Wiederherstellen', exact: true }).click();
  await expect.poll(async () => await readDoc('teamAppraisals/ap-frieda-review')).not.toBeNull();
  expect(await readDoc('teamAppraisals/ap-frieda-review')).toEqual(before);
});

// U15 (04.12.2026): Die Unterlagen lassen sich nach jeder Datenspalte ordnen (nur Anzeige, nur im Arbeitsspeicher). Start
// ist die bisherige Reihenfolge (nach Mitarbeiter), ehrlich als aufsteigend angezeigt; den Zustand trägt aria-sort.
// Zusammen mit dem Filter „Entwurf“ steht die älteste offene Unterlage mit einem Klick oben.
test('Unterlagen sortieren: Stand, Zuletzt geändert (älteste offene Unterlage), GPS; Zustand in aria-sort; nichts wird geschrieben', async ({ page, guard }) => {
  // synthetische Änderungsdaten, damit sich die Reihenfolge nach Datum von der nach Name unterscheidet
  await patchDoc('teamAppraisals/ap-david-self-draft', { updatedAt: `${YEAR}-10-05T08:00:00.000Z` });
  await patchDoc('teamAppraisals/ap-david-draft', { updatedAt: `${YEAR}-11-28T08:00:00.000Z` });
  const before = await snapshot();
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  const table = page.getByTestId('hr-docs');
  const head = table.locator('thead th');
  const rows = table.locator('tbody tr');
  const order = () => rows.evaluateAll((trs) => trs.map((tr) => tr.getAttribute('data-doc')));
  // Angepasst für U24: Der Knopf heißt wie die Spalte (Screenreader sagen den Spaltenkopf bei jeder Zelle an); „Nach …
  // sortieren“ steht weiter im title
  const by = (name) => table.getByRole('button', { name, exact: true });
  await expect(rows.first()).toBeVisible({ timeout: 15000 });
  const all = await rows.count();
  // alle Datenspalten lassen sich sortieren, „Aktionen“ nicht; die Spaltenköpfe behalten ihren Text
  await expect(table.locator('thead button')).toHaveCount(6);
  await expect(head).toHaveText(['Mitarbeiter', 'Art', 'Stand', 'GPS', 'Führungskraft', 'Zuletzt geändert', 'Aktionen']);
  await expect(head.nth(0)).toHaveAttribute('aria-sort', 'ascending');
  for (const i of [1, 2, 3, 4, 5]) await expect(head.nth(i)).toHaveAttribute('aria-sort', 'none');
  await expect(head.nth(6)).not.toHaveAttribute('aria-sort', /./);
  await expect(by('Mitarbeiter')).toHaveAttribute('title', 'Nach Mitarbeiter sortieren');
  // U24: Spaltenköpfe heißen wie ihr sichtbarer Text, nicht „Nach … sortieren“
  for (const name of ['Mitarbeiter', 'Art', 'Stand', 'GPS', 'Führungskraft', 'Zuletzt geändert']) await expect(table.getByRole('columnheader', { name, exact: true })).toHaveCount(1);
  await expect(table.getByRole('columnheader', { name: /sortieren/ })).toHaveCount(0);
  const start = await order();
  const names = await table.locator('tbody th[scope="row"]').allTextContents();
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'de')));
  expect(await axe(page)).toEqual([]);

  // Stand: zuerst Entwürfe, dann abgeschlossen; zweiter Klick dreht die Richtung um (Entwürfe am Ende)
  await by('Stand').click();
  await expect(head.nth(2)).toHaveAttribute('aria-sort', 'ascending');
  await expect(head.nth(0)).toHaveAttribute('aria-sort', 'none');
  expect((await order()).slice(0, 2)).toEqual(['ap-david-draft', 'ap-david-self-draft']);
  await expect(rows.nth(2)).not.toContainText('Entwurf');
  await by('Stand').click();
  await expect(head.nth(2)).toHaveAttribute('aria-sort', 'descending');
  expect((await order()).slice(-2)).toEqual(['ap-david-draft', 'ap-david-self-draft']);
  await expect(rows).toHaveCount(all);

  // Älteste offene Unterlage: Filter „Entwurf“, dann „Zuletzt geändert“ aufsteigend; die Trefferzahl bleibt
  await page.locator('#hr-status').selectOption('draft');
  await by('Zuletzt geändert').click();
  await expect(head.nth(5)).toHaveAttribute('aria-sort', 'ascending');
  await expect(rows).toHaveCount(2);
  expect(await order()).toEqual(['ap-david-self-draft', 'ap-david-draft']);
  await expect(page.getByTestId('list-shown')).toHaveText(`2 von ${all}`);
  await by('Zuletzt geändert').click();
  await expect(head.nth(5)).toHaveAttribute('aria-sort', 'descending');
  expect(await order()).toEqual(['ap-david-draft', 'ap-david-self-draft']);
  await page.locator('#hr-status').selectOption('all');

  // GPS: Zahlen beginnen mit dem höchsten Wert; Unterlagen ohne GPS stehen in beiden Richtungen am Ende
  await by('GPS').click();
  await expect(head.nth(3)).toHaveAttribute('aria-sort', 'descending');
  expect((await order()).slice(0, 2)).toEqual(['ap-clara-review', 'ap-frieda-review']);
  await by('GPS').click();
  await expect(head.nth(3)).toHaveAttribute('aria-sort', 'ascending');
  expect((await order()).slice(0, 2)).toEqual(['ap-frieda-review', 'ap-clara-review']);
  await expect(rows.nth(2).locator('td').nth(2)).toHaveText('');

  // zurück zu Mitarbeiter (per Tastatur): wieder die Reihenfolge vom Start
  await by('Mitarbeiter').focus();
  await page.keyboard.press('Enter');
  await expect(head.nth(0)).toHaveAttribute('aria-sort', 'ascending');
  expect(await order()).toEqual(start);
  expect(await axe(page)).toEqual([]);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('HR: überfällige Schritte je Führungskraft und Erinnerung als fertiger Text; nichts wird geschrieben', async ({ page }) => {
  const before = await snapshot();
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await expect(page.getByTestId('hr-process').locator('tbody tr')).toHaveCount(2, { timeout: 15000 });
  // Im Vorjahr sind alle Fristen vorbei: Was dort nicht abgeschlossen vorliegt, ist überfällig
  await page.getByRole('group', { name: 'Jahr' }).getByRole('button', { name: PREV_YEAR }).click();
  const anna = page.getByTestId('hr-process').locator('tbody tr').filter({ hasText: 'Anna Testleiterin' });
  await expect(anna.locator('[data-col="overdue"]')).toContainText(/Selbstreflexion: \d/);
  await expect(anna.locator('[data-col="overdue"]')).toContainText(/Beurteilung: \d/);
  expect(await axe(page)).toEqual([]);
  await anna.getByRole('button', { name: 'Anna Testleiterin erinnern' }).click();
  const dialog = page.getByRole('dialog', { name: 'Erinnerung an Anna Testleiterin' });
  await expect(dialog.getByTestId('remind-to')).toHaveText('An: ' + USERS.managerA.email);
  const text = await dialog.getByLabel('Text der Erinnerung').inputValue();
  expect(text).toContain(`Performance Manager ${PREV_YEAR}: offene Schritte in deinem Team`);
  expect(text).toContain('Hallo Anna,');
  expect(text).toMatch(new RegExp(`- Selbstreflexion \\(Frist 30\\.11\\.${PREV_YEAR}\\): .+`));
  expect(text).toMatch(new RegExp(`- Beurteilung \\(Frist 31\\.01\\.${YEAR}\\): .+`));
  // Outlook öffnet sich mit fertigem Entwurf (kein eigener Mail-Dienst)
  const popup = page.waitForEvent('popup');
  await page.route('https://outlook.office.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>Outlook</title>' }));
  await page.context().route('https://outlook.office.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>Outlook</title>' }));
  await dialog.getByTestId('remind-outlook').click();
  const draft = new URL((await popup).url());
  expect([draft.origin + draft.pathname, draft.searchParams.get('to'), draft.searchParams.get('subject')]).toEqual(['https://outlook.office.com/mail/deeplink/compose', USERS.managerA.email, `Performance Manager ${PREV_YEAR}: offene Schritte in deinem Team`]);
  expect(draft.searchParams.get('body')).toContain('Hallo Anna,');
  await expect(page.getByText('Der Browser hat das neue Fenster blockiert')).toHaveCount(0); // geöffnet heißt: keine Fehlmeldung
  expect(await dialog.getByTestId('remind-mailto').getAttribute('href')).toMatch(new RegExp('^mailto:' + USERS.managerA.email.replace('.', '\\.') + '\\?subject=Performance%20Manager'));
  expect(await axe(page)).toEqual([]);
  await dialog.getByRole('button', { name: 'Schließen', exact: true }).last().click();
  await expect(dialog).toHaveCount(0);
  expect(await snapshot()).toBe(before);
});

// U12 (Entscheidung des Auftraggebers vom 04.12.2026): Für HR steht auf der Startseite unter „Jetzt dran“ ein eigener
// Abschnitt mit den Führungskräften, bei denen in der Jahresrunde etwas überfällig ist (dieselbe Rechnung wie „Stand je
// Führungskraft“ auf /hr). Er steht nicht in „Jetzt dran“ und nicht im Rundgang; ein Klick springt auf /hr zum Stand.
// Die Tests laufen mit der echten Uhr (eine verstellte Uhr ließe Anmelde-Tokens ablaufen): Überfälliges gibt es erst nach
// der Frist der Selbstreflexion (30.11. des laufenden Geschäftsjahres), also von Dezember bis Juni; sonst fehlt der Abschnitt.
test('Startseite für HR: überfällige Schritte je Führungskraft, die meisten zuerst, ein Klick springt zum Stand auf /hr; nichts wird geschrieben', async ({ page, guard }) => {
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  // vier weitere Führungskräfte mit je einer Person ohne Selbstreflexion (synthetisch, nur in diesem Test): Mit Anna und
  // Bernd sind es sechs, gezeigt werden fünf. Die erste heißt wie Bernd (anderes Konto) und bekommt deshalb ihre Adresse
  for (const i of [1, 2, 3, 4]) {
    await setDoc(`teamMembers/tm-u12-${i}`, { name: `Person U12-${i}`, position: 'Test', email: `tm-u12-${i}@test.local`, userId: `fk-u12-${i}`, ownerEmail: `fk${i}.u12@test.local`, createdAt: '2025-02-01T00:00:00.000Z' });
  }
  await setDoc('registeredUsers/fk-u12-1', { email: 'fk1.u12@test.local', uid: 'fk-u12-1', fullName: USERS.managerB.name, createdAt: '2025-01-10T00:00:00.000Z' });
  const before = await snapshot();
  await login(page, USERS.hr);
  const box = page.getByTestId('start-hr-overdue');
  const rows = box.getByTestId('start-hr-overdue-row');
  // „Jetzt dran“ bleibt, wie es war: nur das Eigene, keine Zeile der Jahresrunde darin
  await expect(page.getByTestId('now-list').getByRole('listitem')).toHaveCount(1, { timeout: 15000 });
  await expect(page.getByTestId('now-list').getByTestId('start-hr-overdue-row')).toHaveCount(0);
  if (today <= `${YEAR}-11-30`) {
    // Juli bis November: nichts überfällig, kein Abschnitt und kein Platzhalter
    await expect(box).toHaveCount(0);
    expect(await snapshot()).toBe(before);
    expect(guard.errors).toEqual([]);
    return;
  }
  await expect(box).toBeVisible({ timeout: 15000 });
  await expect(box.getByRole('heading', { level: 2 })).toHaveText('Überfällig in der Jahresrunde');
  await expect(box).toContainText(`Stand je Führungskraft · Geschäftsjahr ${YEAR}`);
  await expect(box.locator('[data-tour]')).toHaveCount(0);
  // Anna hat am meisten Überfälliges (David und Emil ohne abgeschickte Selbstreflexion), höchstens fünf Zeilen
  await expect(rows).toHaveCount(5);
  await expect(rows.first()).toContainText(USERS.managerA.name);
  await expect(rows.first()).toContainText('Selbstreflexion: 2');
  await expect(rows.first()).toContainText('Zum Stand');
  // gleicher Name, zwei Konten: wie auf /hr steht die Adresse darunter
  await expect(rows.filter({ hasText: 'fk1.u12@test.local' })).toContainText(USERS.managerB.name);
  for (const link of await rows.getByRole('link').all()) await expect(link).toHaveAttribute('href', '/hr#hr-stand');
  const more = box.getByRole('link', { name: '1 weitere Führungskraft', exact: true });
  await expect(more).toHaveAttribute('href', '/hr#hr-stand');
  // „Erinnern“ gibt es nur auf /hr
  await expect(box.getByRole('button')).toHaveCount(0);
  expect(await axe(page)).toEqual([]);

  // Ein Klick führt auf /hr, und der Stand je Führungskraft steht im Bild (der Abschnitt entsteht erst nach dem Laden)
  await rows.first().getByRole('link').click();
  await expect(page).toHaveURL(/\/hr#hr-stand$/);
  const process = page.getByTestId('hr-process').filter({ visible: true });
  await expect(process.locator('tbody tr').filter({ hasText: USERS.managerA.name })).toBeVisible({ timeout: 15000 });
  await expect(process).toBeInViewport();
  await expect(page.getByTestId('hr-jump').filter({ visible: true })).not.toBeInViewport();

  // Handy: der Abschnitt passt in die Breite und ist barrierearm
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(box).toBeVisible({ timeout: 15000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  expect(await axe(page)).toEqual([]);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

// U08 (04.12.2026): Auf jeder HR-Unterseite stehen alle neun Unterseiten als gegliederte Unter-Navigation in der
// Seitenleiste (eigenes nav „HR-Bereiche“, die Hauptnavigation bleibt unverändert). Suche und Navigation rollen in einem
// eigenen Bereich, damit Abmelden auch am Laptop und in der Schublade im Bild bleibt. Auf /hr bleiben die Karten.
test('HR-Unterseiten: Unter-Navigation in der Seitenleiste mit aktuellem Punkt, Querweg ohne /hr, Abmelden bleibt im Bild', async ({ page, guard }) => {
  const before = await snapshot();
  const PAGES = ['Auswertungen', 'Versionen', 'Protokoll', 'Benutzer', 'Zugänge vorbereiten', 'Berichtslinien', 'Teams der Führungskräfte'];
  await login(page, USERS.hr);
  const areas = page.getByRole('navigation', { name: 'HR-Bereiche' });
  const current = areas.locator('[aria-current="page"]');
  // /hr: Werkzeug-Karten wie bisher (gleiche Liste, gleiche Texte, Knopf „Sicherung erstellen“), keine Unter-Navigation
  await page.goto('/hr');
  await expect(page.getByTestId('hr-tools').getByRole('link')).toHaveText([...PAGES, 'Sicherung laden', 'Papierkorb'], { timeout: 15000 });
  await expect(page.getByTestId('hr-tools').getByRole('button', { name: 'Sicherung erstellen' })).toBeVisible();
  await expect(areas).toHaveCount(0);

  // /hr/benutzer: neun Unterpunkte in drei benannten Gruppen (ohne Überschriften), „Benutzer“ ist markiert
  await page.goto('/hr/benutzer');
  await expect(areas.getByRole('link')).toHaveText([...PAGES, 'Sicherung', 'Papierkorb'], { timeout: 15000 });
  await expect(areas.getByRole('list')).toHaveCount(3);
  await expect(areas.getByRole('list', { name: 'Personen und Zugänge' }).getByRole('link')).toHaveText(['Benutzer', 'Zugänge vorbereiten', 'Berichtslinien', 'Teams der Führungskräfte']);
  await expect(areas.getByRole('list', { name: 'Daten sichern' }).getByRole('link')).toHaveText(['Sicherung', 'Papierkorb']);
  await expect(areas.getByRole('heading')).toHaveCount(0);
  await expect(current).toHaveCount(1);
  await expect(current).toHaveText('Benutzer');
  // Die Hauptnavigation bleibt, wie sie ist; dort steht weiter „HR“ als aktueller Bereich. Angepasst für U24: Auf der
  // Unterseite markiert „HR“ nur den Ort (aria-current="true"), die Seite trägt allein der Unterpunkt
  await expect(nav(page).getByRole('link')).toHaveText(['Start', 'Mein Bereich', 'Mein Team', 'HR', 'Gehaltsrunde', 'Ziel-Dashboard', 'Wissen']);
  await expect(nav(page).locator('[aria-current="true"]')).toHaveText('HR');
  await expect(nav(page).locator('[aria-current="page"]')).toHaveCount(0);
  expect(await axe(page)).toEqual([]);

  // Querweg: ein Klick zum Protokoll, die Markierung wandert mit
  await areas.getByRole('link', { name: 'Protokoll', exact: true }).click();
  await expect(page).toHaveURL(/\/hr\/protokoll$/);
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toHaveText('Protokoll');
  await expect(crumbs(page)).toHaveText(/HR\s*Protokoll/);
  await expect(current).toHaveText('Protokoll');

  // Laptop (1366 × 768): Die Leiste ist höher als das Fenster; Rundgang und Abmelden bleiben im Bild,
  // der letzte Unterpunkt lässt sich erreichen
  await page.setViewportSize({ width: 1366, height: 768 });
  const account = page.getByTestId('user-card');
  await expect(account.getByRole('button', { name: 'Abmelden' })).toBeInViewport();
  await expect(account.getByTestId('tour-replay')).toBeInViewport();
  await areas.getByRole('link', { name: 'Papierkorb', exact: true }).click();
  await expect(page).toHaveURL(/\/hr\/papierkorb$/);
  await expect(current).toHaveText('Papierkorb');
  await expect(current).toBeInViewport();
  await expect(account.getByRole('button', { name: 'Abmelden' })).toBeInViewport();

  // Handy (390 px): Die Schublade enthält die Unter-Navigation, Abmelden ist ohne Suchen im Bild
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Menü öffnen' }).click();
  const drawer = page.getByRole('dialog', { name: 'Hauptnavigation' });
  await expect(drawer.getByRole('navigation', { name: 'HR-Bereiche' }).getByRole('link')).toHaveCount(9);
  await expect(drawer.getByRole('navigation', { name: 'HR-Bereiche' }).locator('[aria-current="page"]')).toHaveText('Papierkorb');
  await expect(drawer.getByRole('button', { name: 'Abmelden' })).toBeInViewport();
  expect(await axe(page)).toEqual([]);
  await drawer.getByRole('navigation', { name: 'HR-Bereiche' }).getByRole('link', { name: 'Auswertungen', exact: true }).click();
  await expect(page).toHaveURL(/\/hr\/auswertungen$/);
  await expect(drawer).toHaveCount(0);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

// U08b (04.12.2026): Wer eine untere HR-Unterseite direkt oder über die Karten auf /hr öffnet, sieht den markierten
// Unterpunkt, ohne die Leiste zu rollen. Gerollt wird nur der Bereich der Leiste und nur, wenn der Punkt nicht schon
// ganz zu sehen ist; Abmelden bleibt im Bild. Gilt auch für die Schublade am Handy.
test('Seitenleiste: aktiver Unterpunkt ist beim Öffnen sichtbar, am Laptop, über die Karten und in der Schublade', async ({ page, guard }) => {
  const before = await snapshot();
  await login(page, USERS.hr);
  const areas = page.getByRole('navigation', { name: 'HR-Bereiche' });
  const current = areas.locator('[aria-current="page"]');
  const side = page.getByTestId('side-scroll'); // am Rechner nur die Leiste, die Schublade ist zu
  const signOut = page.getByTestId('user-card').getByRole('button', { name: 'Abmelden' });
  // Liegt der Eintrag ganz im sichtbaren Teil des Rollbereichs?
  const shown = async (scroll, item) => {
    const b = await scroll.boundingBox(), i = await item.boundingBox();
    return !!b && !!i && i.y >= b.y - 0.5 && i.y + i.height <= b.y + b.height + 0.5;
  };
  const settled = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

  // Direkt geöffnet: der unterste Unterpunkt steht im Bild, ohne dass jemand rollt
  for (const size of [{ width: 1440, height: 900 }, { width: 1280, height: 720 }]) {
    await page.setViewportSize(size);
    await page.goto('/hr/papierkorb');
    await expect(current).toHaveText('Papierkorb', { timeout: 15000 });
    await expect.poll(() => shown(side, current), { message: `Papierkorb im Bild bei ${size.width} × ${size.height}` }).toBe(true);
    await expect(current).toBeInViewport({ ratio: 1 });
    await expect(signOut).toBeInViewport();
  }

  // Über die Karten auf /hr (dort steht keine Unter-Navigation): nach dem Wechsel ist der Punkt markiert und im Bild
  await page.goto('/hr');
  await page.getByTestId('hr-tools').getByRole('link', { name: 'Berichtslinien', exact: true }).click();
  await expect(page).toHaveURL(/\/hr\/zuordnung$/);
  await expect(current).toHaveText('Berichtslinien');
  await expect.poll(() => shown(side, current)).toBe(true);
  await expect(current).toBeInViewport({ ratio: 1 });

  // Kein Springen: Ein Klick auf den sichtbaren Nachbarpunkt lässt die Leiste stehen
  const top = await side.evaluate((el) => el.scrollTop);
  expect(top).toBeGreaterThan(0);
  await areas.getByRole('link', { name: 'Zugänge vorbereiten', exact: true }).click();
  await expect(page).toHaveURL(/\/hr\/zugaenge$/);
  await expect(current).toHaveText('Zugänge vorbereiten');
  await settled();
  expect(await side.evaluate((el) => el.scrollTop)).toBe(top);

  // Handy: Die Schublade öffnet mit dem markierten Unterpunkt im Bild, Abmelden bleibt erreichbar
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/hr/papierkorb');
  await page.getByRole('button', { name: 'Menü öffnen' }).click();
  const drawer = page.getByRole('dialog', { name: 'Hauptnavigation' });
  const inDrawer = drawer.getByRole('navigation', { name: 'HR-Bereiche' }).locator('[aria-current="page"]');
  await expect(inDrawer).toHaveText('Papierkorb');
  await expect.poll(() => shown(drawer.getByTestId('side-scroll'), inDrawer)).toBe(true);
  await expect(inDrawer).toBeInViewport({ ratio: 1 });
  await expect(drawer.getByRole('button', { name: 'Abmelden' })).toBeInViewport();
  expect(await axe(page)).toEqual([]);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

// U08b, Nachbesserung: Der Konto-Block unter dem Rollbereich kann nach dem Öffnen noch wachsen (KI-Knopf erst nach der
// Antwort von /api/ki). Auch dann bleibt der aktuelle Eintrag im Bild, am Rechner, in der Schublade und wenn die Leiste
// erst durch ein breiteres Fenster sichtbar wird. Anna ist im Test die Pilotgruppe der KI.
test('Seitenleiste: aktueller Eintrag bleibt im Bild, wenn der KI-Knopf erst nach dem Öffnen erscheint', async ({ page, guard }) => {
  const before = await snapshot();
  await page.addInitScript(() => { try { window.sessionStorage.setItem('nw_web_ki', '1'); } catch { /* ohne Speicher bleibt die KI aus */ } });
  await login(page, USERS.managerA);
  const shown = async (scroll, item) => {
    const b = await scroll.boundingBox(), i = await item.boundingBox();
    return !!b && !!i && i.y >= b.y - 0.5 && i.y + i.height <= b.y + b.height + 0.5;
  };
  const aside = page.locator('aside');
  const side = aside.getByTestId('side-scroll');
  const current = aside.getByRole('navigation', { name: 'Hauptnavigation' }).locator('[aria-current="page"]');

  // Rechner mit niedrigem Fenster: Die Leiste läuft über. Die Antwort von /api/ki wird zurückgehalten, bis die Leiste
  // schon gerollt hat (wie bei einer langsamen ersten Antwort); erst danach kommt der KI-Knopf dazu.
  let release;
  const held = new Promise((r) => { release = r; });
  await page.route('**/api/ki', async (route) => { if (route.request().method() === 'GET') await held; await route.continue(); });
  await page.setViewportSize({ width: 1280, height: 480 });
  await page.goto('/wissen');
  await expect(current).toHaveText('Wissen');
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await expect.poll(() => shown(side, current), { message: 'Wissen im Bild vor dem KI-Knopf' }).toBe(true);
  expect(await side.evaluate((el) => el.scrollTop)).toBeGreaterThan(0); // es musste wirklich gerollt werden
  await expect(aside.getByTestId('ki-nav')).toHaveCount(0);
  release();
  await expect(aside.getByTestId('ki-nav')).toBeVisible();
  await expect.poll(() => shown(side, current), { message: 'Wissen im Bild mit KI-Knopf am Rechner' }).toBe(true);
  await expect(current).toBeInViewport({ ratio: 1 });

  // Handy: Die Antwort von /api/ki ist schon da (in der ausgeblendeten Leiste steht der Knopf), dann öffnet die
  // Schublade; ihr KI-Knopf erscheint erst nach ihrem ersten Prüfen
  await page.setViewportSize({ width: 390, height: 480 });
  await page.goto('/wissen');
  await expect(aside.getByTestId('ki-nav')).toHaveCount(1);
  await page.getByRole('button', { name: 'Menü öffnen' }).click();
  const drawer = page.getByRole('dialog', { name: 'Hauptnavigation' });
  await expect(drawer.getByTestId('ki-nav')).toBeVisible();
  const inDrawer = drawer.getByRole('navigation', { name: 'Hauptnavigation' }).locator('[aria-current="page"]');
  await expect(inDrawer).toHaveText('Wissen');
  await expect.poll(() => shown(drawer.getByTestId('side-scroll'), inDrawer), { message: 'Wissen im Bild in der Schublade' }).toBe(true);
  await expect(inDrawer).toBeInViewport({ ratio: 1 });
  await expect(drawer.getByRole('button', { name: 'Abmelden' })).toBeInViewport();

  // Fenster vom Handy auf Rechnerbreite gezogen: Die vorher ausgeblendete Leiste zeigt den Eintrag ebenfalls
  await page.keyboard.press('Escape');
  await expect(drawer).toHaveCount(0);
  await page.setViewportSize({ width: 1280, height: 480 });
  await expect(aside.getByTestId('ki-nav')).toBeVisible();
  await expect.poll(() => shown(side, current), { message: 'Wissen im Bild nach dem Verbreitern' }).toBe(true);
  await expect(current).toBeInViewport({ ratio: 1 });
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

// U24 (04.12.2026): Nur die aktuelle Seite trägt aria-current="page". Auf einer Unterseite markiert der Hauptpunkt ihres
// Bereichs nur den Ort (aria-current="true"), sichtbar bleibt er hervorgehoben; das gilt auch für die untere Leiste am
// Handy. Gibt es keinen Unterpunkt (z. B. /wissen/gps), holt die Seitenleiste den Hauptpunkt ins Bild (U08b bleibt).
test('Navigation: nur die aktuelle Seite ist als Seite markiert, der Bereich als Ort; die Leiste holt ihn ins Bild', async ({ page, guard }) => {
  const before = await snapshot();
  await login(page, USERS.hr);
  const shown = async (scroll, item) => {
    const b = await scroll.boundingBox(), i = await item.boundingBox();
    return !!b && !!i && i.y >= b.y - 0.5 && i.y + i.height <= b.y + b.height + 0.5;
  };
  const aside = page.locator('aside');
  const side = aside.getByTestId('side-scroll');
  const main = aside.getByRole('navigation', { name: 'Hauptnavigation' });
  const pageMarks = aside.locator('[aria-current="page"]');

  // /hr: der Hauptpunkt ist die Seite selbst
  await page.goto('/hr');
  await expect(main.locator('[aria-current="page"]')).toHaveText('HR', { timeout: 15000 });
  await expect(aside.locator('[aria-current="true"]')).toHaveCount(0);

  // /hr/benutzer: genau eine Seite in der Leiste (der Unterpunkt); „HR“ ist der Ort und bleibt sichtbar hervorgehoben
  await page.goto('/hr/benutzer');
  await expect(pageMarks).toHaveText(['Benutzer'], { timeout: 15000 });
  const hr = main.getByRole('link', { name: 'HR', exact: true });
  await expect(hr).toHaveAttribute('aria-current', 'true');
  await expect(hr).toHaveClass(/bg-nw-blue-06/);
  await expect(hr.locator('span[aria-hidden]').first()).toHaveClass(/bg-nw-blue/); // der Balken links
  expect(await axe(page)).toEqual([]);

  // Handy: auch in der unteren Leiste ist „HR“ auf der Unterseite nur der Ort, sichtbar weiter in NW-Blau
  await page.setViewportSize({ width: 390, height: 844 });
  const tabs = page.getByRole('navigation', { name: 'Schnellzugriff' });
  await expect(tabs.locator('[aria-current="true"]')).toHaveText('HR');
  await expect(tabs.locator('[aria-current="page"]')).toHaveCount(0);
  await expect(tabs.getByRole('link', { name: 'HR', exact: true })).toHaveClass(/text-nw-blue/);

  // Unterseite ohne Unter-Navigation im niedrigen Fenster: „Wissen“ (letzter Hauptpunkt) ist der Ort und kommt ins Bild
  await page.setViewportSize({ width: 1280, height: 480 });
  await page.goto('/wissen/gps');
  const wissen = main.locator('[aria-current="true"]');
  await expect(wissen).toHaveText('Wissen', { timeout: 15000 });
  await expect(pageMarks).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await expect.poll(() => shown(side, wissen), { message: 'Wissen im Bild auf /wissen/gps' }).toBe(true);
  expect(await side.evaluate((el) => el.scrollTop)).toBeGreaterThan(0); // es musste wirklich gerollt werden
  await expect(wissen).toBeInViewport({ ratio: 1 });
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

// U18c (Entscheidung des Auftraggebers vom 04.12.2026): Am Handy rollen die HR-Tabellen seitlich, die Spalte mit der
// Führungskraft bzw. dem Mitarbeiter bleibt stehen. Der Stand je Führungskraft hat einen Innenabstand (p-4): Die
// Spalte haftet an dessen Kante, der Streifen davor ist abgedeckt, dort scheint nichts Weggerolltes durch.
test('Handy: Namensspalte in Stand und Unterlagen bleibt beim seitlichen Rollen stehen; nichts wird geschrieben', async ({ page, guard }) => {
  const before = await snapshot();
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, USERS.hr);
  await page.goto('/hr');
  const process = page.getByTestId('hr-process');
  await expect(process.locator('tbody tr')).toHaveCount(2, { timeout: 15000 });
  const hull = process.locator('xpath=..');
  await expect(hull).toHaveAttribute('data-pin', '');
  await expect(hull).toHaveAttribute('tabindex', '0');
  const anna = process.locator('tbody tr').filter({ hasText: 'Anna Testleiterin' }).locator('th');
  const box0 = await hull.boundingBox();
  const pad = await hull.evaluate((el) => parseFloat(getComputedStyle(el).paddingLeft));
  expect(pad).toBe(16);
  expect(Math.round((await anna.boundingBox()).x)).toBe(Math.round(box0.x + pad));
  const width = await anna.evaluate((el) => el.offsetWidth);
  // scroll-padding links: Innenabstand plus Spalte, damit per Tab fokussierte Zellen rechts daneben stehen
  expect(await hull.evaluate((el) => getComputedStyle(el).scrollPaddingLeft)).toBe(`${pad + width}px`);
  await hull.evaluate((el) => el.scrollTo({ left: el.scrollWidth, behavior: 'instant' }));
  await expect(hull).toHaveAttribute('data-edge-start', '');
  expect(Math.round((await anna.boundingBox()).x)).toBe(Math.round(box0.x + pad));
  // Streifen vor der Spalte: gehört zur angehefteten Zelle (deckt ab, fängt Klicks ab), nicht zu einer weggerollten Zelle
  const y = await anna.evaluate((el) => { el.scrollIntoView({ block: 'center', inline: 'nearest' }); const r = el.getBoundingClientRect(); return r.y + r.height / 2; });
  expect(await anna.evaluate((el, at) => el.contains(document.elementFromPoint(at.x, at.y)), { x: box0.x + pad / 2, y })).toBe(true);
  expect(await anna.evaluate((el) => { const s = getComputedStyle(el, '::before'); return [s.width, s.backgroundColor]; })).toEqual(['16px', 'rgb(255, 255, 255)']);
  expect(await axe(page)).toEqual([]);

  // Unterlagen: die Spalte Mitarbeiter bleibt ebenso stehen
  const docs = page.getByTestId('hr-docs');
  const docsHull = docs.locator('xpath=..');
  await expect(docsHull).toHaveAttribute('data-pin', '');
  const first = docs.locator('tbody tr th').first();
  const x1 = (await docsHull.boundingBox()).x;
  await docsHull.evaluate((el) => el.scrollTo({ left: el.scrollWidth, behavior: 'instant' }));
  await expect(docsHull).toHaveAttribute('data-edge-start', '');
  expect(Math.round((await first.boundingBox()).x)).toBe(Math.round(x1));
  expect(await first.evaluate((el) => { el.scrollIntoView({ block: 'center', inline: 'nearest' }); const r = el.getBoundingClientRect(); return el.contains(document.elementFromPoint(r.x + r.width - 4, r.y + r.height / 2)); })).toBe(true);
  expect(Math.round((await first.boundingBox()).x)).toBe(Math.round(x1));
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

// Sonderaufstockung P8: eigene CSV-Datei „Sonderaufstockungen“ für HR (Festlegung R1 vom 07.12.2026). Der bisherige
// Export (HR_Dashboard_Export, 26 Spalten) bleibt Zeichen für Zeichen, wie er ist. Der Knopf steht nur mit Schalter
// oder wenn im gewählten Jahr eine Aufstockung gespeichert ist. Schalter im Test über den Browser-Schlüssel
// nw_web_sonderbonus (nur Emulator); Testdaten mit patchDoc, nicht im Seed.
const topUpOn = (page) => page.addInitScript(() => { try { window.sessionStorage.setItem('nw_web_sonderbonus', '1'); } catch { /* ohne Speicher bleibt der Schalter aus */ } });
const TOPUP_CSV = 'Sonderaufstockungen exportieren (CSV)';
const TOPUP_HEAD = 'Mitarbeiter;Position;Führungskraft;Geschäftsjahr;Status;Geplanter Bonus €;Auszahlung laut Zielen €;Sonderaufstockung €;Auszahlung inkl. Sonderaufstockung €;Begründung;Zuletzt geändert';
const csvText = async (file) => require('node:fs').readFileSync(await file.path(), 'utf8');
const deDay = (v) => new Date(v).toLocaleDateString('de-DE'); // wie „Zuletzt geändert“ in beiden CSV-Dateien
const withFd = async (id, fd) => { const d = await readDoc('teamAppraisals/' + id); await patchDoc('teamAppraisals/' + id, { formData: { ...d.formData, ...fd } }); return d; };

test('Sonderaufstockungen: eigene CSV-Datei mit Betrag und Begründung; der bisherige Export bleibt Zeichen für Zeichen gleich', async ({ page, guard }) => {
  await login(page, USERS.hr);
  await page.goto('/hr');
  const hrButton = page.getByRole('button', { name: 'CSV exportieren', exact: true });
  await expect(hrButton).toBeVisible({ timeout: 15000 });
  // ohne Schalter und ohne gespeicherte Aufstockung im Jahr: kein zweiter Knopf
  await expect(page.getByRole('button', { name: TOPUP_CSV })).toHaveCount(0);
  const first = page.waitForEvent('download');
  await hrButton.click();
  const plain = await csvText(await first);

  // Clara: geplanter Bonus und Aufstockung; Frieda: nur geplanter Bonus; David: Begründung ohne Betrag und ohne Plan
  // (gehört nicht in die Datei); Claras Vorjahr: anderes Geschäftsjahr. updatedAt bleibt, wie es ist.
  const clara = await withFd('ap-clara-review', { plannedBonus: '5000', bonusTopUp: '500', bonusTopUpReason: 'Messe allein betreut; dazu Lager' });
  const frieda = await withFd('ap-frieda-review', { plannedBonus: '3000' });
  await withFd('ap-david-draft', { bonusTopUpReason: 'Übrig vom Entwurf' });
  await withFd('ap-clara-review-prev', { plannedBonus: '4000', bonusTopUp: '900', bonusTopUpReason: 'Projekt Lagerumzug' });
  const before = await snapshot();
  await page.reload();
  const button = page.getByRole('button', { name: TOPUP_CSV, exact: true });
  await expect(button).toBeVisible({ timeout: 15000 }); // gespeicherte Aufstockung im Jahr: Knopf auch ohne Schalter

  // der bisherige Export: trotz gespeicherter Aufstockung und geplantem Bonus Zeichen für Zeichen derselbe Inhalt
  const second = page.waitForEvent('download');
  await hrButton.click();
  const again = await second;
  expect(again.suggestedFilename()).toMatch(/^HR_Dashboard_Export_\d{4}-\d{2}-\d{2}\.csv$/);
  expect(await csvText(again)).toBe(plain);
  expect(plain.replace(/^﻿/, '').split('\n')[0].split(';')).toHaveLength(26);

  // Die Datei umfasst das ganze gewählte Geschäftsjahr; Suche und Filter der Tabelle wirken nicht darauf
  await page.getByLabel('Nach Name suchen').fill('frieda');
  await page.locator('#hr-kind').selectOption('goals');
  const third = page.waitForEvent('download');
  await button.click();
  const file = await third;
  expect(file.suggestedFilename()).toMatch(new RegExp(`^Sonderaufstockungen_${YEAR}_\\d{4}-\\d{2}-\\d{2}\\.csv$`));
  const text = await csvText(file);
  expect(text.startsWith('﻿')).toBe(true);
  const lines = text.slice(1).split('\n');
  expect(lines[0]).toBe(TOPUP_HEAD);
  expect(lines[0].split(';')).toHaveLength(11);
  // Clara: Auszahlung laut Zielen 4.800 € (60 % von 5.000 € voll, 40 % zu 90 %), dazu 500 €; Begründung mit Semikolon in
  // Anführungszeichen. Frieda: keine Aufstockung, keine Begründung, Summe gleich der Auszahlung laut Zielen
  expect(lines.slice(1)).toEqual([
    `Clara Beispiel;Sachbearbeiterin Einkauf;Anna Testleiterin;${YEAR};Fertig;5000;4800;500;5300;"Messe allein betreut; dazu Lager";${deDay(clara.updatedAt)}`,
    `Frieda Geteilt;Controllerin;Bernd Testmann;${YEAR};Fertig;3000;3000;;3000;;${deDay(frieda.updatedAt)}`,
  ]);
  await expect(page.getByRole('status').filter({ hasText: `2 Beurteilungen ${YEAR} mit geplantem Bonus oder Sonderaufstockung exportiert.` })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  expect(await snapshot()).toBe(before); // exportieren schreibt nichts
  expect(guard.errors).toEqual([]);
});

test('Sonderaufstockungen: Knopf nur mit Schalter oder gespeicherter Aufstockung im gewählten Jahr; ohne passende Beurteilung kommt keine Datei', async ({ page, guard }) => {
  const prev = await withFd('ap-clara-review-prev', { plannedBonus: '4000', bonusTopUp: '250', bonusTopUpReason: 'Projekt Lagerumzug' });
  await login(page, USERS.hr);
  await page.goto('/hr');
  await expect(page.getByRole('button', { name: 'CSV exportieren', exact: true })).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('button', { name: TOPUP_CSV })).toHaveCount(0); // laufendes Jahr: nichts gespeichert, Schalter aus
  await page.getByRole('group', { name: 'Jahr' }).getByRole('button', { name: PREV_YEAR }).click();
  const button = page.getByRole('button', { name: TOPUP_CSV, exact: true });
  await expect(button).toBeVisible();
  const download = page.waitForEvent('download');
  await button.click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(new RegExp(`^Sonderaufstockungen_${PREV_YEAR}_\\d{4}-\\d{2}-\\d{2}\\.csv$`));
  // Davids Vorjahres-Beurteilung hat keinen geplanten Bonus und keine Aufstockung: nicht in der Datei
  expect((await csvText(file)).slice(1).split('\n').slice(1)).toEqual([
    `Clara Beispiel;Sachbearbeiterin Einkauf;Anna Testleiterin;${PREV_YEAR};Fertig;4000;3800;250;4050;Projekt Lagerumzug;${deDay(prev.updatedAt)}`,
  ]);
  await expect(page.getByRole('status').filter({ hasText: `1 Beurteilung ${PREV_YEAR} mit geplantem Bonus oder Sonderaufstockung exportiert.` })).toBeVisible();

  // Mit Schalter steht der Knopf auch im laufenden Jahr. Dort hat keine Beurteilung einen geplanten Bonus oder eine
  // Aufstockung: statt einer leeren Datei sagt ein Hinweis, warum nichts kommt (kein gesperrter Knopf ohne Grund)
  await topUpOn(page);
  await page.reload();
  const now = page.getByRole('button', { name: TOPUP_CSV, exact: true });
  await expect(now).toBeVisible({ timeout: 15000 });
  await expect(now).toBeEnabled();
  let downloads = 0;
  page.on('download', () => { downloads++; });
  await now.click();
  await expect(page.getByRole('status').filter({ hasText: `Keine Beurteilung ${YEAR} mit geplantem Bonus oder Sonderaufstockung. Es gibt nichts zu exportieren.` })).toBeVisible();
  expect(downloads).toBe(0);
  expect(guard.errors).toEqual([]);
});

test('Sonderaufstockungen: Knopf am Handy (320 px) in drei Sprachen ohne Querscrollen; englische Datei mit englischer Kopfzeile', async ({ page, guard }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  const clara = await withFd('ap-clara-review', { plannedBonus: '5000', bonusTopUp: '500', bonusTopUpReason: 'Messe allein betreut' });
  await login(page, USERS.hr);
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  for (const [lang, name] of [['de', TOPUP_CSV], ['it', 'Esporta integrazioni straordinarie (CSV)'], ['en', 'Export special top-ups (CSV)']]) {
    await page.evaluate((l) => localStorage.setItem('nw_web_lang', l), lang);
    await page.goto('/hr');
    const button = page.getByRole('button', { name, exact: true });
    await expect(button).toBeVisible({ timeout: 15000 });
    expect((await button.boundingBox()).height, lang).toBeGreaterThanOrEqual(44);
    expect(await overflow(), lang).toBe(0);
    if (lang !== 'en') continue;
    const download = page.waitForEvent('download');
    await button.click();
    const lines = (await csvText(await download)).slice(1).split('\n');
    expect(lines[0]).toBe('Employee;Position;Manager;Business year;Status;Planned bonus €;Payout based on goals €;Special top-up €;Payout incl. special top-up €;Reason;Last changed');
    expect(lines.slice(1)).toEqual([`Clara Beispiel;Sachbearbeiterin Einkauf;Anna Testleiterin;${YEAR};Completed;5000;4800;500;5300;Messe allein betreut;${deDay(clara.updatedAt)}`]);
  }
  expect(await axe(page)).toEqual([]);
  expect(guard.errors).toEqual([]);
});
