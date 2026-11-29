// „Mein Bereich“ (Schalter employeeArea, standardmäßig aus): eigene Ziele, Selbstreflexion und freigegebene
// Beurteilung je Jahr. Konzept: docs/konzept/MEIN-BEREICH.md. Nur Emulator und Testdaten.
import { test, expect, openApp, manualDialogs } from './fixtures.mjs';
import { seed, USERS, YEAR, PREV_YEAR, getDoc, setDoc, listDocs, createUser } from './seed.mjs';

const field = (doc, name) => { const v = doc && doc.fields && doc.fields[name]; return v ? Object.values(v)[0] : undefined; };
const plain = (v) => { const [k, x] = Object.entries(v)[0]; return k === 'mapValue' ? Object.fromEntries(Object.entries(x.fields || {}).map(([a, b]) => [a, plain(b)])) : k === 'arrayValue' ? (x.values || []).map(plain) : k === 'nullValue' ? null : k === 'integerValue' || k === 'doubleValue' ? Number(x) : x; };
const docPlain = (d) => Object.fromEntries(Object.entries(d.fields).map(([k, v]) => [k, plain(v)]));
const patch = async (path, changes) => setDoc(path, { ...docPlain(await getDoc(path)), ...changes });
const nav = (page) => page.getByRole('navigation', { name: 'Hauptnavigation' });
const snapshotAll = async () => Object.fromEntries((await listDocs('teamAppraisals')).concat(await listDocs('teamMembers')).map((d) => [d.name.split('/documents/')[1], JSON.stringify(d.fields)]));
const acceptDialogs = (page) => { page.removeAllListeners('dialog'); page.on('dialog', (d) => d.accept().catch(() => {})); };

// Konto für eine beurteilte Person: bestätigte Firmen-Adresse, dieselbe Adresse im Mitarbeiter-Eintrag
const PERSON = { david: { id: 'tm-david', email: 'test.d.muster@niederwiesergroup.com', name: 'David Muster' }, emil: { id: 'tm-emil', email: 'test.e.probe@niederwiesergroup.com', name: 'Emil Probe' }, clara: { id: 'tm-clara', email: 'test.c.beispiel@niederwiesergroup.com', name: 'Clara Beispiel' } };
async function account(p, opts = {}) {
  await createUser({ email: p.email, password: 'Test-1234', name: p.name, verified: opts.verified !== false });
  await patch('teamMembers/' + p.id, { email: p.email });
}
async function openMyArea(page, p, features = { employeeArea: true }) {
  await page.addInitScript((f) => { window.__NW_FEATURES__ = f; }, features);
  await openApp(page);
  await nav(page).getByText('Team-Übersicht', { exact: true }).click();
  await page.locator('input[type="email"]').fill(p.email);
  await page.locator('input[type="password"]').first().fill('Test-1234');
  await page.locator('form button[type="submit"]').click();
  await expect(page.getByTestId('user-card')).toBeVisible({ timeout: 15000 });
  await nav(page).getByText('Mein Bereich', { exact: true }).click();
  await expect(page.getByTestId('my-area-next')).toBeVisible({ timeout: 15000 });
}
const year = (page, y) => page.getByTestId('my-area-year-' + y);

let ids;
test.beforeEach(async () => { ids = await seed(); });

test('Übersicht: eigene Ziele und eigener Entwurf sichtbar; Entwurf der Beurteilung und ungeteilte Beurteilung unsichtbar; Ansehen ändert nichts', async ({ page, consoleErrors }) => {
  await account(PERSON.david);
  const before = await snapshotAll();
  await openMyArea(page, PERSON.david);
  const cur = year(page, YEAR);
  await expect(cur.getByTestId('row-goals')).toContainText('2 Ziele');
  await expect(cur.getByTestId('row-self')).toContainText('Entwurf, zuletzt gespeichert am');
  // Die Beurteilung steht als Entwurf in der Datenbank: Die Person sieht nur „Noch nicht freigegeben“, nie „Entwurf“
  await expect(cur.getByTestId('row-review')).toContainText('Noch nicht freigegeben');
  await expect(cur.getByTestId('row-review')).not.toContainText(/Entwurf/);
  // Die abgeschlossene, aber nicht geteilte Vorjahres-Beurteilung erscheint gar nicht (kein Abschnitt für das Vorjahr)
  await expect(year(page, PREV_YEAR)).toHaveCount(0);
  await expect(page.getByTestId('my-area')).not.toContainText('Clara');
  await expect(page.getByTestId('my-area')).not.toContainText('Emil');
  expect(await snapshotAll()).toEqual(before);
  expect(consoleErrors).toEqual([]);
});

