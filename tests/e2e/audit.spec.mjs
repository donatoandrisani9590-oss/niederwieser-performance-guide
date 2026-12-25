// Audit 28.11.2026: feste Tests zu den behobenen Befunden (siehe docs/audit/AUDITBERICHT.md).
// Nur Emulator und Testdaten.
import { test, expect, openApp, manualDialogs } from './fixtures.mjs';
import { seed, USERS, YEAR, PREV_YEAR, getDoc, setDoc, patchFields, listDocs, createUser, confirmEmail } from './seed.mjs';

const field = (doc, name) => { const v = doc && doc.fields && doc.fields[name]; return v ? Object.values(v)[0] : undefined; };
const memberRow = (page, name) => page.getByRole('row').filter({ hasText: name });
const nav = (page) => page.getByRole('navigation', { name: 'Hauptnavigation' });
async function loginTeam(page, user, count = '4 Mitarbeiter') {
  await openApp(page);
  await nav(page).getByText('Team-Übersicht', { exact: true }).click();
  await page.locator('input[type="email"]').fill(user.email);
  await page.locator('input[type="password"]').first().fill(user.password);
  await page.locator('form button[type="submit"]').click();
  if (count) await expect(page.getByText(count)).toBeVisible();
  else await expect(page.getByTestId('user-card')).toBeVisible();
}
const plain = (v) => { const [k, x] = Object.entries(v)[0]; return k === 'mapValue' ? Object.fromEntries(Object.entries(x.fields || {}).map(([a, b]) => [a, plain(b)])) : k === 'arrayValue' ? (x.values || []).map(plain) : k === 'nullValue' ? null : k === 'integerValue' || k === 'doubleValue' ? Number(x) : x; };
const docPlain = (d) => Object.fromEntries(Object.entries(d.fields).map(([k, v]) => [k, plain(v)]));
const kind = async (id) => { const d = await getDoc('teamAppraisals/' + id); return [field(d, 'type'), field(d, 'status')].join('/'); };
const acceptDialogs = (page, log) => { page.removeAllListeners('dialog'); page.on('dialog', (d) => { if (log) log.push(d.message()); d.accept().catch(() => {}); }); };
const dismissDialogs = (page, log) => { page.removeAllListeners('dialog'); page.on('dialog', (d) => { if (log) log.push(d.message()); d.dismiss().catch(() => {}); }); };

let ids;
test.beforeEach(async () => { ids = await seed(); });

