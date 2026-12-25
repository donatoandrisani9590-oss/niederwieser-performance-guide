// Klick-Prüfung 19.12.2026: Knöpfe tun, was ihre Beschriftung verspricht. Je behobenem Fund ein Test.
import { test, expect, seed, USERS, nav, login, patchDoc, readDoc, erstAbStufe2 } from './helpers.mjs';
import { PREV_YEAR, createUser, listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });

// K1: Solange eine Sammel-Aktion läuft, ist „Abbrechen“ gesperrt wie X und Escape. Vorher schloss es nur das Fenster,
// die Schleife lief unsichtbar weiter (hier: Konten wurden trotzdem angelegt).
test('K1: „Abbrechen“ ist gesperrt, solange „Konten anlegen“ läuft; danach geht es wieder', async ({ page, guard }) => {
  await patchDoc('teamMembers/tm-clara', { email: 'c.beispiel@niederwiesergroup.com' });
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await page.getByTestId('hr-tools').getByRole('link', { name: 'Zugänge vorbereiten' }).click();
  await page.getByTestId('access-bulk').getByRole('button', { name: /Kont(o|en) anlegen/ }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Abbrechen' })).toBeEnabled();
  let release; const held = new Promise((r) => { release = r; });
  await page.route('**/accounts:signUp**', async (route) => { await held; await route.continue(); });
  await dialog.getByRole('button', { name: /Kont(o|en) anlegen/ }).click();
  await expect(dialog.getByRole('button', { name: 'Abbrechen' })).toBeDisabled();
  await expect(dialog.getByRole('button', { name: 'Schließen' })).toBeDisabled();
  release();
  await expect(page.getByRole('status').filter({ hasText: 'angelegt' })).toBeVisible({ timeout: 20000 });
  await expect(dialog).toHaveCount(0);
  await page.unroute('**/accounts:signUp**');
  expect(guard.errors).toEqual([]);
});

// K2: Abgeschlossene Beurteilung im Lesemodus: Im Kommentar-Dialog lässt sich der Stufen-Vorschlag wählen.
// Vorher erbte der Dialog die Sperre des Bogens; die Stufen-Knöpfe taten nichts.
test.describe('K2 Lesemodus', () => {
  test.use({ readMode: 'keep' });
  test('K2: Kommentar an einer abgeschlossenen Beurteilung: Stufe vorschlagen geht, der Bogen bleibt gesperrt', async ({ page, guard }) => {
    erstAbStufe2('Kommentare zur Beurteilung');
    await patchDoc('teamAppraisals/ap-david-draft', { status: 'completed' });
    await login(page, USERS.managerA);
    await page.goto('/team');
    await page.getByTestId('team-table').locator('tr[data-member="tm-david"]').getByRole('link', { name: /^Beurteilung: David Muster/ }).click();
    await expect(page.getByTestId('form-edit')).toBeVisible({ timeout: 15000 });
    await page.locator('[data-testid="comment-mark"][data-anchor="core:komm"]').click();
    const dlg = page.getByTestId('comments-dialog');
    const two = dlg.getByTestId('comment-new').getByRole('button', { name: /: 2$/ }).first();
    await two.click();
    await expect(two).toHaveAttribute('aria-pressed', 'true');
    await expect(two).not.toHaveAttribute('aria-disabled', 'true');
    await page.getByRole('dialog').getByRole('button', { name: 'Schließen' }).last().click();
    // der Bogen selbst ist weiter nur zum Lesen
    await expect(page.getByTestId('form-edit')).toBeVisible();
    expect(guard.errors).toEqual([]);
  });
});

// K3: Ungespeicherte Eingaben: Ein Klick auf eine Mitteilung der Glocke fragt erst nach, wie Menü und Suche.
test('K3: Glocke: Mitteilung bei ungespeichertem Bogen fragt erst „Bogen schließen?“', async ({ page, guard }) => {
  await page.addInitScript(() => { try { window.sessionStorage.setItem('nw_web_glocke', '1'); } catch { /* ohne */ } });
  await login(page, USERS.managerA);
  await page.goto('/team');
  await page.getByTestId('team-table').locator('tr[data-member="tm-david"]').getByRole('link', { name: /^Beurteilung: David Muster/ }).click();
  await expect(page.getByTestId('sec-comps')).toBeVisible({ timeout: 15000 });
  const url = page.url();
  await page.getByRole('textbox').filter({ visible: true }).first().fill('ungespeicherter Text');
  await page.getByTestId('bell').filter({ visible: true }).click();
  const item = page.getByTestId('bell-panel').locator('li[data-notice] a').first();
  await expect(item).toBeVisible({ timeout: 15000 });
  await item.click();
  await expect(page.getByRole('dialog').filter({ hasText: 'Bogen schließen' })).toBeVisible();
  expect(page.url()).toBe(url);
  expect(guard.errors).toEqual([]);
});

// K4: Lässt sich die eigene Selbstreflexion nicht laden, führt der Knopf zurück nach „Mein Bereich“, nicht ins Team.
test('K4: Selbstreflexion lädt nicht: Knopf „Zurück zu „Mein Bereich““ führt nach /ich', async ({ page }) => {
  await login(page, USERS.managerA);
  await page.route('**/127.0.0.1:8080/**', (r) => r.abort());
  await page.goto('/ich/selbstreflexion');
  const notice = page.getByTestId('form-notice');
  await expect(notice).toBeVisible({ timeout: 40000 });
  await page.unroute('**/127.0.0.1:8080/**');
  await notice.getByRole('button', { name: 'Zurück zu „Mein Bereich“' }).click();
  await expect(page).toHaveURL(/\/ich$/);
});

// K5: Gehaltsrunde, Rückfrage „inzwischen geändert“: Während „Meine Fassung speichern“ läuft, sind Abbrechen, X und
// Escape gesperrt. Vorher konnte man währenddessen „Aktuellen Stand laden“: der Server hielt danach die eigene Fassung,
// der Bildschirm zeigte die andere.
test('K5: Gehalt-Rückfrage: „Abbrechen“ gesperrt, solange „Meine Fassung speichern“ läuft', async ({ page }) => {
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'Gehaltsrunde', exact: true }).click();
  await expect(page.getByTestId('salary-table')).toBeVisible({ timeout: 15000 });
  await patchDoc('salaryReviewData/current', { lastModifiedBy: 'kollegin@test.local', lastModifiedAt: '2031-01-01T10:00:00.000Z' });
  await page.getByTestId('salary-table').locator('tr[data-row="1"]').getByLabel('Erhöhung % für Clara Beispiel').fill('4');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Die Gehaltsdaten wurden inzwischen geändert', { timeout: 10000 });
  let hold = true;
  await page.route('**/127.0.0.1:8080/**', async (r) => { while (hold) await new Promise((x) => setTimeout(x, 100)); await r.continue().catch(() => {}); });
  await dialog.getByRole('button', { name: 'Meine Fassung speichern' }).click();
  await expect(dialog.getByRole('button', { name: 'Aktuellen Stand laden' })).toBeDisabled();
  hold = false;
  await page.unroute('**/127.0.0.1:8080/**');
  await expect(dialog).toBeHidden({ timeout: 15000 });
});

