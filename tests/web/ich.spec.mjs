// Neue App, Etappe 1: Mein Bereich (nur lesen). Dieselben Grenzen wie in der bisherigen App:
// nur Eigenes, Beurteilungen nur in der freigegebenen Fassung, Entwürfe der Führungskraft nie.
import { test, expect, seed, USERS, nav, login, axe } from './helpers.mjs';
import { YEAR, PREV_YEAR, getDoc, setDoc, listDocs, createUser, confirmEmail } from '../e2e/seed.mjs';

const field = (doc, name) => { const v = doc && doc.fields && doc.fields[name]; return v ? Object.values(v)[0] : undefined; };
const plain = (v) => { const [k, x] = Object.entries(v)[0]; return k === 'mapValue' ? Object.fromEntries(Object.entries(x.fields || {}).map(([a, b]) => [a, plain(b)])) : k === 'arrayValue' ? (x.values || []).map(plain) : k === 'nullValue' ? null : k === 'integerValue' || k === 'doubleValue' ? Number(x) : x; };
const docPlain = (d) => Object.fromEntries(Object.entries(d.fields).map(([k, v]) => [k, plain(v)]));
const patch = async (path, changes) => setDoc(path, { ...docPlain(await getDoc(path)), ...changes });
const snapshot = async () => JSON.stringify([await listDocs('teamMembers'), await listDocs('teamAppraisals')]);
const DAVID = { id: 'tm-david', email: 'test.d.muster@niederwiesergroup.com', password: 'Test-1234', name: 'David Muster' };
async function account(p, opts = {}) {
  await createUser({ email: p.email, password: p.password, name: p.name, verified: opts.verified !== false });
  await patch('teamMembers/' + p.id, { email: p.email });
}
async function openMe(page, user) {
  await login(page, user);
  await nav(page).getByRole('link', { name: 'Mein Bereich' }).click();
  await expect(page).toHaveURL(/\/ich$/);
  await expect(page.getByTestId('my-area')).toBeVisible({ timeout: 15000 });
}
const year = (page, y) => page.getByTestId('my-year-' + y);
// Gezeigt wird ein Geschäftsjahr zur Zeit (Wunsch vom 30.11.2026); die Jahres-Leiste wechselt es
const bar = (page) => page.getByTestId('year-bar');
const pick = (page, y) => bar(page).getByRole('button', { name: y, exact: true }).click();

test.beforeEach(async () => { await seed(); });