test('HR-Copilot: „SMART Ziele“ führt in die Team-Übersicht, die offene Beurteilung bleibt eine Beurteilung', async ({ page, consoleErrors }) => {
  await loginTeam(page, USERS.managerA);
  await memberRow(page, 'David Muster').getByRole('button', { name: 'Fortsetzen', exact: true }).first().click();
  await expect(page.getByRole('button', { name: /Entwurf speichern/ }).first()).toBeVisible();
  await page.keyboard.press('Control+j');
  const input = page.locator('input[placeholder*="rag"]').last();
  await input.fill('smart ziele'); await input.press('Enter');
  await expect(page.getByRole('button', { name: 'Zielvereinbarung', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Zur Team-Übersicht' }).last().click();
  await expect(page.getByText('4 Mitarbeiter')).toBeVisible();
  expect(await kind('ap-david-draft')).toBe('review/draft');
  expect(consoleErrors).toEqual([]);
});

test('HR „Im Formular bearbeiten“: nicht für Selbstreflexionen; Zielvereinbarung öffnet den Zielbogen und bleibt Zielvereinbarung', async ({ page }) => {
  await loginTeam(page, USERS.hr, null);
  await nav(page).getByText('HR Dashboard', { exact: true }).click();
  const rows = page.getByRole('row');
  const self = rows.filter({ hasText: 'Clara Beispiel' }).filter({ hasText: /Self|Selbst/ }).first();
  await self.getByRole('button', { name: /Weitere Aktionen/ }).click();
  await expect(page.getByRole('menu')).toBeVisible();
  await expect(page.getByRole('menuitem', { name: /Im Formular bearbeiten/ })).toHaveCount(0);
  await page.keyboard.press('Escape');
  const goals = rows.filter({ hasText: 'David Muster' }).filter({ hasText: /Goals|Ziel/ }).first();
  await goals.getByRole('button', { name: /Weitere Aktionen/ }).click();
  await page.getByRole('menuitem', { name: /Im Formular bearbeiten/ }).click();
  await expect(page.getByText('OEE auf 85 %').or(page.locator('input[value="OEE auf 85 %"]')).first()).toBeAttached();
  const log = []; acceptDialogs(page, log);
  await page.getByRole('button', { name: /Entwurf speichern/ }).first().click();
  await expect.poll(() => kind('ap-david-goals'), { timeout: 10000 }).toBe('goals/draft');
  const d = await getDoc('teamAppraisals/ap-david-goals');
  expect(field(d, 'userId')).toBe(ids.uidA); // Besitzer bleibt die Führungskraft
  expect(log.join(' ')).toContain('Abgeschlossenes Dokument wieder öffnen?');
});

test('Geplanter Termin bleibt stehen, wenn ein Bogen als Entwurf gespeichert wird', async ({ page }) => {
  const future = `${Number(YEAR) + 1}-03-15T13:00:00.000Z`;
  const m = await getDoc('teamMembers/tm-emil');
  await setDoc('teamMembers/tm-emil', { name: 'Emil Probe', position: 'Techniker', department: '', email: 'tm-emil@test.local', userId: ids.uidA, ownerEmail: USERS.managerA.email, accessCode: 'CODE-tm-emil', createdAt: field(m, 'createdAt'), scheduledAt: future, scheduledSource: 'manual' });
  await loginTeam(page, USERS.managerA);
  await memberRow(page, 'Emil Probe').getByRole('button', { name: 'Starten', exact: true }).click();
  await page.getByRole('button', { name: /Entwurf speichern/ }).first().click();
  await expect.poll(async () => (await listDocs('teamAppraisals')).filter((d) => field(d, 'employeeId') === 'tm-emil' && field(d, 'type') === 'review').length, { timeout: 10000 }).toBe(1);
  await page.waitForTimeout(800);
  const after = await getDoc('teamMembers/tm-emil');
  expect(field(after, 'scheduledAt')).toBe(future);
  expect(field(after, 'scheduledSource')).toBe('manual');
});

test('Abgeschlossene Beurteilung: Status im Bogen sichtbar, „Entwurf speichern“ fragt nach und ändert bei „Abbrechen“ nichts', async ({ page }) => {
  await loginTeam(page, USERS.managerA);
  const before = JSON.stringify((await getDoc('teamAppraisals/ap-clara-review')).fields);
  await memberRow(page, 'Clara Beispiel').getByRole('button', { name: 'Öffnen', exact: true }).first().click();
  await expect(page.getByTestId('form-doc-status')).toHaveText('Abgeschlossen');
  const log = []; dismissDialogs(page, log);
  await page.getByRole('button', { name: /Entwurf speichern/ }).first().click();
  await expect.poll(() => log.join(' ')).toContain('Abgeschlossenes Dokument wieder öffnen?');
  await page.waitForTimeout(1000);
  expect(JSON.stringify((await getDoc('teamAppraisals/ap-clara-review')).fields)).toBe(before);
});

test('Beurteilungsbogen zeigt nur die Selbstreflexion des eigenen Beurteilungsjahres', async ({ page }) => {
  await setDoc('teamAppraisals/ap-emil-self-prev', { id: 'ap-emil-self-prev', type: 'self_assessment', status: 'completed', period: PREV_YEAR, employeeId: 'tm-emil', employeeName: 'Emil Probe', userId: ids.uidA,
    isSelfAssessment: true, createdAt: `${PREV_YEAR}-11-10T09:00:00.000Z`, updatedAt: `${PREV_YEAR}-11-10T09:00:00.000Z`, selfCoreScores: { fach: 5, komm: 5, prob: 5, adapt: 5, orga: 5 }, formData: { employee: 'Emil Probe' } });
  await loginTeam(page, USERS.managerA);
  await memberRow(page, 'Emil Probe').getByRole('button', { name: 'Starten', exact: true }).click();
  await expect(page.getByText('Keine Selbstreflexion eingereicht')).toBeVisible();
  await expect(page.getByText(/Selbstreflexion von Emil Probe/)).toHaveCount(0);
  // Clara hat eine Selbstreflexion im laufenden Jahr: die erscheint weiterhin
  await nav(page).getByText('Team-Übersicht', { exact: true }).click();
  await memberRow(page, 'Clara Beispiel').getByRole('button', { name: 'Öffnen', exact: true }).first().click();
  await expect(page.getByText(/Selbstreflexion von Clara Beispiel/).first()).toBeVisible();
});

test('Mitarbeiter anlegen: ungültige E-Mail wird abgelehnt, Doppelte fragen nach, Enter legt an', async ({ page }) => {
  const names = async () => (await listDocs('teamMembers')).map((d) => field(d, 'name')).sort();
  await loginTeam(page, USERS.managerA);
  await page.getByRole('button', { name: 'Mitarbeiter hinzufügen' }).click();
  await page.locator('#add-name').fill('Mail Falsch'); await page.locator('#add-pos').fill('Test'); await page.locator('#add-email').fill('keine-mail');
  await page.getByRole('button', { name: 'Hinzufügen', exact: true }).click();
  await expect(page.getByText('Die E-Mail-Adresse ist nicht gültig')).toBeVisible();
  expect(await names()).not.toContain('Mail Falsch');
  // Duplikat: Rückfrage, „Abbrechen“ legt nichts an
  const log = []; dismissDialogs(page, log);
  await page.locator('#add-name').fill('clara beispiel'); await page.locator('#add-email').fill('');
  await page.getByRole('button', { name: 'Hinzufügen', exact: true }).click();
  await expect.poll(() => log.join(' ')).toContain('Mitarbeiter gibt es schon');
  expect((await names()).filter((n) => /clara beispiel/i.test(n))).toHaveLength(1);
  // Enter im Feld legt an; E-Mail wird klein gespeichert; überlange Eingaben sind begrenzt
  await page.locator('#add-name').fill('Neu ' + 'X'.repeat(200)); await page.locator('#add-pos').fill('Lager'); await page.locator('#add-email').fill('Neu.Person@Test.Local');
  await page.locator('#add-email').press('Enter');
  await expect(page.getByText('5 Mitarbeiter')).toBeVisible();
  await expect.poll(async () => (await listDocs('teamMembers')).some((d) => /^Neu X/.test(field(d, 'name'))), { timeout: 10000 }).toBe(true);
  const neu = (await listDocs('teamMembers')).find((d) => /^Neu X/.test(field(d, 'name')));
  expect(field(neu, 'name').length).toBe(80);
  expect(field(neu, 'email')).toBe('neu.person@test.local');
});

test('Salary Review: „Import aus Reviews“ ergänzt, erfasste Gehälter bleiben erhalten', async ({ page }) => {
  await loginTeam(page, USERS.hr, null);
  await nav(page).getByText('Salary Review', { exact: true }).click();
  await expect(page.getByText('Clara Beispiel').first()).toBeVisible();
  await page.getByRole('button', { name: /Import aus Reviews/ }).click();
  await expect(page.getByText(/Import: \d+ neu/)).toBeVisible();
  await expect.poll(async () => (await getDoc('salaryReviewData/current')).fields.employees.arrayValue.values.length, { timeout: 10000 }).toBeGreaterThan(1);
  const emps = (await getDoc('salaryReviewData/current')).fields.employees.arrayValue.values.map((v) => v.mapValue.fields);
  const clara = emps.filter((e) => e.name.stringValue === 'Clara Beispiel');
  expect(clara).toHaveLength(1); // keine zweite Zeile
  expect(Number(Object.values(clara[0].baseSalary)[0])).toBe(42000);
  expect(Number(Object.values(clara[0].currentBonus)[0])).toBe(1000);
  expect(Number(Object.values(clara[0].increasePercent)[0])).toBe(3);
  // je Person höchstens eine Zeile
  const all = emps.map((e) => e.name.stringValue);
  expect(new Set(all).size).toBe(all.length);
});

test('Seitenleiste: ungespeicherter Bogen fragt vor dem Wechsel, gespeicherter nicht; „Zurück“ führt nie in einen leeren Bogen', async ({ page }) => {
  await loginTeam(page, USERS.managerA);
  await memberRow(page, 'Emil Probe').getByRole('button', { name: 'Starten', exact: true }).click();
  await expect(page.getByRole('button', { name: /Entwurf speichern/ }).first()).toBeVisible();
  await page.locator('main textarea:visible').first().fill('noch nicht gespeichert');
  const log = []; dismissDialogs(page, log);
  await nav(page).getByText('Kompetenzen', { exact: true }).click();
  await expect.poll(() => log.join(' ')).toContain('Formular verlassen?');
  await expect(page.getByRole('button', { name: /Entwurf speichern/ }).first()).toBeVisible(); // geblieben
  // Nach dem Speichern: Wechsel ohne Rückfrage
  await page.getByRole('button', { name: /Entwurf speichern/ }).first().click();
  await expect(page.getByText(/als Entwurf gespeichert/)).toBeVisible();
  log.length = 0;
  await nav(page).getByText('Kompetenzen', { exact: true }).click();
  await expect(page.getByRole('button', { name: /Entwurf speichern/ })).toHaveCount(0);
  expect(log).toEqual([]);
  // „Zurück“ springt nicht in den Bogen zurück, sondern zur Team-Übersicht
  await page.getByRole('navigation', { name: 'Seitennavigation' }).getByRole('button', { name: 'Zurück' }).click();
  await expect(page.getByText('4 Mitarbeiter')).toBeVisible();
});

test('Bogen: nach „Ziele übernehmen“ aus der Selbstreflexion fragt der Wechsel nach, die Unterlage bleibt unverändert', async ({ page }) => {
  // Übernommene Ziele sind eine ungespeicherte Änderung, auch ohne Tastatureingabe (Nachbesserung zu PR 32)
  await loginTeam(page, USERS.managerA);
  const before = JSON.stringify((await getDoc('teamAppraisals/ap-clara-review')).fields);
  await memberRow(page, 'Clara Beispiel').getByRole('button', { name: 'Öffnen', exact: true }).first().click();
  // Rückfrage „Ziele ersetzen“ bestätigen, jede andere Rückfrage (Verlassen) abbrechen
  const log = []; page.removeAllListeners('dialog');
  page.on('dialog', (d) => { log.push(d.message()); (/ERSETZT/.test(d.message()) ? d.accept() : d.dismiss()).catch(() => {}); });
  const banner = page.locator('[data-no-print="true"]').filter({ hasText: 'Ziele aus Selbstreflexion verfügbar' });
  await banner.getByRole('button', { name: 'Ziele übernehmen', exact: true }).click();
  await expect(page.getByText('1 Ziele aus Selbstreflexion übernommen')).toBeVisible();
  await nav(page).getByText('Kompetenzen', { exact: true }).click();
  await expect.poll(() => log.join(' ')).toContain('Formular verlassen?');
  await expect(page.getByRole('button', { name: /Entwurf speichern/ }).first()).toBeVisible(); // geblieben
  await page.waitForTimeout(800);
  expect(JSON.stringify((await getDoc('teamAppraisals/ap-clara-review')).fields)).toBe(before);
});

test('Bogen: nach „Version wiederherstellen“ fragt der Wechsel nach, die Unterlage bleibt unverändert', async ({ page }) => {
  // Eine wiederhergestellte Version ist eine ungespeicherte Änderung (Nachbesserung zu PR 32, zweiter Weg)
  await patchFields('teamAppraisals/ap-clara-review', { versionHistory: [{
    savedAt: `${YEAR}-11-01T09:00:00.000Z`, gpsScore: 3.1, wasScore: 90, wieCoreScore: 3.2,
    goals: [{ id: 1, name: 'Lieferantenbasis erweitern (alt)', weight: 100, achievement: 90 }],
    coreScores: { fach: 3 }, formData: { strengths1: 'Alte Fassung' },
  }] });
  const before = JSON.stringify((await getDoc('teamAppraisals/ap-clara-review')).fields);
  await loginTeam(page, USERS.managerA);
  await memberRow(page, 'Clara Beispiel').getByRole('button', { name: 'Öffnen', exact: true }).first().click();
  const log = []; dismissDialogs(page, log);
  await page.getByRole('button', { name: 'Versionen anzeigen', exact: true }).click();
  await page.getByText('Vorschau', { exact: true }).first().click();
  await page.getByRole('button', { name: 'Diese Version jetzt wiederherstellen' }).click();
  await expect(page.getByText('Version wiederhergestellt!', { exact: false }).first()).toBeVisible();
  await nav(page).getByText('Kompetenzen', { exact: true }).click();
  await expect.poll(() => log.join(' ')).toContain('Formular verlassen?');
  await expect(page.getByRole('button', { name: /Entwurf speichern/ }).first()).toBeVisible(); // geblieben
  await page.waitForTimeout(800);
  expect(JSON.stringify((await getDoc('teamAppraisals/ap-clara-review')).fields)).toBe(before);
});

test('Bogen: nach „Übernehmen“ der Laufbahn-Auswahl fragt der Wechsel nach, die Unterlage bleibt unverändert', async ({ page }) => {
  // Die übernommene Auswahl der Mitarbeiterin ist eine ungespeicherte Änderung (Nachbesserung zu PR 32, dritter Weg)
  await patchFields('teamAppraisals/ap-clara-self', { careerChecks: [true, false, false] });
  const before = JSON.stringify((await getDoc('teamAppraisals/ap-clara-review')).fields);
  await loginTeam(page, USERS.managerA);
  await memberRow(page, 'Clara Beispiel').getByRole('button', { name: 'Öffnen', exact: true }).first().click();
  const log = []; dismissDialogs(page, log);
  const box = page.locator('[data-no-print="true"]').filter({ hasText: 'Auswahl des Mitarbeiters:' }).last();
  await box.getByRole('button', { name: 'Übernehmen', exact: true }).click();
  await nav(page).getByText('Kompetenzen', { exact: true }).click();
  await expect.poll(() => log.join(' ')).toContain('Formular verlassen?');
  await expect(page.getByRole('button', { name: /Entwurf speichern/ }).first()).toBeVisible(); // geblieben
  await page.waitForTimeout(800);
  expect(JSON.stringify((await getDoc('teamAppraisals/ap-clara-review')).fields)).toBe(before);
});

// Zielbogen (Befund der Prüfung vom 07.12.2026): Maßnahmen aus der Beurteilung per Klick übernehmen ist eine
// ungespeicherte Änderung, auch ohne Tastatureingabe. Clara hat noch keine Zielvereinbarung, ihre Beurteilung nennt eine Maßnahme.
const claraGoals = async () => (await listDocs('teamAppraisals')).filter((d) => field(d, 'employeeId') === 'tm-clara' && field(d, 'type') === 'goals').length;
async function openClaraGoals(page) {
  await loginTeam(page, USERS.managerA);
  await memberRow(page, 'Clara Beispiel').getByRole('button', { name: 'Erstellen', exact: true }).first().click();
  await expect(page.getByRole('button', { name: /Entwurf speichern/ }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: /Schulung SAP MM/ })).toBeVisible();
}

test('Zielbogen: nach „+ Maßnahme“ aus der Beurteilung fragt der Wechsel nach, gespeichert wird nichts', async ({ page }) => {
  const before = await claraGoals();
  await openClaraGoals(page);
  const log = []; dismissDialogs(page, log);
  await page.getByRole('button', { name: /Schulung SAP MM/ }).click();
  await nav(page).getByText('Kompetenzen', { exact: true }).click();
  await expect.poll(() => log.join(' ')).toContain('Formular verlassen?');
  await expect(page.getByRole('button', { name: /Entwurf speichern/ }).first()).toBeVisible(); // geblieben
  await page.waitForTimeout(800);
  expect(await claraGoals()).toBe(before);
});

test('Zielbogen: nach „Alle übernehmen“ fragt der Wechsel nach, gespeichert wird nichts', async ({ page }) => {
  const before = await claraGoals();
  await openClaraGoals(page);
  // Rückfrage „Alle … übernehmen?“ bestätigen, jede andere Rückfrage (Verlassen) abbrechen
  const log = []; page.removeAllListeners('dialog');
  page.on('dialog', (d) => { log.push(d.message()); (/als neue Entwicklungsziele übernehmen/.test(d.message()) ? d.accept() : d.dismiss()).catch(() => {}); });
  await page.getByRole('button', { name: 'Alle übernehmen', exact: true }).click();
  await expect.poll(() => log.join(' ')).toContain('als neue Entwicklungsziele übernehmen');
  await nav(page).getByText('Kompetenzen', { exact: true }).click();
  await expect.poll(() => log.join(' ')).toContain('Formular verlassen?');
  await expect(page.getByRole('button', { name: /Entwurf speichern/ }).first()).toBeVisible(); // geblieben
  await page.waitForTimeout(800);
  expect(await claraGoals()).toBe(before);
});

// Löschen und Hinzufügen eines Entwicklungsziels (Lücke aus der Prüfung vom 07.12.2026): ein neuer Zielbogen
// beginnt mit einer leeren Entwicklungsziel-Zeile
const devGoalRows = (page) => page.locator('tr', { has: page.getByPlaceholder('z.B. Projektmanagement-Zertifizierung...') });

test('Zielbogen: nach Löschen eines Entwicklungsziels fragt der Wechsel nach, gespeichert wird nichts', async ({ page }) => {
  const before = await claraGoals();
  await openClaraGoals(page);
  await expect(devGoalRows(page)).toHaveCount(1);
  const log = []; dismissDialogs(page, log);
  // Der Knopf heißt zuerst wie sein Symbol („Löschen“); die Bedienhilfe der App benennt ihn nach 120 ms in „Entfernen“ um
  await devGoalRows(page).first().getByRole('button', { name: /^(Löschen|Entfernen)$/ }).click();
  await expect(devGoalRows(page)).toHaveCount(0);
  await nav(page).getByText('Kompetenzen', { exact: true }).click();
  await expect.poll(() => log.join(' ')).toContain('Formular verlassen?');
  await expect(page.getByRole('button', { name: /Entwurf speichern/ }).first()).toBeVisible(); // geblieben
  await page.waitForTimeout(800);
  expect(await claraGoals()).toBe(before);
});

test('Zielbogen: nach „Entwicklungsziel hinzufügen“ fragt der Wechsel nach, gespeichert wird nichts', async ({ page }) => {
  const before = await claraGoals();
  await openClaraGoals(page);
  const log = []; dismissDialogs(page, log);
  await page.getByRole('button', { name: 'Entwicklungsziel hinzufügen' }).click();
  await expect(devGoalRows(page)).toHaveCount(2);
  await nav(page).getByText('Kompetenzen', { exact: true }).click();
  await expect.poll(() => log.join(' ')).toContain('Formular verlassen?');
  await expect(page.getByRole('button', { name: /Entwurf speichern/ }).first()).toBeVisible(); // geblieben
  await page.waitForTimeout(800);
  expect(await claraGoals()).toBe(before);
});

test('Mitarbeiter-Link: „Zurück“ fragt bei ungespeicherter Eingabe nach', async ({ page }) => {
  await openApp(page, '?accessCode=CODE-tm-emil');
  await page.getByRole('button', { name: /Selbstreflexion starten/ }).click();
  await page.locator('textarea:visible').first().fill('Meine Eingabe');
  const log = []; dismissDialogs(page, log);
  await page.getByRole('button', { name: 'Zurück', exact: true }).first().click();
  await expect.poll(() => log.join(' ')).toContain('Zurück zur Startseite?');
  await expect(page.locator('textarea:visible').first()).toHaveValue('Meine Eingabe');
});

test('HR-Copilot: erklärt das entfernte 9-Box-Grid nicht mehr und zeigt Fettschrift statt Sternchen', async ({ page }) => {
  await loginTeam(page, USERS.managerA);
  await nav(page).getByText('Kalibrierung', { exact: true }).click();
  await page.keyboard.press('Control+j');
  const chat = page.locator('input[placeholder*="rag"]').last();
  await expect(chat).toBeVisible();
  const panel = chat.locator('xpath=ancestor::div[contains(@class,"fixed")][1]');
  await expect(panel).not.toContainText('9-Box');
  await expect(panel).not.toContainText('Quadranten');
  await chat.fill('entwurf abschließen'); await chat.press('Enter');
  await expect(panel).toContainText('Korrekturen bleiben möglich');
  await expect(panel).not.toContainText('**');
});

// ---- zweite Runde (kleinere Befunde ohne Eingriff in den Schutzbereich) ----

test('Letzten Mitarbeiter entfernen: die Zeile verschwindet sofort, ohne Neuladen', async ({ page }) => {
  await loginTeam(page, USERS.managerB, '1 Mitarbeiter');
  page.removeAllListeners('dialog');
  page.on('dialog', (d) => (d.type() === 'prompt' ? d.accept('Frieda Geteilt') : d.accept()).catch(() => {}));
  await memberRow(page, 'Frieda Geteilt').getByRole('button', { name: /Weitere Aktionen/ }).click();
  await Promise.all([page.waitForEvent('download'), page.getByRole('menuitem', { name: 'Entfernen' }).click()]);
  await expect(page.getByText('Frieda Geteilt ist im Papierkorb')).toBeVisible();
  await expect(memberRow(page, 'Frieda Geteilt')).toHaveCount(0);
  expect(await getDoc('teamMembers/tm-frieda')).toBe(null);
});

test('Backup laden: fremde JSON-Datei wird abgelehnt, danach lässt sich eine echte Sicherung laden (auch zweimal dieselbe)', async ({ page }) => {
  await loginTeam(page, USERS.hr, null);
  await nav(page).getByText('HR Dashboard', { exact: true }).click();
  await page.getByRole('tab', { name: 'Backup & Restore' }).click();
  const input = page.locator('input[type="file"][accept=".json"]');
  const file = (name, obj) => ({ name, mimeType: 'application/json', buffer: Buffer.from(typeof obj === 'string' ? obj : JSON.stringify(obj)) });
  await input.setInputFiles(file('sicherung-mitarbeiter.json', { exportedAt: '2026-01-01', member: { name: 'X' }, appraisals: [] }));
  await expect(page.getByText(/keine vollständige Sicherung dieser App/)).toBeVisible();
  await expect(page.getByTestId('restore-compare')).toHaveCount(0);
  await input.setInputFiles(file('kaputt.json', '{ das ist kein json'));
  await expect(page.getByText(/kein gültiges JSON/)).toBeVisible();
  await expect(page.getByTestId('restore-compare')).toHaveCount(0);
  const many = Array.from({ length: 60 }, (_, i) => ({ id: 'bk-' + i, type: 'review', employeeName: i === 57 ? 'Zora Spät' : 'Person ' + i, updatedAt: '2025-01-01T00:00:00.000Z' }));
  const backup = { exportedAt: '2025-01-01T00:00:00.000Z', data: { teamMembers: [], teamAppraisals: many } };
  await input.setInputFiles(file('backup.json', backup));
  await expect(page.getByTestId('restore-compare')).toContainText('60 neu');
  // Eintrag 58 war bisher nicht einzeln erreichbar (nur die ersten 50); jetzt über die Suche
  await expect(page.getByText('Zora Spät')).toHaveCount(0);
  await page.getByRole('searchbox', { name: 'Im Backup nach Namen suchen' }).fill('zora');
  await expect(page.locator('div.px-4.py-2.border-b').filter({ hasText: 'Zora Spät' }).getByRole('button', { name: 'Wiederherstellen' })).toBeVisible();
  // dieselbe Datei erneut wählen funktioniert (Auswahl wird zurückgesetzt)
  await page.getByRole('button', { name: 'Abbrechen', exact: true }).last().click();
  await expect(page.getByTestId('restore-compare')).toHaveCount(0);
  await input.setInputFiles(file('backup.json', backup));
  await expect(page.getByTestId('restore-compare')).toContainText('60 neu');
  expect((await listDocs('teamAppraisals')).some((d) => d.name.includes('bk-'))).toBe(false); // nur Vorschau, nichts geschrieben
});

test('Zielbogen am Handy: Entwicklungsziel hat das Feld „Erfolgskriterium“ und speichert es', async ({ page }) => {
  await loginTeam(page, USERS.managerA);
  await page.getByRole('radio', { name: 'Karten' }).click();
  await page.getByText('→ Erstellen').first().click();
  await expect(page.getByRole('button', { name: /Entwurf speichern/ }).first()).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  const crit = page.getByRole('textbox', { name: 'Erfolgskriterium' }).first();
  await crit.scrollIntoViewIfNeeded();
  await expect(crit).toBeVisible();
  await page.getByPlaceholder('Entwicklungsziel...').first().fill('Audit-Entwicklungsziel');
  await crit.fill('Zertifikat liegt bis Juni vor');
  acceptDialogs(page);
  await page.getByRole('button', { name: /Entwurf speichern/ }).first().click();
  await expect.poll(async () => (await listDocs('teamAppraisals')).some((d) => JSON.stringify(d.fields).includes('Zertifikat liegt bis Juni vor') && field(d, 'type') === 'goals'), { timeout: 10000 }).toBe(true);
});

test('Link kopieren: meldet einen Fehler, wenn die Zwischenablage nicht erreichbar ist', async ({ page }) => {
  await loginTeam(page, USERS.managerA);
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('gesperrt')) } });
    document.execCommand = () => false;
  });
  await memberRow(page, 'Clara Beispiel').getByRole('button', { name: /Weitere Aktionen/ }).click();
  await page.getByRole('menuitem', { name: 'Selbstreflexion-Link kopieren' }).click();
  await expect(page.getByText(/Kopieren hat nicht geklappt/)).toBeVisible();
  await expect(page.getByText('Link kopiert!')).toHaveCount(0);
});