test('Freigegebene Beurteilung: gezeigt wird die geteilte Fassung, nicht der spätere Arbeitsstand; „Gelesen und besprochen“ wird festgehalten', async ({ page }) => {
  await account(PERSON.david);
  const live = docPlain(await getDoc('teamAppraisals/ap-david-review-legacy'));
  const snapshot = { ...live, formData: { ...(live.formData || {}), strengths1: 'GETEILTE FASSUNG', plannedBonus: '3000' } };
  delete snapshot.versionHistory;
  await setDoc('teamAppraisals/ap-david-review-legacy', { ...live, formData: { ...(live.formData || {}), strengths1: 'SPÄTERER ARBEITSSTAND' },
    sharedWithEmployee: true, sharedWithEmployeeAt: `${YEAR}-02-03T10:00:00.000Z`, sharedWithEmployeeBy: USERS.managerA.email, sharedEmployeeEmail: PERSON.david.email, sharedSnapshot: snapshot });
  const before = docPlain(await getDoc('teamAppraisals/ap-david-review-legacy'));
  await openMyArea(page, PERSON.david);
  const row = year(page, PREV_YEAR).getByTestId('row-review');
  await expect(row).toContainText('Freigegeben am 03.02.' + YEAR);
  await row.getByRole('button', { name: 'Ansehen' }).click();
  const reader = page.getByTestId('my-area-reader');
  await expect(reader).toContainText('Meine Beurteilung ' + PREV_YEAR);
  await expect(reader).toContainText('GETEILTE FASSUNG');
  await expect(reader).not.toContainText('SPÄTERER ARBEITSSTAND');
  await expect(reader).toContainText('Nur zum Lesen');
  await expect(reader.locator('input, textarea, select')).toHaveCount(0);
  await reader.getByRole('button', { name: 'Gelesen und besprochen' }).click();
  await expect(reader).toContainText('Gelesen und besprochen am');
  const after = docPlain(await getDoc('teamAppraisals/ap-david-review-legacy'));
  expect(typeof after.employeeAcknowledgedAt).toBe('string');
  expect(after.employeeAcknowledgedBy).toBe(PERSON.david.email);
  const { employeeAcknowledgedAt, employeeAcknowledgedBy, ...rest } = after;
  expect(rest).toEqual(before); // sonst nichts verändert
  await reader.getByRole('button', { name: /Zurück zu „Mein Bereich“/ }).click();
  await expect(year(page, PREV_YEAR).getByTestId('row-review')).toContainText('gelesen am');
});

test('Meine Ziele: Bezeichnung, Gewichtung und Bonus je Ziel, nur zum Lesen', async ({ page }) => {
  await account(PERSON.david);
  const g = docPlain(await getDoc('teamAppraisals/ap-david-goals'));
  await setDoc('teamAppraisals/ap-david-goals', { ...g, formData: { ...(g.formData || {}), plannedBonus: '4000' } });
  await openMyArea(page, PERSON.david);
  await year(page, YEAR).getByTestId('row-goals').getByRole('button', { name: 'Ansehen' }).click();
  const reader = page.getByTestId('my-area-reader');
  await expect(reader).toContainText('Meine Ziele ' + YEAR);
  const table = reader.getByTestId('my-area-goals');
  await expect(table).toContainText('OEE auf 85 %');
  await expect(table).toContainText('Team-Schulungen');
  await expect(table.getByRole('row').nth(1)).toContainText('50 %');
  await expect(table.getByRole('row').nth(1)).toContainText('2.000 €');
  await expect(reader).toContainText('Geplanter Bonus bei 100 %: 4.000 €');
  await expect(reader.locator('input, textarea, select')).toHaveCount(0);
});

test('Entwurf einer Zielvereinbarung bleibt unsichtbar', async ({ page }) => {
  await account(PERSON.david);
  await patch('teamAppraisals/ap-david-goals', { status: 'draft' });
  await openMyArea(page, PERSON.david);
  await expect(year(page, YEAR).getByTestId('row-goals')).toContainText('Noch keine Zielvereinbarung');
  await expect(year(page, YEAR).getByTestId('row-goals').getByRole('button')).toHaveCount(0);
});