test('Eigene Ziele und eigener Entwurf sichtbar; Entwurf der Beurteilung und nicht Freigegebenes unsichtbar; nichts wird geschrieben', async ({ page, guard }) => {
  await account(DAVID);
  const before = await snapshot();
  await openMe(page, DAVID);
  await expect(page).toHaveTitle('Mein Bereich · Performance Manager · Niederwieser');
  await expect(nav(page).getByRole('link')).toHaveText(['Start', 'Mein Bereich', 'Wissen']); // ohne Team kein Menüpunkt „Mein Team“
  const cur = year(page, YEAR);
  await expect(cur).toContainText('Laufendes Jahr');
  await expect(cur.getByTestId('row-goals')).toContainText('2 Ziele');
  await cur.getByTestId('goals-toggle').click();
  await expect(cur.getByTestId('row-goals').getByRole('listitem')).toHaveText([/OEE auf 85 %\s*Gewichtung: 50 %/, /Team-Schulungen\s*Gewichtung: 50 %/]);
  await expect(cur.getByTestId('row-self')).toContainText('Entwurf, zuletzt gespeichert am');
  // UX-Auftrag vom 03.12.2026, Punkt 12: „Weiter ausfüllen“ steht nur noch einmal, oben im Kasten „Nächster Schritt“
  // (vorher zusätzlich in der Zeile). Aus der Lese-Ansicht führt weiterhin ein Knopf zurück in den Bogen.
  await expect(cur.getByTestId('row-self-edit')).toHaveCount(0);
  await expect(page.getByTestId('my-next').getByRole('link', { name: 'Weiter ausfüllen' })).toHaveAttribute('href', /\/ich\/selbstreflexion\/?$/);
  await expect(page.getByTestId('my-next')).toContainText('Erst mit dem Abschicken sieht deine Führungskraft sie als eingegangen.');
  // Die Beurteilung steht als Entwurf in der Datenbank: Die Person sieht nur „Noch nicht freigegeben“, nie „Entwurf“
  await expect(cur.getByTestId('row-review')).toContainText('Noch nicht freigegeben');
  await expect(cur.getByTestId('row-review')).not.toContainText(/Entwurf|GPS/);
  // Die abgeschlossene, aber nicht freigegebene Vorjahres-Beurteilung erscheint gar nicht
  // (das Vorjahr steht deshalb auch nicht in der Jahres-Leiste; vorgewählt und markiert ist das laufende Jahr)
  await expect(bar(page).getByRole('group', { name: 'Geschäftsjahr' }).getByRole('button', { pressed: true })).toHaveText(YEAR);
  await expect(bar(page).getByRole('button', { name: PREV_YEAR, exact: true })).toHaveCount(0);
  await expect(page.getByTestId('year-bar-hint')).toContainText(`${YEAR} ist das laufende Geschäftsjahr.`);
  await expect(year(page, PREV_YEAR)).toHaveCount(0);
  await expect(page.getByTestId('my-area')).not.toContainText(/Clara|Emil|Frieda/);
  expect(await axe(page)).toEqual([]);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('Freigegebene Beurteilung: gezeigt wird die freigegebene Fassung, nicht der spätere Arbeitsstand', async ({ page }) => {
  await account(DAVID);
  const live = docPlain(await getDoc('teamAppraisals/ap-david-review-legacy'));
  const shared = { ...live }; delete shared.versionHistory;
  // nach der Freigabe arbeitet die Führungskraft weiter: Der Arbeitsstand hat einen anderen GPS
  await setDoc('teamAppraisals/ap-david-review-legacy', { ...live, gpsScore: 1.2, finalGPS: 1.2, sharedWithEmployee: true,
    sharedWithEmployeeAt: `${YEAR}-02-03T10:00:00.000Z`, sharedEmployeeEmail: DAVID.email, sharedSnapshot: shared });
  await openMe(page, DAVID);
  // im Januar geführt, mit dem Kalenderjahr gespeichert: steht beim Vorjahr
  await expect(year(page, YEAR).getByTestId('row-review')).toContainText('Noch nicht freigegeben');
  await pick(page, PREV_YEAR);
  await expect(page.getByTestId('year-bar-hint')).toContainText(`${PREV_YEAR} ist ein abgelaufenes Geschäftsjahr.`);
  await expect(year(page, YEAR)).toHaveCount(0); // ein Jahr zur Zeit
  const prev = year(page, PREV_YEAR);
  await expect(prev.getByTestId('row-review')).toContainText(`Freigegeben am 03.02.${YEAR}`);
  await expect(prev.getByTestId('row-review')).toContainText('GPS 3,40');
  await expect(prev.getByTestId('row-review')).not.toContainText('1,2');
  // Pfeil „Nächstes Jahr“ führt zurück zum laufenden
  await bar(page).getByRole('button', { name: 'Nächstes Jahr' }).click();
  await expect(year(page, YEAR).getByTestId('row-review')).toContainText('Noch nicht freigegeben');
});

test('Startseite: die eigene Selbstreflexion steht unter „Jetzt dran“ und öffnet direkt den Bogen; abgeschickt verschwindet sie', async ({ page }) => {
  await account(DAVID);
  await login(page, DAVID);
  const now = page.getByTestId('now-list').getByRole('listitem');
  await expect(now).toHaveCount(1);
  await expect(now.first()).toContainText('Als Entwurf gespeichert, noch nicht abgeschickt');
  await now.first().getByRole('link').click();
  // Angepasst (03.12.2026, Auftrag des Auftraggebers): Der Eintrag öffnet direkt den Bogen, ohne Umweg über Mein Bereich
  await expect(page).toHaveURL(/\/ich\/selbstreflexion/);
  await expect(page.getByTestId('sec-about')).toBeVisible({ timeout: 20000 });
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);
  // Clara hat ihre Selbstreflexion abgeschickt: nichts mehr zu tun
  const CLARA = { id: 'tm-clara', email: 'test.c.beispiel@niederwiesergroup.com', password: 'Test-1234', name: 'Clara Beispiel' };
  await account(CLARA);
  await login(page, CLARA);
  await expect(page.getByText('Im Moment ist nichts zu tun.').filter({ visible: true })).toHaveCount(1);
});

test('Unbestätigte Adresse: klarer Hinweis, keine Unterlagen aus dem Mitarbeiter-Eintrag', async ({ page }) => {
  test.skip(!!process.env.NW_RULES, 'Ab Stufe 1c gibt es keine unbestätigten Konten mit Zugriff; die App zeigt dann die Seite zur Bestätigung');
  await account(DAVID, { verified: false });
  await openMe(page, DAVID);
  await expect(page.getByRole('status').filter({ hasText: 'Deine E-Mail-Adresse ist noch nicht bestätigt' })).toBeVisible();
  // Der Hinweis sagt, was fehlt, und bietet die Bestätigung gleich an
  await expect(page.getByTestId('my-area')).toContainText('vereinbarte Ziele und freigegebene Beurteilungen');
  await page.getByTestId('verify-action').getByRole('button', { name: 'Bestätigungs-Mail senden' }).click();
  await expect(page.getByTestId('verify-action').getByRole('status')).toContainText('Bestätigungs-Mail an ' + DAVID.email + ' gesendet.');
  await page.getByTestId('verify-action').getByRole('button', { name: 'Ich habe bestätigt' }).click();
  await expect(page.getByTestId('verify-action').getByRole('alert')).toContainText('noch nicht bestätigt');
  // Die Zeilen behaupten nicht, es gäbe nichts (so sah es der Auftraggeber am 30.11.2026): Sie sagen, wann es sichtbar wird
  await expect(year(page, YEAR).getByTestId('row-goals')).toHaveText(/Wird sichtbar, sobald du deine E-Mail-Adresse bestätigt hast\./);
  await expect(year(page, YEAR).getByTestId('row-goals')).not.toContainText('Noch keine Zielvereinbarung');
  await expect(year(page, YEAR).getByTestId('row-self')).toContainText('Noch nicht begonnen');
  // Nach der Bestätigung (Link aus der E-Mail) sind die vereinbarten Ziele da
  await confirmEmail(DAVID.email);
  await page.getByTestId('verify-action').getByRole('button', { name: 'Ich habe bestätigt' }).click();
  await expect(year(page, YEAR).getByTestId('row-goals')).toContainText('2 Ziele', { timeout: 15000 });
  await expect(page.getByTestId('verify-action')).toHaveCount(0);
});

test('Selbst begonnener Entwurf ohne Anlagedatum (Januar, für das abgelaufene Jahr) steht beim Vorjahr und wird nicht als die diesjährige Selbstreflexion weitergeführt', async ({ page }) => {
  await account(DAVID);
  const uid = (await listDocs('registeredUsers')).map((d) => d.name.split('/').pop());
  const res = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake-api-key', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: DAVID.email, password: DAVID.password, returnSecureToken: true }) });
  const david = (await res.json()).localId;
  void uid;
  // so in den Echtdaten gefunden: period = Kalenderjahr, kein createdAt, im Januar zuletzt bearbeitet
  await setDoc('teamAppraisals/self-alt', { type: 'self_assessment_standalone', status: 'draft', period: YEAR, createdByUid: david, isSelfAssessment: true, updatedAt: `${YEAR}-01-30T10:00:00.000Z`, formData: { employee: DAVID.name, date: `${YEAR}-01-29`, strengths1: 'ALTER ENTWURF' } });
  const before = JSON.stringify(await getDoc('teamAppraisals/self-alt'));
  await openMe(page, DAVID);
  // laufendes Jahr: Davids eigentlicher Entwurf (aus dem Mitarbeiter-Eintrag), nicht der alte
  await expect(year(page, YEAR).getByTestId('row-self')).not.toContainText('30.01.');
  await pick(page, PREV_YEAR);
  await expect(year(page, PREV_YEAR).getByTestId('row-self')).toContainText(`30.01.${YEAR}`);
  expect(JSON.stringify(await getDoc('teamAppraisals/self-alt'))).toBe(before); // nur anders eingeordnet, nichts geschrieben
});

test('Dieselbe Adresse bei zwei verschiedenen Personen: nichts wird gezeigt, Hinweis an HR', async ({ page }) => {
  await account(DAVID);
  await patch('teamMembers/tm-emil', { email: DAVID.email });
  await openMe(page, DAVID);
  await expect(page.getByRole('status').filter({ hasText: 'Deine Adresse ist mehreren Personen zugeordnet' })).toBeVisible();
  await expect(year(page, YEAR).getByTestId('row-goals')).toContainText('Noch keine Zielvereinbarung');
  await expect(page.getByTestId('my-area')).not.toContainText(/OEE|Wartungsquote/);
});

test('Führungskraft ohne eigenen Mitarbeiter-Eintrag und Handy: leere, erklärende Übersicht ohne Überlauf', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, USERS.managerA);
  await page.goto('/ich');
  await expect(page.getByTestId('my-next')).toContainText('Noch nicht begonnen');
  await expect(page.getByTestId('my-area').locator('section')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  expect(await axe(page)).toEqual([]);
});