test('Salary Review: „Zugriff entfernen“ fragt nach; „Abbrechen“ lässt den Zugriff bestehen', async ({ page }) => {
  await loginTeam(page, USERS.hr, null);
  await nav(page).getByText('Salary Review', { exact: true }).click();
  await page.getByText(/Zugriffsmanagement/).click();
  const log = []; dismissDialogs(page, log);
  await page.getByRole('button', { name: 'Zugriff entfernen: test.fk.anna@niederwiesergroup.com' }).click();
  await expect.poll(() => log.join(' ')).toContain('Zugriff entfernen?');
  expect(await getDoc('salaryReviewAccess/test_fk_anna_niederwiesergroup_com')).not.toBe(null);
  acceptDialogs(page, log);
  await page.getByRole('button', { name: 'Zugriff entfernen: test.fk.anna@niederwiesergroup.com' }).click();
  await expect(page.getByText('Zugriff entfernt.')).toBeVisible();
  await expect.poll(async () => (await getDoc('salaryReviewAccess/test_fk_anna_niederwiesergroup_com')) === null, { timeout: 10000 }).toBe(true);
});

test('Englisch: Dashboard-Grundlagen und Mitarbeiter-Link zeigen keinen italienischen Text', async ({ page }) => {
  const italian = /\b(della|punteggio|collaboratore|responsabile|colloquio|autovalutazione|Raggiungimento|Cosa ti aspetta|Sono aperto)\b/i;
  await openApp(page);
  const seg = page.getByRole('radiogroup', { name: 'Select Language' }).first();
  if (await seg.isVisible().catch(() => false)) await seg.getByRole('radio', { name: 'EN' }).click();
  else { await page.locator('button[aria-label^="Sprache"]').first().click(); await page.getByRole('menuitemradio', { name: /English/ }).click(); }
  for (const d of await page.locator('main details:not([open]) > summary').all()) await d.click({ timeout: 1500 }).catch(() => {});
  await expect(page.locator('main')).toContainText('The final GPS score is converted into a 5-level rating');
  expect((await page.locator('main').innerText()).split('\n').filter((l) => italian.test(l))).toEqual([]);
  await openApp(page, '?accessCode=CODE-tm-emil');
  await expect(page.getByText(/Emil/).first()).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'EN', exact: true }).click();
  await expect(page.getByText('What to expect')).toBeVisible();
  expect((await page.locator('body').innerText()).split('\n').filter((l) => italian.test(l))).toEqual([]);
});