// K6: „Gelesen und besprochen“ ist gesperrt, solange die Bestätigung gespeichert wird. Vorher schrieb ein Doppelklick
// zweimal (mit späterem Zeitpunkt) und meldete zweimal Erfolg.
test('K6: „Gelesen und besprochen“: während des Speicherns gesperrt', async ({ page }) => {
  const DAVID = { email: 'test.d.muster@niederwiesergroup.com', password: 'Test-1234', name: 'David Muster' };
  await createUser({ ...DAVID, verified: true });
  await patchDoc('teamMembers/tm-david', { email: DAVID.email });
  const live = await readDoc('teamAppraisals/ap-david-review-legacy');
  const shared = { ...live }; delete shared.versionHistory;
  await patchDoc('teamAppraisals/ap-david-review-legacy', { sharedWithEmployee: true, sharedWithEmployeeAt: `${PREV_YEAR}-12-03T10:00:00.000Z`, sharedEmployeeEmail: DAVID.email, sharedSnapshot: shared });
  await login(page, DAVID);
  await nav(page).getByRole('link', { name: 'Mein Bereich' }).click();
  await expect(page.getByTestId('my-area')).toBeVisible({ timeout: 15000 });
  await page.getByTestId('year-bar').getByRole('button', { name: PREV_YEAR, exact: true }).click();
  await page.getByTestId('my-year-' + PREV_YEAR).getByTestId('row-review').getByRole('button', { name: 'Beurteilung: Ansehen' }).click();
  const ack = page.getByTestId('reader-shared').getByRole('button', { name: 'Gelesen und besprochen' });
  let hold = true;
  await page.route('**/127.0.0.1:8080/**', async (r) => { while (hold) await new Promise((x) => setTimeout(x, 100)); await r.continue().catch(() => {}); });
  await ack.click();
  await expect(ack).toBeDisabled();
  hold = false;
  await page.unroute('**/127.0.0.1:8080/**');
  await expect(page.getByTestId('reader-shared')).toContainText('Gelesen und besprochen am', { timeout: 15000 });
});