test('E-Mail-Adresse steht bei zwei verschiedenen Personen: nichts davon wird gezeigt, Hinweis an HR', async ({ page }) => {
  await account(PERSON.david);
  await patch('teamMembers/tm-emil', { email: PERSON.david.email }); // dieselbe Adresse bei Emil Probe
  await openMyArea(page, PERSON.david);
  await expect(page.getByTestId('my-area-conflict')).toContainText('bei mehreren Personen hinterlegt');
  await expect(year(page, YEAR).getByTestId('row-goals')).toContainText('Noch keine Zielvereinbarung');
  await expect(year(page, YEAR).getByTestId('row-self')).toContainText('Noch nicht begonnen');
  await expect(page.getByTestId('my-area')).not.toContainText('Neue Anlage einfahren');
});

test('Unbestätigte E-Mail-Adresse: keine Zuordnung über die Adresse, Hinweis statt Unterlagen', async ({ page }) => {
  test.skip(process.env.NW_RULES === '1c', 'Unter Stufe 1c gibt es keine unbestätigten Konten mit Zugriff');
  await account(PERSON.david, { verified: false });
  await openMyArea(page, PERSON.david);
  await expect(page.getByTestId('my-area')).toContainText('Bestätige deine E-Mail-Adresse');
  await expect(year(page, YEAR).getByTestId('row-goals')).toContainText('Noch keine Zielvereinbarung');
  await expect(year(page, YEAR).getByTestId('row-self')).toContainText('Noch nicht begonnen');
});

test('Selbstreflexion selbst starten: hängt am eigenen Mitarbeiter-Eintrag, die Führungskraft sieht sie; der Link führt auf dasselbe Dokument', async ({ page }) => {
  await account(PERSON.emil);
  await openMyArea(page, PERSON.emil);
  await expect(page.getByTestId('my-area-next')).toContainText('Noch nicht begonnen');
  await page.getByRole('button', { name: `Selbstreflexion ${YEAR} starten` }).click();
  await expect(page.getByRole('button', { name: /Entwurf speichern/ }).first()).toBeVisible();
  await page.locator('textarea:visible').first().fill('Selbst gestartet');
  await page.getByRole('button', { name: /Entwurf speichern/ }).first().click();
  const selfDocs = async () => (await listDocs('teamAppraisals')).filter((d) => field(d, 'employeeId') === 'tm-emil' && /^self/.test(field(d, 'type')));
  await expect.poll(async () => (await selfDocs()).length, { timeout: 10000 }).toBe(1);
  const d = (await selfDocs())[0];
  expect(field(d, 'type')).toBe('self_assessment');
  expect(field(d, 'userId')).toBe(ids.uidA); // gehört zum Team der Führungskraft
  expect(field(d, 'status')).toBe('draft');
  // zurück in „Mein Bereich“: jetzt ein Entwurf zum Weiterführen
  await nav(page).getByText('Mein Bereich', { exact: true }).click();
  await expect(page.getByTestId('my-area-next')).toContainText('Entwurf, zuletzt gespeichert am');
  // derselbe Stand über den Einladungs-Link, kein zweites Dokument
  await page.goto(page.url().split('?')[0] + '?accessCode=CODE-tm-emil');
  await page.getByRole('button', { name: /Selbstreflexion starten/ }).click();
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('textarea')].some((t) => t.value.includes('Selbst gestartet'))), { timeout: 15000 }).toBe(true);
  expect(await selfDocs()).toHaveLength(1);
});

test('Abgeschickte Selbstreflexion ansehen und zurück in „Mein Bereich“; abgeschlossene, ungeteilte Beurteilung bleibt unsichtbar', async ({ page }) => {
  await account(PERSON.clara);
  await openMyArea(page, PERSON.clara);
  await expect(page.getByTestId('my-area-next')).toContainText('Abgeschickt am');
  await expect(year(page, YEAR).getByTestId('row-review')).toContainText('Noch nicht freigegeben'); // abgeschlossen, aber nicht geteilt
  await expect(year(page, PREV_YEAR)).toHaveCount(0);                                               // Vorjahr: nur ungeteilte Beurteilung
  await year(page, YEAR).getByTestId('row-self').getByRole('button', { name: 'Ansehen' }).click();
  await expect(page.getByText('Ich kenne mich gut aus').first()).toBeVisible();
  await page.getByRole('button', { name: /Zur Übersicht|Zurück/ }).last().click();
  await expect(page.getByTestId('my-area-next')).toBeVisible();
});