test('Registrierung: alle Felder haben einen Namen für Screenreader', async ({ page }) => {
  await openApp(page);
  await nav(page).getByText('Team-Übersicht', { exact: true }).click();
  await page.getByRole('tab', { name: 'Registrieren' }).click();
  const unnamed = await page.locator('form input').evaluateAll((els) => els.filter((e) => !(e.getAttribute('aria-label') || (e.labels && e.labels.length))).map((e) => e.type + ':' + e.placeholder));
  expect(unnamed).toEqual([]);
});

// ---- Paket 1 (Freigabe 28.11.2026): Selbstreflexion absichern ----
const selfDocs = async (employeeId) => (await listDocs('teamAppraisals')).filter((d) => field(d, 'employeeId') === employeeId && /^self/.test(field(d, 'type')));
const formText = (d, key) => d.fields.formData?.mapValue?.fields?.[key]?.stringValue;

test('Abgeschickte Selbstreflexion bleibt abgeschickt: kein Auto-Save, kein „Entwurf speichern“, Änderungen nur durch erneutes Abschicken', async ({ page }) => {
  const before = await getDoc('teamAppraisals/ap-clara-self');
  await openApp(page, '?accessCode=TESTCODE-0001');
  await page.getByRole('button', { name: /Selbstreflexion starten/ }).click();
  await expect(page.getByTestId('self-submitted-note')).toContainText('Abgeschickt am');
  await expect(page.getByRole('button', { name: /Entwurf speichern/ })).toHaveCount(0);
  await page.locator('main textarea:visible, textarea:visible').first().fill('Nachtrag nach dem Abschicken');
  await page.waitForTimeout(13000); // länger als der Auto-Save-Takt
  const mid = await getDoc('teamAppraisals/ap-clara-self');
  expect(field(mid, 'status')).toBe('completed');
  expect(JSON.stringify(mid.fields)).toBe(JSON.stringify(before.fields)); // nichts still überschrieben
  acceptDialogs(page);
  await page.getByRole('button', { name: 'Änderungen abschicken' }).first().click();
  await expect.poll(async () => JSON.stringify((await getDoc('teamAppraisals/ap-clara-self')).fields).includes('Nachtrag nach dem Abschicken'), { timeout: 10000 }).toBe(true);
  const after = await getDoc('teamAppraisals/ap-clara-self');
  expect(field(after, 'status')).toBe('completed');
  expect(field(after, 'submittedAt') > field(before, 'submittedAt')).toBe(true);
  expect(field(after, 'createdAt')).toBe(field(before, 'createdAt'));
  expect(await selfDocs('tm-clara')).toHaveLength(1);
});