// K7: Das × neben einer geteilten Adresse beendet nur dieses Teilen. Das Fenster bleibt offen und zeigt die Liste ohne
// die Adresse; vorher schloss sich das ganze Fenster „Mit Führungskraft teilen“.
test('K7: Teilen mit einer Führungskraft beenden: Fenster bleibt offen, Adresse verschwindet aus der Liste', async ({ page }) => {
  await patchDoc('teamMembers/tm-emil', { sharedWith: [USERS.managerB.email, 'zweite.fk@niederwiesergroup.com'] });
  await login(page, USERS.managerA);
  await page.goto('/team');
  await page.getByTestId('team-table').locator('tr[data-member="tm-emil"]').getByRole('button', { name: /^Aktionen für Emil Probe/ }).click();
  await page.getByRole('menuitem', { name: 'Mit Führungskraft teilen' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: `Teilen mit ${USERS.managerB.email} beenden` }).click();
  await expect(page.getByRole('status').filter({ hasText: `Teilen mit ${USERS.managerB.email} beendet` })).toBeVisible();
  await expect(dialog.getByRole('button', { name: `Teilen mit ${USERS.managerB.email} beenden` })).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'Teilen mit zweite.fk@niederwiesergroup.com beenden' })).toBeVisible();
  await expect.poll(async () => (await readDoc('teamMembers/tm-emil')).sharedWith).toEqual(['zweite.fk@niederwiesergroup.com']);
});

// K8: Läuft beim Klick auf „Jetzt abschicken“ gerade das automatische Speichern, ging der Klick still verloren (Fenster zu,
// nichts abgeschickt, keine Meldung). Jetzt wartet der Knopf sichtbar, bis das Speichern fertig ist; dann geht es.
test('K8: Selbstreflexion: „Jetzt abschicken“ wartet sichtbar auf das automatische Speichern', async ({ page }) => {
  const EMIL = { email: 'test.e.probe@niederwiesergroup.com', password: 'Test-1234', name: 'Emil Probe' };
  await createUser({ ...EMIL, verified: true });
  await patchDoc('teamMembers/tm-emil', { email: EMIL.email });
  const selfIds = async () => (await listDocs('teamAppraisals')).filter((d) => /^self/.test(d.fields.type?.stringValue || '')).map((d) => d.name.split('/').pop());
  const before = await selfIds();
  await page.clock.install();
  await login(page, EMIL);
  await nav(page).getByRole('link', { name: 'Mein Bereich' }).click();
  await page.getByTestId('my-next').getByRole('link', { name: 'Selbstreflexion starten' }).click();
  await expect(page.getByTestId('sec-about')).toBeVisible({ timeout: 15000 });
  await page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ }).fill('Anlagen im Griff');
  await page.getByRole('button', { name: 'Abschicken' }).click();
  const send = page.getByRole('dialog', { name: 'Selbstreflexion abschicken?' }).getByRole('button', { name: 'Jetzt abschicken' });
  await expect(send).toBeVisible();
  let hold = true;
  await page.route('**/127.0.0.1:8080/**', async (r) => { while (hold) await new Promise((x) => setTimeout(x, 100)); await r.continue().catch(() => {}); });
  await page.clock.fastForward(31_000); // das automatische Speichern beginnt und hängt
  await expect(send).toBeDisabled();
  hold = false;
  await page.unroute('**/127.0.0.1:8080/**');
  await expect(page.getByTestId('self-state')).toContainText('Automatisch gespeichert um', { timeout: 15000 });
  await expect(send).toBeEnabled();
  await send.click();
  await expect(page).toHaveURL(/\/ich$/, { timeout: 15000 });
  const created = (await selfIds()).filter((id) => !before.includes(id));
  expect(created).toHaveLength(1);
  expect((await readDoc('teamAppraisals/' + created[0])).status).toBe('completed');
});