test('Schalter aus (Standard): Menü und „Meine Selbstreflexion“ wie bisher', async ({ page }) => {
  await openApp(page);
  await expect(nav(page).getByText('Meine Selbstreflexion', { exact: true })).toBeVisible();
  await expect(nav(page).getByText('Mein Bereich', { exact: true })).toHaveCount(0);
});

test('Ohne Anmeldung führt „Mein Bereich“ zur Anmeldung und nennt den Link der Führungskraft', async ({ page }) => {
  await page.addInitScript(() => { window.__NW_FEATURES__ = { employeeArea: true }; });
  await openApp(page);
  await nav(page).getByText('Mein Bereich', { exact: true }).click();
  await expect(page.getByTestId('my-area')).toContainText('Bitte melde dich an');
  await expect(page.getByTestId('my-area')).toContainText('Link zur Selbstreflexion');
  await page.getByTestId('my-area').getByRole('button', { name: 'Anmelden' }).click();
  await expect(page.locator('input[type="email"]')).toBeVisible();
});

test('Handy (390 px): Zeilen stehen untereinander, Knöpfe ganz sichtbar, kein seitliches Scrollen', async ({ page }) => {
  await account(PERSON.david);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => { window.__NW_FEATURES__ = { employeeArea: true }; });
  await openApp(page);
  await page.getByRole('button', { name: /Menü/ }).first().click();
  await page.getByRole('dialog').getByText('Team-Übersicht', { exact: true }).click();
  await page.locator('input[type="email"]').fill(PERSON.david.email);
  await page.locator('input[type="password"]').first().fill('Test-1234');
  await page.locator('form button[type="submit"]').click();
  await expect(page.getByText('Noch keine Mitarbeiter')).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: /Menü/ }).first().click();
  await page.getByRole('dialog').getByText('Mein Bereich', { exact: true }).click();
  await expect(page.getByTestId('my-area-next')).toBeVisible({ timeout: 15000 });
  const o = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(o[0]).toBeLessThanOrEqual(o[1] + 1);
  for (const name of ['Ansehen', 'Weiter ausfüllen']) {
    const b = year(page, YEAR).getByRole('button', { name }).first();
    await b.scrollIntoViewIfNeeded();
    await expect(b).toBeInViewport({ ratio: 1 });
  }
});

// ---- Ziele aus der Zielvereinbarung in die Selbstreflexion übernehmen ----
const emilSelf = async () => (await listDocs('teamAppraisals')).filter((d) => field(d, 'employeeId') === 'tm-emil' && /^self/.test(field(d, 'type')));
async function startEmilSelf(page) {
  await account(PERSON.emil);
  await openMyArea(page, PERSON.emil);
  await page.getByRole('button', { name: `Selbstreflexion ${YEAR} starten` }).click();
  await expect(page.getByRole('button', { name: /Entwurf speichern/ }).first()).toBeVisible();
  // Aus „Mein Bereich“ gestartet: der Hinweis spricht vom eigenen Eintrag, nicht von einem persönlichen Link
  await expect(page.getByText('ist mit deinem Mitarbeiter-Eintrag verknüpft')).toBeVisible();
  await expect(page.getByText('über einen persönlichen Link aufgerufen')).toHaveCount(0);
}