test('Ansehen: Zielvereinbarung lesen; freigegebene Beurteilung lesen und „Gelesen und besprochen“ bestätigen', async ({ page, guard }) => {
  await account(DAVID);
  const live = docPlain(await getDoc('teamAppraisals/ap-david-review-legacy'));
  const shared = { ...live, formData: { ...(live.formData || {}), strengths1: 'GETEILTE FASSUNG' } }; delete shared.versionHistory;
  await setDoc('teamAppraisals/ap-david-review-legacy', { ...live, formData: { ...(live.formData || {}), strengths1: 'SPÄTERER ARBEITSSTAND' }, sharedWithEmployee: true,
    sharedWithEmployeeAt: `${YEAR}-02-03T10:00:00.000Z`, sharedEmployeeEmail: DAVID.email, sharedSnapshot: shared });
  await openMe(page, DAVID);

  await year(page, YEAR).getByTestId('row-goals').getByRole('button', { name: 'Zielvereinbarung: Ansehen' }).click();
  const reader = page.getByTestId('doc-reader');
  await expect(reader.getByRole('heading', { level: 1 })).toHaveText(`Zielvereinbarung ${YEAR}`);
  await expect(reader.getByTestId('reader-goals').locator('tbody tr')).toHaveCount(2);
  await expect(reader.getByTestId('reader-goals')).toContainText('OEE auf 85 %');
  await expect(reader).toContainText('Führungstraining'); // Entwicklungsziel
  expect(await axe(page)).toEqual([]);
  await reader.getByRole('button', { name: 'Zurück' }).click();

  await pick(page, PREV_YEAR);
  await year(page, PREV_YEAR).getByTestId('row-review').getByRole('button', { name: 'Beurteilung: Ansehen' }).click();
  await expect(reader.getByTestId('reader-gps')).toHaveText('3,40');
  // U25: Einordnung unter dem GPS, nur am Bildschirm; die Druckfassung bleibt, wie sie war
  await expect(reader.getByTestId('reader-gps-band')).toHaveText('Stufe 3 · Erfüllt die Erwartungen');
  expect(await axe(page)).toEqual([]);
  await page.emulateMedia({ media: 'print' });
  await expect(reader.getByTestId('reader-gps')).toBeVisible();
  await expect(reader.getByTestId('reader-gps-band')).toBeHidden();
  await page.emulateMedia({ media: 'screen' });
  await expect(reader.getByTestId('reader-gps-band')).toBeVisible();
  await expect(reader).toContainText('GETEILTE FASSUNG');
  await expect(reader).not.toContainText('SPÄTERER ARBEITSSTAND');
  await expect(reader.getByTestId('reader-topup')).toHaveCount(0); // Sonderaufstockung P5: ohne Aufstockung kein Kasten
  await expect(reader.getByTestId('reader-shared')).toContainText(`Freigegeben am 03.02.${YEAR}`);
  await reader.getByRole('button', { name: 'Gelesen und besprochen' }).click();
  await expect(reader.getByTestId('reader-shared')).toContainText('Gelesen und besprochen am');
  const after = docPlain(await getDoc('teamAppraisals/ap-david-review-legacy'));
  expect([typeof after.employeeAcknowledgedAt, after.employeeAcknowledgedBy, after.formData.strengths1, after.gpsScore]).toEqual(['string', DAVID.email, 'SPÄTERER ARBEITSSTAND', live.gpsScore]);
  expect(guard.errors).toEqual([]);
});