// K9 (Entscheidung vom 20.12.2026): Selbstreflexion: Wer etwas getippt hat und „PDF / Drucken“ klickt, bekommt das PDF.
// Der Knopf speichert vorher als Entwurf (wie das automatische Speichern). Vorher kam nur „Bitte zuerst speichern“.
test('K9: Selbstreflexion: „PDF / Drucken“ nach dem Tippen speichert den Entwurf und öffnet das PDF', async ({ page, guard }) => {
  const EMIL = { email: 'test.e.probe@niederwiesergroup.com', password: 'Test-1234', name: 'Emil Probe' };
  await createUser({ ...EMIL, verified: true });
  await patchDoc('teamMembers/tm-emil', { email: EMIL.email });
  const selfIds = async () => (await listDocs('teamAppraisals')).filter((d) => /^self/.test(d.fields.type?.stringValue || '')).map((d) => d.name.split('/').pop());
  const before = await selfIds();
  await login(page, EMIL);
  await nav(page).getByRole('link', { name: 'Mein Bereich' }).click();
  await page.getByTestId('my-next').getByRole('link', { name: 'Selbstreflexion starten' }).click();
  const field = page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ });
  await expect(field).toBeVisible({ timeout: 15000 });
  await field.fill('Steht sofort im PDF');
  await page.getByTestId('form-pdf').click();
  const reader = page.getByTestId('doc-reader');
  await expect(reader).toBeVisible({ timeout: 15000 });
  await expect(reader).toContainText('Steht sofort im PDF');
  const created = (await selfIds()).filter((id) => !before.includes(id));
  expect(created).toHaveLength(1);
  const doc = await readDoc('teamAppraisals/' + created[0]);
  expect(doc.status).toBe('draft');
  expect(doc.formData.strengths1).toBe('Steht sofort im PDF');
  // zurück in den Bogen: Text steht da, nichts ungespeichert; ein zweites Mal tippen und drucken legt keine zweite Unterlage an
  await reader.getByRole('button', { name: 'Zurück' }).click();
  await expect(field).toHaveValue('Steht sofort im PDF');
  await field.fill('Zweiter Stand');
  await page.getByTestId('form-pdf').click();
  await expect(page.getByTestId('doc-reader')).toContainText('Zweiter Stand', { timeout: 15000 });
  expect((await selfIds()).filter((id) => !before.includes(id))).toEqual(created);
  expect((await readDoc('teamAppraisals/' + created[0])).formData.strengths1).toBe('Zweiter Stand');
  expect(guard.errors).toEqual([]);
});

// K10 (Entscheidung vom 20.12.2026): Gehaltsrunde, Rückfrage „inzwischen geändert“: X, Escape und „Aktuellen Stand laden“
// verwerfen die eigenen Eingaben erst nach einer Rückfrage. Vorher waren sie ohne Nachfrage weg.
test('K10: Gehalt-Rückfrage: eigene Eingaben werden erst nach Nachfrage verworfen', async ({ page }) => {
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'Gehaltsrunde', exact: true }).click();
  await expect(page.getByTestId('salary-table')).toBeVisible({ timeout: 15000 });
  await patchDoc('salaryReviewData/current', { budget: 77777, lastModifiedBy: 'kollegin@test.local', lastModifiedAt: '2031-01-01T10:00:00.000Z' });
  const other = await readDoc('salaryReviewData/current');
  const inc = page.getByTestId('salary-table').locator('tr[data-row="1"]').getByLabel('Erhöhung % für Clara Beispiel');
  await inc.fill('9');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Die Gehaltsdaten wurden inzwischen geändert', { timeout: 10000 });
  // Escape: erst die Frage, eigene Eingabe bleibt. Das Fenster hört auf die Tastatur, sobald der Fokus darin liegt
  await expect(dialog.locator(':focus')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(dialog).toContainText('Deine Eingaben gehen verloren');
  await expect(inc).toHaveValue('9');
  await dialog.getByRole('button', { name: 'Zurück' }).click();
  await expect(dialog).toContainText('Die Gehaltsdaten wurden inzwischen geändert');
  // „Aktuellen Stand laden“: ebenfalls erst die Frage, dann verwerfen
  await dialog.getByRole('button', { name: 'Aktuellen Stand laden' }).click();
  await expect(dialog).toContainText('Deine Eingaben gehen verloren');
  await expect(inc).toHaveValue('9');
  await dialog.getByRole('button', { name: 'Verwerfen und laden' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByLabel('Budget in €')).toHaveValue('77777');
  await expect(inc).toHaveValue('3');
  expect(await readDoc('salaryReviewData/current')).toEqual(other);
});