test('Mitarbeiter-Link öffnet nie die Selbstreflexion des Vorjahres; die alte bleibt unverändert, die neue ist ein eigenes Dokument', async ({ page }) => {
  await setDoc('teamAppraisals/ap-emil-self-alt', { id: 'ap-emil-self-alt', type: 'self_assessment', status: 'completed', period: YEAR, employeeId: 'tm-emil', employeeName: 'Emil Probe', userId: ids.uidA,
    isSelfAssessment: true, createdAt: `${YEAR}-02-10T09:00:00.000Z`, updatedAt: `${YEAR}-02-10T09:00:00.000Z`, submittedAt: `${YEAR}-02-10T09:00:00.000Z`, formData: { employee: 'Emil Probe', strengths1: 'VORJAHR-INHALT' } });
  const old = JSON.stringify((await getDoc('teamAppraisals/ap-emil-self-alt')).fields);
  await openApp(page, '?accessCode=CODE-tm-emil');
  await page.getByRole('button', { name: /Selbstreflexion starten/ }).click();
  await expect(page.getByRole('button', { name: 'Selbstreflexion abschicken' }).first()).toBeVisible();
  await expect(page.getByTestId('self-submitted-note')).toHaveCount(0);
  expect(await page.evaluate(() => [...document.querySelectorAll('textarea, input')].some((t) => t.value.includes('VORJAHR-INHALT')))).toBe(false);
  await page.locator('textarea:visible').first().fill('Neuer Zyklus');
  acceptDialogs(page);
  await page.getByRole('button', { name: 'Selbstreflexion abschicken' }).first().click();
  await expect.poll(async () => (await selfDocs('tm-emil')).length, { timeout: 10000 }).toBe(2);
  expect(JSON.stringify((await getDoc('teamAppraisals/ap-emil-self-alt')).fields)).toBe(old);
  const neu = (await selfDocs('tm-emil')).find((d) => !d.name.endsWith('ap-emil-self-alt'));
  expect(field(neu, 'status')).toBe('completed');
  expect(typeof field(neu, 'submittedAt')).toBe('string');
});

test('Entwurf des laufenden Zyklus wird gefunden, auch wenn ein anderes Kalenderjahr gespeichert ist; das gespeicherte Jahr bleibt', async ({ page }) => {
  await setDoc('teamAppraisals/ap-emil-self-zyklus', { id: 'ap-emil-self-zyklus', type: 'self_assessment', status: 'draft', period: PREV_YEAR, employeeId: 'tm-emil', employeeName: 'Emil Probe', userId: ids.uidA,
    isSelfAssessment: true, createdAt: `${YEAR}-07-15T09:00:00.000Z`, updatedAt: `${YEAR}-07-15T09:00:00.000Z`, formData: { employee: 'Emil Probe', strengths1: 'ENTWURF-AUS-DEM-ZYKLUS' } });
  await openApp(page, '?accessCode=CODE-tm-emil');
  await page.getByRole('button', { name: /Selbstreflexion starten/ }).click();
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('textarea, input')].some((t) => t.value.includes('ENTWURF-AUS-DEM-ZYKLUS')))).toBe(true);
  await page.locator('textarea:visible').last().fill('weitergeschrieben');
  await page.getByRole('button', { name: /Entwurf speichern/ }).first().click();
  await expect.poll(async () => JSON.stringify((await getDoc('teamAppraisals/ap-emil-self-zyklus')).fields).includes('weitergeschrieben'), { timeout: 10000 }).toBe(true);
  const d = await getDoc('teamAppraisals/ap-emil-self-zyklus');
  expect(field(d, 'period')).toBe(PREV_YEAR); // gespeichertes Jahr nicht umgeschrieben
  expect(field(d, 'status')).toBe('draft');
  expect(await selfDocs('tm-emil')).toHaveLength(1); // kein zweites Dokument
});

test('Auto-Save greift rund 10 Sekunden nach der Eingabe; Auto-Save und Klick legen zusammen nur ein Dokument an', async ({ page }) => {
  await openApp(page, '?accessCode=CODE-tm-emil');
  await page.getByRole('button', { name: /Selbstreflexion starten/ }).click();
  await expect(page.getByRole('button', { name: /Entwurf speichern/ }).first()).toBeVisible();
  expect(await selfDocs('tm-emil')).toHaveLength(0);
  await page.locator('textarea:visible').first().fill('Auto-Save-Probe');
  await expect.poll(async () => (await selfDocs('tm-emil')).some((d) => JSON.stringify(d.fields).includes('Auto-Save-Probe')), { timeout: 16000, intervals: [1000] }).toBe(true);
  expect(field((await selfDocs('tm-emil'))[0], 'status')).toBe('draft');
  // weitertippen und genau im Auto-Save-Fenster von Hand speichern
  await page.locator('textarea:visible').first().fill('Auto-Save-Probe und mehr');
  await page.waitForTimeout(9700);
  await page.getByRole('button', { name: /Entwurf speichern/ }).first().click();
  await expect.poll(async () => (await selfDocs('tm-emil')).some((d) => JSON.stringify(d.fields).includes('Auto-Save-Probe und mehr')), { timeout: 10000 }).toBe(true);
  await page.waitForTimeout(1500);
  expect(await selfDocs('tm-emil')).toHaveLength(1);
});