// Sonderaufstockung P5 (Entscheidung vom 07.12.2026): Die beurteilte Person sieht Aufstockung und Begründung, auch ohne
// Schalter, und zwar aus der freigegebenen Fassung (Stand vom Tag des Teilens). Eine Auszahlung (laut Zielen oder als
// Summe) sieht sie nie (R3); der geplante Bonus steht wie bisher da.
test('Freigegebene Beurteilung mit Sonderaufstockung: Betrag und Begründung aus der freigegebenen Fassung, keine Auszahlung', async ({ page, guard }) => {
  await account(DAVID);
  const live = docPlain(await getDoc('teamAppraisals/ap-david-review-legacy'));
  const shared = { ...live, formData: { ...(live.formData || {}), plannedBonus: '5000', bonusTopUp: '400', bonusTopUpReason: 'Messe allein betreut' } }; delete shared.versionHistory;
  await setDoc('teamAppraisals/ap-david-review-legacy', { ...live, formData: { ...(live.formData || {}), plannedBonus: '5000', bonusTopUp: '900', bonusTopUpReason: 'SPÄTERER ARBEITSSTAND' }, sharedWithEmployee: true,
    sharedWithEmployeeAt: `${YEAR}-02-03T10:00:00.000Z`, sharedEmployeeEmail: DAVID.email, sharedSnapshot: shared });
  const before = await snapshot();
  await openMe(page, DAVID);
  await pick(page, PREV_YEAR);
  await year(page, PREV_YEAR).getByTestId('row-review').getByRole('button', { name: 'Beurteilung: Ansehen' }).click();
  const reader = page.getByTestId('doc-reader');
  const topUp = reader.getByTestId('reader-topup');
  await expect(topUp).toContainText('Sonderaufstockung: 400 €');
  await expect(topUp).toContainText('Begründung der Sonderaufstockung');
  await expect(topUp).toContainText('Messe allein betreut');
  await expect(reader).not.toContainText(/900|SPÄTERER ARBEITSSTAND/);
  await expect(reader).toContainText('Geplanter Bonus bei 100 %: 5.000 €'); // wie bisher
  await expect(reader).not.toContainText(/Auszahlung/); // R3: weder laut Zielen noch als Summe
  await expect(reader.getByTestId('reader-payout')).toHaveCount(0); // Sonderaufstockung P6: die Summenzeilen nur aus dem Bogen
  expect(await axe(page)).toEqual([]);
  // auch in der Druckfassung (PDF für die eigene Ablage)
  await page.emulateMedia({ media: 'print' });
  await expect(topUp).toBeVisible();
  await page.emulateMedia({ media: 'screen' });
  expect(await snapshot()).toBe(before); // Ansehen schreibt nichts
  expect(guard.errors).toEqual([]);
});

// N4: In der eigenen Vorschau (PDF) heißt die angefangene Selbstreflexion weiter „Entwurf“ wie im eigenen Bogen und in
// Mein Bereich; „Begonnen“ ist das Wort für Führungskraft und HR.
test('Eigene Selbstreflexion als PDF ansehen: Plakette und Druckkopf sagen „Entwurf“ (N4)', async ({ page, guard }) => {
  await account(DAVID);
  await login(page, DAVID);
  await page.goto('/ich/selbstreflexion');
  await expect(page.getByTestId('sec-about')).toBeVisible({ timeout: 20000 });
  await page.getByTestId('form-pdf').click();
  const reader = page.getByTestId('doc-reader');
  await expect(reader).toBeVisible({ timeout: 15000 });
  await expect(reader.getByText('Entwurf', { exact: true }).filter({ visible: true })).toHaveCount(1);
  await expect(reader.getByText('Begonnen', { exact: true })).toHaveCount(0);
  await expect(page.getByTestId('paper-meta')).toContainText('Entwurf');
  expect(guard.errors).toEqual([]);
});