// K11 (Entscheidung vom 20.12.2026): „Alle übernehmen“ übernimmt nur Maßnahmen, die noch nicht als Entwicklungsziel
// dastehen. Vorher fügte jeder Klick alle Maßnahmen noch einmal hinzu.
test('K11: Zielvereinbarung: „Alle übernehmen“ zweimal geklickt legt keine doppelten Entwicklungsziele an', async ({ page }) => {
  await login(page, USERS.managerA);
  await page.goto(`/team/ziele?m=tm-clara&jahr=${String(Number(PREV_YEAR) + 2)}`);
  const box = page.getByTestId('take-measures');
  await expect(box).toContainText('Schulung SAP MM', { timeout: 15000 });
  await box.getByRole('button', { name: 'Alle übernehmen' }).click();
  await expect(page.getByRole('status').filter({ hasText: '1 Maßnahme übernommen' })).toBeVisible();
  await box.getByRole('button', { name: 'Alle übernehmen' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Alle Maßnahmen sind schon übernommen' })).toBeVisible();
  const dev = page.getByTestId('sec-dev');
  // Angepasst (21.12.2026): Das Entwicklungsziel ist jetzt ein mitwachsendes Textfeld
  const names = await dev.getByLabel('Entwicklungsziel', { exact: true }).evaluateAll((els) => els.map((e) => e.value).filter((v) => v === 'Schulung SAP MM'));
  expect(names).toHaveLength(1);
});

// K12 (Entscheidung vom 20.12.2026): Gehaltsrunde, „Zugriff vergeben“: Wer eine Adresse eintippt, die schon Zugriff hat,
// bekommt einen Hinweis, und der Knopf heißt „Überschreiben“. Vorher wurde die Rolle der Person still überschrieben.
test('K12: Zugriff vergeben: vorhandene Adresse von Hand eingegeben, Hinweis und „Überschreiben“', async ({ page }) => {
  const id = 'salaryReviewAccess/' + USERS.managerA.email.replace(/[.@]/g, '_');
  const before = await readDoc(id);
  expect(before).not.toBeNull();
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'Gehaltsrunde', exact: true }).click();
  await expect(page.getByTestId('salary-table')).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'Person einladen' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('oder E-Mail-Adresse eingeben').fill(USERS.managerA.email.toUpperCase());
  await expect(dialog.getByTestId('invite-existing')).toContainText('hat schon Zugriff');
  await expect(dialog.getByRole('button', { name: 'Einladen', exact: true })).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'Überschreiben', exact: true })).toBeEnabled();
  await dialog.getByRole('button', { name: 'Abbrechen' }).click();
  expect(await readDoc(id)).toEqual(before);
  // neue Adresse: kein Hinweis, Knopf „Einladen“
  await page.getByRole('button', { name: 'Person einladen' }).click();
  await dialog.getByLabel('oder E-Mail-Adresse eingeben').fill('neu.person@niederwiesergroup.com');
  await expect(dialog.getByTestId('invite-existing')).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'Einladen', exact: true })).toBeEnabled();
});