test('Selbstreflexion lässt sich offline nicht laden: Hinweis statt leerem Bogen, „Erneut laden“ holt den Stand', async ({ page, context }) => {
  await openApp(page, '?accessCode=TESTCODE-0001');
  await expect(page.getByRole('button', { name: /Selbstreflexion starten/ })).toBeVisible();
  await context.setOffline(true);
  await page.getByRole('button', { name: /Selbstreflexion starten/ }).click();
  await expect(page.getByTestId('self-load-error')).toBeVisible({ timeout: 30000 });
  await expect(page.getByRole('button', { name: /Entwurf speichern|abschicken/ })).toHaveCount(0);
  await context.setOffline(false);
  await page.getByRole('button', { name: 'Erneut laden' }).click();
  await expect(page.getByTestId('self-submitted-note')).toBeVisible({ timeout: 30000 });
  expect(await selfDocs('tm-clara')).toHaveLength(1);
});

// ---- Paket 2 (Freigabe 28.11.2026): Eingaben und Umrechnung ----

test('Umrechnung lückenlos: 110,5 % ist Stufe 3, 130,5 % Stufe 4, 89,5 % Stufe 2; ganze Zahlen wie bisher', async ({ page }) => {
  test.setTimeout(120000);
  await loginTeam(page, USERS.managerA);
  await memberRow(page, 'David Muster').getByRole('button', { name: 'Fortsetzen', exact: true }).first().click();
  await expect(page.getByRole('button', { name: /Entwurf speichern/ }).first()).toBeVisible();
  const ach = page.locator('input[type="number"][max="300"]:visible').first();
  await expect(ach).toBeVisible();
  const was = async () => Number(Object.values((await getDoc('teamAppraisals/ap-david-draft')).fields.wasScore)[0]);
  const stored = async () => Number(Object.values((await getDoc('teamAppraisals/ap-david-draft')).fields.goals.arrayValue.values[0].mapValue.fields.achievement)[0]);
  for (const [value, level] of [['110.5', 3], ['130.5', 4], ['89.5', 2], ['69.9', 1], ['110', 3], ['111', 4], ['130', 4], ['131', 5], ['90', 3], ['89', 2], ['70', 2], ['69', 1]]) {
    await ach.fill(value);
    await page.getByRole('button', { name: /Entwurf speichern/ }).first().click();
    await expect.poll(stored, { timeout: 10000 }).toBe(Number(value));
    expect(await was(), `Zielerreichung ${value} %`).toBe(level);
  }
});

test('Zahlenfelder im Bogen: Zielerreichung höchstens 300 %, Gewichtung 0 bis 100 %, mit Hinweis', async ({ page }) => {
  await loginTeam(page, USERS.managerA);
  await memberRow(page, 'David Muster').getByRole('button', { name: 'Fortsetzen', exact: true }).first().click();
  const ach = page.locator('input[type="number"][max="300"]:visible').first();
  const weight = page.locator('input[type="number"][max="100"]:visible').first();
  await ach.fill('99999');
  await expect(ach).toHaveValue('300');
  await expect(page.getByText('Zielerreichung: erlaubt sind 0 bis 300 %.')).toBeVisible();
  await weight.fill('-50');
  await expect(weight).toHaveValue('0');
  await weight.fill('250');
  await expect(weight).toHaveValue('100');
  await expect(page.getByText('Gewichtung: erlaubt sind 0 bis 100 %.').first()).toBeVisible();
});

test('Bonusfeld: „1500,50“ wird 1.500 € (eingefügt und getippt), nicht 150.050 €', async ({ page }) => {
  await loginTeam(page, USERS.managerA);
  await memberRow(page, 'David Muster').getByRole('button', { name: 'Fortsetzen', exact: true }).first().click();
  const bonus = page.locator('input[inputmode="numeric"]:visible').first();
  await bonus.scrollIntoViewIfNeeded();
  await bonus.fill('1500,50');
  await expect(bonus).toHaveValue('1.500');
  await bonus.fill('2.500,00');
  await expect(bonus).toHaveValue('2.500');
  await bonus.fill('');
  await bonus.pressSequentially('1500,50');
  await expect(bonus).toHaveValue('1.500');
  await expect(page.getByText('Bitte ganze Euro eingeben (ohne Cent).').first()).toBeVisible();
  await bonus.press('Backspace'); // „1.50“ bleibt 150, der Punkt ist Tausenderzeichen
  await expect(bonus).toHaveValue('150');
});

test('Selbstreflexion: unberührte Platzhalter-Ziele zählen nicht (GPS = Kompetenzen, nicht 2,00)', async ({ page }) => {
  await openApp(page, '?accessCode=CODE-tm-emil');
  await page.getByRole('button', { name: /Selbstreflexion starten/ }).click();
  await page.locator('textarea:visible').first().fill('nur Kompetenzen bewertet');
  await page.getByRole('button', { name: /Entwurf speichern/ }).first().click();
  await expect.poll(async () => (await selfDocs('tm-emil')).length, { timeout: 10000 }).toBe(1);
  const d = (await selfDocs('tm-emil'))[0];
  const num = (k) => Number(Object.values(d.fields[k])[0]);
  expect(num('wasScore')).toBe(0);
  expect(num('finalGPS')).toBe(num('wieCoreScore'));
  expect(num('finalGPS')).toBeGreaterThan(2);
});

test('„Selbstreflexion ansehen“: 0 % und 100 % ergeben WAS 2,00 (vorher 40,00), Stufe 5 erst ab 131 %', async ({ page }) => {
  const d = await getDoc('teamAppraisals/ap-clara-self');
  const base = docPlain(d);
  await setDoc('teamAppraisals/ap-clara-self', { ...base, noGoalsMode: false, goals: [{ id: 1, name: 'Erstes Ziel', weight: 50, achievement: 0 }, { id: 2, name: 'Zweites Ziel', weight: 50, achievement: 100 }, { id: 3, name: '', weight: 0, achievement: 0 }] });
  await loginTeam(page, USERS.managerA);
  await page.getByRole('radio', { name: 'Karten' }).click();
  await page.getByText('Digital ansehen').first().click();
  const tile = page.locator('div').filter({ hasText: /^WAS \(50%\)/ }).last();
  await expect(tile).toContainText('2.00');
  await expect(page.getByText('40.00')).toHaveCount(0);
  await setDoc('teamAppraisals/ap-clara-self', { ...base, noGoalsMode: false, goals: [{ id: 1, name: 'Einziges Ziel', weight: 100, achievement: 130 }] });
  await page.reload();
  await expect(page.getByTestId('user-card')).toBeVisible({ timeout: 15000 });
  await nav(page).getByText('Team-Übersicht', { exact: true }).click();
  await page.getByRole('radio', { name: 'Karten' }).click();
  await page.getByText('Digital ansehen').first().click();
  await expect(page.locator('div').filter({ hasText: /^WAS \(50%\)/ }).last()).toContainText('4.00');
});

test('Zielbogen am Desktop zeigt die Summe der Gewichtungen', async ({ page }) => {
  await loginTeam(page, USERS.managerA);
  await page.getByRole('radio', { name: 'Karten' }).click();
  await page.getByText('→ Erstellen').first().click();
  await expect(page.getByTestId('goal-weight-sum')).toBeVisible();
  await expect(page.getByTestId('goal-weight-sum')).toContainText(/Summe der Gewichtungen: \d/);
});

// ---- Paket 3 (Freigabe 28.11.2026): HR-Daten absichern ----
const readDownload = async (download) => { const fs = await import('node:fs/promises'); return fs.readFile(await download.path(), 'utf8'); };