test('Ziele übernehmen: nur die abgeschlossene Vereinbarung desselben Jahres, Bezeichnung und Gewichtung gesperrt, kein Bonus', async ({ page, consoleErrors }) => {
  await patch('teamAppraisals/ap-emil-goals', { formData: { employee: 'Emil Probe', plannedBonus: '5000' } });
  await startEmilSelf(page);
  const box = page.getByTestId('self-agreed-goals');
  await expect(box).toContainText(`Für ${YEAR} hast du mit deiner Führungskraft 2 Ziele vereinbart`);
  await box.getByRole('button', { name: 'Ziele übernehmen' }).click();
  await expect(page.getByText('2 Ziele übernommen.')).toBeVisible();
  const names = page.locator('input[type="text"][readonly]');
  await expect(names).toHaveCount(2);
  await expect(names.nth(0)).toHaveValue('Wartungsquote 95 %');
  await expect(names.nth(1)).toHaveValue('Dokumentation digitalisieren');
  await expect(page.getByText('Messgröße: 95 %')).toBeVisible();
  // Ziele des Folgejahres werden nicht angeboten
  expect(await page.evaluate(() => [...document.querySelectorAll('input')].some((i) => /Neue Anlage einfahren|Azubi betreuen/.test(i.value)))).toBe(false);
  await expect(box).toContainText('stehen in der Tabelle');
  await expect(box.getByRole('button')).toHaveCount(0);
  // Selbsteinschätzung eintragen und speichern
  await page.locator('input[type="number"][max="300"]').first().fill('120');
  await page.getByRole('button', { name: /Entwurf speichern/ }).first().click();
  await expect.poll(async () => (await emilSelf()).length, { timeout: 10000 }).toBe(1);
  const d = docPlain((await emilSelf())[0]);
  expect(d.goals.map((g) => [g.name, g.weight, g.achievement, g.fromAgreement])).toEqual([['Wartungsquote 95 %', 70, 120, true], ['Dokumentation digitalisieren', 30, 0, true]]);
  expect(String((d.formData || {}).plannedBonus || '')).toBe(''); // Bonus wird nie übernommen
  expect(JSON.stringify(d)).not.toContain('5000');
  expect(consoleErrors).toEqual([]);
});

test('Ziele übernehmen überschreibt eigene Einträge nie still: Abbrechen ändert nichts, Dazunehmen behält sie', async ({ page }) => {
  await startEmilSelf(page);
  const firstGoalName = page.getByPlaceholder(/Zielbezeichnung/).first();
  await firstGoalName.fill('Mein eigenes Ziel');
  manualDialogs(page, true);
  const box = page.getByTestId('self-agreed-goals');
  const values = () => page.evaluate(() => [...document.querySelectorAll('table input[type="text"]')].map((i) => i.value).filter(Boolean));
  await box.getByRole('button', { name: 'Ziele übernehmen' }).click();
  await expect(page.getByText('In der Tabelle stehen schon 1 eigene Einträge.')).toBeVisible();
  await page.getByRole('button', { name: 'Abbrechen', exact: true }).last().click();
  await expect(page.getByRole('button', { name: 'Dazunehmen', exact: true })).toHaveCount(0); // Dialog ist zu
  expect(await values()).toEqual(['Mein eigenes Ziel']);
  await box.getByRole('button', { name: 'Ziele übernehmen' }).click();
  await page.getByRole('button', { name: 'Dazunehmen', exact: true }).click();
  await expect.poll(values).toEqual(['Wartungsquote 95 %', 'Dokumentation digitalisieren', 'Mein eigenes Ziel']);
});

test('Entwurf der Zielvereinbarung: kein Knopf in der Selbstreflexion', async ({ page }) => {
  await patch('teamAppraisals/ap-emil-goals', { status: 'draft' });
  await startEmilSelf(page);
  await expect(page.getByText('Teil B', { exact: false }).first()).toBeVisible();
  await expect(page.getByTestId('self-agreed-goals')).toHaveCount(0);
});

test('Selbstreflexions-Link: derselbe Knopf, dieselben Ziele (unter Stufe 1c bleibt er ohne Fehler weg)', async ({ page, consoleErrors }) => {
  await page.addInitScript(() => { window.__NW_FEATURES__ = { employeeArea: true }; });
  await openApp(page, '?accessCode=CODE-tm-emil');
  await page.getByRole('button', { name: /Selbstreflexion starten/ }).click();
  await expect(page.getByRole('button', { name: /Entwurf speichern/ }).first()).toBeVisible();
  if (process.env.NW_RULES === '1c') {
    await page.waitForTimeout(1500);
    await expect(page.getByTestId('self-agreed-goals')).toHaveCount(0);
  } else {
    await page.getByTestId('self-agreed-goals').getByRole('button', { name: 'Ziele übernehmen' }).click();
    await expect(page.locator('input[type="text"][readonly]').first()).toHaveValue('Wartungsquote 95 %');
  }
  expect(consoleErrors).toEqual([]);
});

test('Schalter aus (Standard): kein „Ziele übernehmen“ im Selbstreflexions-Link', async ({ page }) => {
  await openApp(page, '?accessCode=CODE-tm-emil');
  await page.getByRole('button', { name: /Selbstreflexion starten/ }).click();
  await expect(page.getByRole('button', { name: /Entwurf speichern/ }).first()).toBeVisible();
  await page.waitForTimeout(1200);
  await expect(page.getByTestId('self-agreed-goals')).toHaveCount(0);
});