// K13 (Entscheidung vom 20.12.2026): Selbstreflexion, Schalter „Für dieses Jahr wurden keine Ziele vereinbart“: Sind schon
// Ziele eingetragen, wird vor dem Entfernen gefragt. Vorher waren sie sofort weg.
test('K13: Selbstreflexion: „keine Ziele vereinbart“ fragt, bevor eingetragene Ziele entfernt werden', async ({ page }) => {
  const EMIL = { email: 'test.e.probe@niederwiesergroup.com', password: 'Test-1234', name: 'Emil Probe' };
  await createUser({ ...EMIL, verified: true });
  await patchDoc('teamMembers/tm-emil', { email: EMIL.email });
  await login(page, EMIL);
  await nav(page).getByRole('link', { name: 'Mein Bereich' }).click();
  await page.getByTestId('my-next').getByRole('link', { name: 'Selbstreflexion starten' }).click();
  const sec = page.getByTestId('sec-goals');
  await expect(sec).toBeVisible({ timeout: 15000 });
  const goal = sec.getByLabel('Ziel', { exact: true }).first();
  await goal.fill('Rüstzeiten senken');
  // Zustand am Eingabefeld prüfen, geklickt wird wie ein Mensch auf den sichtbaren Text des Schalters
  const sw = sec.getByRole('checkbox', { name: 'Für dieses Jahr wurden keine Ziele vereinbart' });
  const label = sec.getByText('Für dieses Jahr wurden keine Ziele vereinbart', { exact: true });
  await label.click();
  const ask = page.getByRole('dialog', { name: 'Eingetragene Ziele entfernen?' });
  await expect(ask).toBeVisible();
  await ask.getByRole('button', { name: 'Abbrechen' }).click();
  await expect(ask).toBeHidden();
  await expect(goal).toHaveValue('Rüstzeiten senken');
  await expect(sw).not.toBeChecked();
  await label.click();
  await page.getByRole('dialog', { name: 'Eingetragene Ziele entfernen?' }).getByRole('button', { name: 'Ziele entfernen' }).click();
  await expect(sw).toBeChecked();
  await expect(sec.getByLabel('Ziel', { exact: true })).toHaveCount(0);
  // ohne eingetragene Ziele: keine Rückfrage
  await label.click();
  await expect(sw).not.toBeChecked();
  await label.click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(sw).toBeChecked();
});

// K14 (Entscheidung vom 20.12.2026): Gehaltsrunde, Eingabe und gleich (unter 2 Sekunden) über das Menü weg. Vorher wurde
// beim Verlassen still gespeichert und ein Konflikt verschluckt (die Eingabe war verloren). Jetzt: ohne Konflikt wird
// gespeichert und gewechselt, mit Konflikt bleibt die Seite und zeigt die Konflikt-Frage.
test('K14: Gehaltsrunde gleich nach der Eingabe verlassen: speichert, bei Konflikt bleibt die Seite mit der Frage', async ({ page }) => {
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'Gehaltsrunde', exact: true }).click();
  await expect(page.getByTestId('salary-table')).toBeVisible({ timeout: 15000 });
  const inc = page.getByTestId('salary-table').locator('tr[data-row="1"]').getByLabel('Erhöhung % für Clara Beispiel');
  // Ohne Konflikt: sofort weg, gespeichert ist trotzdem
  await inc.fill('7');
  await nav(page).getByRole('link', { name: 'Start', exact: true }).click();
  await expect(page).not.toHaveURL(/gehalt/, { timeout: 10000 });
  await expect.poll(async () => JSON.stringify((await readDoc('salaryReviewData/current'))?.employees || [])).toContain('"increasePercent":7');
  // Mit Konflikt: Seite bleibt, Frage erscheint, Eingabe bleibt stehen
  await nav(page).getByRole('link', { name: 'Gehaltsrunde', exact: true }).click();
  await expect(page.getByTestId('salary-table')).toBeVisible({ timeout: 15000 });
  await patchDoc('salaryReviewData/current', { lastModifiedBy: 'kollegin@test.local', lastModifiedAt: '2031-01-01T10:00:00.000Z' });
  const url = page.url();
  await inc.fill('8');
  await nav(page).getByRole('link', { name: 'Start', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Die Gehaltsdaten wurden inzwischen geändert', { timeout: 10000 });
  expect(page.url()).toBe(url);
  await expect(inc).toHaveValue('8');
});