test('HR löscht eine Unterlage: sie kommt in den Papierkorb und lässt sich unverändert wiederherstellen', async ({ page }) => {
  const before = JSON.stringify((await getDoc('teamAppraisals/ap-clara-review')).fields);
  await loginTeam(page, USERS.hr, null);
  await nav(page).getByText('HR Dashboard', { exact: true }).click();
  const row = page.getByRole('row').filter({ hasText: 'Clara Beispiel' }).filter({ hasText: /Review|Beurteilung/ }).first();
  await row.getByRole('button', { name: /Weitere Aktionen/ }).click();
  await page.getByRole('menuitem', { name: 'Löschen' }).click();
  await expect(page.getByText('Die Unterlage kommt in den Papierkorb. Dort kannst du sie wiederherstellen.')).toBeVisible();
  await page.getByRole('button', { name: 'In den Papierkorb' }).click();
  await expect(page.getByText('Die Unterlage ist im Papierkorb.')).toBeVisible();
  await expect.poll(async () => (await getDoc('teamAppraisals/ap-clara-review')) === null, { timeout: 10000 }).toBe(true);
  const trash = (await listDocs('trash')).filter((d) => field(d, 'kind') === 'appraisal');
  expect(trash).toHaveLength(1);
  expect(field(trash[0], 'status')).toBe('complete');
  await page.getByRole('tab', { name: 'Papierkorb' }).click();
  const trow = page.getByTestId('hr-trash-table').getByRole('row').filter({ hasText: 'Clara Beispiel' });
  await expect(trow).toContainText('Einzelne Unterlage: Beurteilung');
  acceptDialogs(page);
  await trow.getByRole('button', { name: 'Wiederherstellen' }).click();
  await expect(page.getByText('Unterlage wiederhergestellt.')).toBeVisible();
  await expect.poll(async () => { const d = await getDoc('teamAppraisals/ap-clara-review'); return d ? JSON.stringify(d.fields) : null; }, { timeout: 10000 }).toBe(before);
  await expect(trow).toContainText('Wiederhergestellt');
});

test('Salary Review: hat inzwischen jemand anderes gespeichert, wird nachgefragt; „Aktuellen Stand laden“ überschreibt nichts', async ({ page }) => {
  await loginTeam(page, USERS.hr, null);
  await nav(page).getByText('Salary Review', { exact: true }).click();
  await expect(page.getByText('Clara Beispiel').first()).toBeVisible();
  // jemand anderes speichert in der Zwischenzeit
  const other = { ...docPlain(await getDoc('salaryReviewData/current')), budget: 77777, lastModifiedBy: 'kollegin@test.local', lastModifiedAt: '2030-01-01T10:00:00.000Z' };
  await setDoc('salaryReviewData/current', other);
  const log = []; dismissDialogs(page, log);
  await page.getByRole('button', { name: /Import aus Reviews/ }).click();
  await expect.poll(() => log.join(' '), { timeout: 10000 }).toContain('Die Gehaltsdaten wurden inzwischen geändert');
  await expect(page.getByText('Aktueller Stand neu geladen.')).toBeVisible();
  const after = docPlain(await getDoc('salaryReviewData/current'));
  expect(after.budget).toBe(77777);
  expect(after.lastModifiedBy).toBe('kollegin@test.local');
  expect(JSON.stringify(after.employees)).toBe(JSON.stringify(other.employees));
});

test('Termin löschen lässt „Gespräch geführt“ stehen (Altdaten ohne Jahresangabe)', async ({ page }) => {
  const m = docPlain(await getDoc('teamMembers/tm-david'));
  await setDoc('teamMembers/tm-david', { ...m, meetingDone: true, meetingDoneAt: `${PREV_YEAR}-11-20T10:00:00.000Z`, scheduledAt: `${YEAR}-12-10T09:00:00.000Z`, scheduledSource: 'manual', scheduledByName: 'Anna Testleiterin' });
  await loginTeam(page, USERS.managerA);
  await memberRow(page, 'David Muster').getByRole('button', { name: 'Ändern', exact: true }).click();
  acceptDialogs(page);
  await page.locator('div.fixed.inset-0').getByRole('button', { name: 'Löschen', exact: true }).click();
  await expect.poll(async () => docPlain(await getDoc('teamMembers/tm-david')).scheduledAt, { timeout: 10000 }).toBe(null);
  const after = docPlain(await getDoc('teamMembers/tm-david'));
  expect(after.meetingDone).toBe(true);
  expect(after.meetingDoneAt).toBe(`${PREV_YEAR}-11-20T10:00:00.000Z`);
});

test('„GPS für alle neu berechnen“: nur Beurteilungen, WAS auf der Skala 1–5; Selbstreflexionen bleiben unberührt', async ({ page }) => {
  await setDoc('teamAppraisals/ap-emil-review-alt', { id: 'ap-emil-review-alt', type: 'review', status: 'completed', period: YEAR, employeeId: 'tm-emil', employeeName: 'Emil Probe', userId: ids.uidA, managerId: ids.uidA,
    createdAt: `${YEAR}-11-02T09:00:00.000Z`, updatedAt: `${YEAR}-11-02T09:00:00.000Z`, gpsScore: 0, wasScore: 3, coreScores: { fach: 4, komm: 4, prob: 4, adapt: 4, orga: 4 }, leaderScores: {}, goals: [], formData: { employee: 'Emil Probe', strengths1: '=1+1' } });
  const selfBefore = JSON.stringify((await getDoc('teamAppraisals/ap-david-self-draft')).fields);
  const goalsBefore = JSON.stringify((await getDoc('teamAppraisals/ap-david-goals')).fields);
  await loginTeam(page, USERS.hr, null);
  await nav(page).getByText('HR Dashboard', { exact: true }).click();
  await page.getByRole('button', { name: 'GPS für alle neu berechnen' }).click();
  await expect(page.getByText(/GPS-Neuberechnung: \d+ aktualisiert/)).toBeVisible();
  const d = docPlain(await getDoc('teamAppraisals/ap-emil-review-alt'));
  expect(d.gpsScore).toBe(3.5); // 3 × 0,5 + 4 × 0,5 (vorher 2,5: WAS 3 wurde als 3 % gelesen)
  expect(JSON.stringify((await getDoc('teamAppraisals/ap-david-self-draft')).fields)).toBe(selfBefore);
  expect(JSON.stringify((await getDoc('teamAppraisals/ap-david-goals')).fields)).toBe(goalsBefore);
});

test('Excel-Export: Dezimalkomma, Formeln entschärft, Werte der Selbstreflexion gefüllt', async ({ page }) => {
  await setDoc('teamAppraisals/ap-emil-review-alt', { id: 'ap-emil-review-alt', type: 'review', status: 'completed', period: YEAR, employeeId: 'tm-emil', employeeName: 'Emil Probe', userId: ids.uidA, managerId: ids.uidA,
    createdAt: `${YEAR}-11-02T09:00:00.000Z`, updatedAt: `${YEAR}-11-02T09:00:00.000Z`, gpsScore: 3.456, wasScore: 3, wieCoreScore: 4, coreScores: { fach: 4, komm: 4, prob: 4, adapt: 4, orga: 4 }, leaderScores: {}, goals: [],
    formData: { employee: 'Emil Probe', strengths1: '=1+1', strengths2: '@SUM(A1)' } });
  await loginTeam(page, USERS.hr, null);
  await nav(page).getByText('HR Dashboard', { exact: true }).click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Excel Export/ }).click()]);
  const csv = await readDownload(download);
  const line = csv.split('\n').find((l) => l.startsWith('Emil Probe') && l.includes("'=1+1"));
  expect(line, 'Zeile der neuen Beurteilung').toBeTruthy();
  expect(line).toContain(";3,46;"); // Dezimalkomma, zwei Stellen
  expect(line).toContain("'@SUM(A1)");
  expect(csv).not.toMatch(/;=1\+1/);
  const self = csv.split('\n').find((l) => l.startsWith('Clara Beispiel') && /Selbstreflexion/.test(l));
  expect(self.split(';').slice(9, 14).filter((x) => x !== '').length, 'Kompetenzwerte der Selbstreflexion').toBeGreaterThan(0);
});

test('Vollständiges Backup enthält auch Konten, Gehalts-Verlauf, Protokoll und Papierkorb und lässt sich wieder laden', async ({ page }) => {
  await loginTeam(page, USERS.hr, null);
  await nav(page).getByText('HR Dashboard', { exact: true }).click();
  await page.getByRole('tab', { name: 'Backup & Restore' }).click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Vollständiges Backup erstellen' }).click()]);
  const backup = JSON.parse(await readDownload(download));
  expect(backup.formatVersion).toBe(2);
  expect(backup.incomplete).toEqual([]);
  for (const key of ['teamAppraisals', 'teamMembers', 'salaryReviewData', 'salaryReviewAccess', 'registeredUsers', 'salaryReviewHistory', 'auditLog', 'trash']) expect(Array.isArray(backup.data[key]), key).toBe(true);
  expect(backup.data.registeredUsers.length).toBe(3);
  expect(backup.data.teamAppraisals.length).toBe((await listDocs('teamAppraisals')).length);
  // weiterhin als Sicherung ladbar
  await page.locator('input[type="file"][accept=".json"]').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
  await expect(page.getByTestId('restore-compare')).toContainText('0 neu');
});

// ---- Paket 4 und X1 (Freigabe 28.11.2026): Anmeldung, Browser-Daten, Konten nur mit Firmen-Adresse ----
const AUTH_EMU = 'http://127.0.0.1:9099';
const oobCodes = async () => ((await (await fetch(`${AUTH_EMU}/emulator/v1/projects/demo-nw-test/oobCodes`, { headers: { Authorization: 'Bearer owner' } })).json()).oobCodes || []);
const authAccounts = async () => ((await (await fetch(`${AUTH_EMU}/identitytoolkit.googleapis.com/v1/projects/demo-nw-test/accounts:query`, { method: 'POST', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: '{}' })).json()).userInfo || []);
const openLogin = async (page) => { await openApp(page); await nav(page).getByText('Team-Übersicht', { exact: true }).click(); };
const signIn = async (page, email, password = 'Test-1234') => {
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').first().fill(password);
  await page.locator('form button[type="submit"]').click();
};

test('Registrieren geht nur mit Firmen-Adresse; mit fremder Adresse entsteht kein Konto', async ({ page }) => {
  await openLogin(page);
  await page.getByRole('tab', { name: 'Registrieren' }).click();
  await page.locator('input[type="email"]').fill('irgendwer@example.org');
  await page.locator('input[type="text"]').first().fill('Irgend Wer');
  await page.locator('input[type="password"]').nth(0).fill('Test-1234');
  await page.locator('input[type="password"]').nth(1).fill('Test-1234');
  await page.locator('form button[type="submit"]').click();
  await expect(page.getByRole('alert')).toContainText('nur mit deiner Firmen-Adresse (@niederwiesergroup.com)');
  expect((await authAccounts()).some((u) => u.email === 'irgendwer@example.org')).toBe(false);
});

test('Bestehendes Konto ohne Firmen-Adresse: Sperrseite mit Erklärung statt Team-Daten', async ({ page }) => {
  await createUser({ email: 'privat@example.org', password: 'Test-1234', name: 'Privat Adresse' });
  await openLogin(page);
  await signIn(page, 'privat@example.org');
  const gate = page.getByTestId('account-gate-domain');
  await expect(gate).toBeVisible({ timeout: 15000 });
  await expect(gate).toContainText('Dieses Konto ist nicht freigeschaltet');
  await expect(gate).toContainText('privat@example.org');
  // Satz korrigiert (Freigabe des Auftraggebers vom 07.12.2026): In der App kann HR ein Konto ohne Firmen-Adresse
  // nicht freigeben. Eine Ausnahme gibt es nur über einen Eintrag in allowedAccounts (legt HR in der Firebase-Konsole
  // an), und die wirkt erst ab Regel-Stufe 1c. Der Weg steht einmal im Absatz davor, der zweite Absatz beruhigt nur noch.
  await expect(gate).toContainText('Bitte melde dich mit deiner Firmen-Adresse an oder wende dich an HR.');
  await expect(gate).toContainText('Deine Daten sind nicht verloren.');
  await expect(gate).not.toContainText('Sobald HR dein Konto freigibt');
  await expect(page.getByRole('navigation', { name: 'Hauptnavigation' })).toHaveCount(0);
  await gate.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page.getByTestId('account-gate-domain')).toHaveCount(0);
  await expect(page.getByText('Als Führungskraft anmelden').first()).toBeVisible();
});

test('Bestandskonto mit unbestätigter Firmen-Adresse arbeitet weiter und bestätigt über den Hinweis', async ({ page }) => {
  test.skip(process.env.NW_RULES === '1c', 'Unter Stufe 1c gibt es keine unbestätigten Konten mit Zugriff');
  await createUser({ email: 'test.unbestaetigt@niederwiesergroup.com', password: 'Test-1234', name: 'Uwe Unbestätigt', verified: false });
  await openLogin(page);
  await signIn(page, 'test.unbestaetigt@niederwiesergroup.com');
  await expect(page.getByText('Noch keine Mitarbeiter')).toBeVisible({ timeout: 15000 }); // nicht gesperrt
  const hint = page.getByTestId('verify-hint');
  await expect(hint).toContainText('Bitte bestätige einmalig deine E-Mail-Adresse');
  await hint.getByRole('button', { name: 'Bestätigungs-Mail senden' }).click();
  await expect(page.getByText(/Bestätigungs-Mail an test\.unbestaetigt@niederwiesergroup\.com gesendet/)).toBeVisible();
  await confirmEmail('test.unbestaetigt@niederwiesergroup.com');
  await hint.getByRole('button', { name: 'Ich habe bestätigt' }).click();
  await expect(page.getByText('E-Mail-Adresse bestätigt.')).toBeVisible();
  await expect(page.getByTestId('verify-hint')).toHaveCount(0);
});

test('Passwort vergessen: verlangt die Adresse, schickt den Link und verrät nicht, ob es das Konto gibt', async ({ page }) => {
  await openLogin(page);
  await page.getByRole('button', { name: 'Passwort vergessen?' }).click();
  await expect(page.getByRole('alert')).toContainText('Trage oben deine E-Mail-Adresse ein');
  const resets = async () => (await oobCodes()).filter((c) => c.requestType === 'PASSWORD_RESET' && c.email === USERS.managerA.email).length;
  const resetsBefore = await resets(); // der Emulator behält Links aus früheren Läufen
  await page.locator('input[type="email"]').fill(USERS.managerA.email);
  await page.getByRole('button', { name: 'Passwort vergessen?' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'ist jetzt eine E-Mail mit einem Link unterwegs' })).toBeVisible();
  await expect.poll(resets, { timeout: 10000 }).toBe(resetsBefore + 1);
  await page.locator('input[type="email"]').fill('gibt.es.nicht@niederwiesergroup.com');
  await page.getByRole('button', { name: 'Passwort vergessen?' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Falls es zu gibt.es.nicht@niederwiesergroup.com ein Konto gibt' })).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('Abmelden räumt gemerkte Bögen und Zwischenspeicher aus dem Browser', async ({ page }) => {
  await loginTeam(page, USERS.managerA);
  await memberRow(page, 'David Muster').getByRole('button', { name: 'Fortsetzen', exact: true }).first().click();
  await expect(page.getByRole('button', { name: /Entwurf speichern/ }).first()).toBeVisible();
  await page.evaluate(() => { localStorage.setItem('nw_view_self_assessment', '{"probe":1}'); localStorage.setItem('nw_team_appraisals_cache', '[{"probe":1}]'); });
  expect(await page.evaluate(() => localStorage.getItem('nw_current_employee'))).toContain('David Muster');
  await nav(page).getByText('Team-Übersicht', { exact: true }).click();
  await page.getByTestId('user-card').click();
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page.getByTestId('user-card')).toHaveCount(0);
  const left = await page.evaluate(() => ['nw_current_employee', 'nw_view_self_assessment', 'nw_team_appraisals_cache', 'nw_return_to_appraisal', 'nw_hr_edit_appraisal_id'].filter((k) => localStorage.getItem(k) !== null));
  expect(left).toEqual([]);
});

test('Angemeldete Führungskraft öffnet einen Mitarbeiter-Link: ihre Anmeldung bleibt bestehen', async ({ page }) => {
  await loginTeam(page, USERS.managerA);
  await page.goto(page.url().split('?')[0] + '?accessCode=CODE-tm-emil');
  await expect(page.getByText(/Emil/).first()).toBeVisible({ timeout: 15000 });
  const who = await page.evaluate(() => { const u = firebase.auth().currentUser; return u ? [u.email, u.isAnonymous] : null; });
  expect(who).toEqual([USERS.managerA.email, false]);
  await page.goto(page.url().split('?')[0]);
  await expect(page.getByTestId('user-card')).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId('user-card')).toContainText('Anna Testleiterin');
});
