// Neue App: „Inzwischen gelöscht“ (Entscheidung des Auftraggebers vom 08.12.2026, Antwort 2 „ja“).
// Wird eine offene Beurteilung oder Zielvereinbarung währenddessen gelöscht, legt Speichern sie nicht mehr still mit
// derselben ID neu an (nur mit den Feldern des Bogens; der Papierkorb übersprang sie danach). Es wird nichts
// geschrieben, die Eingaben bleiben im Bogen. Schalter NEXT_PUBLIC_NW_GELOESCHT: im Teststand (Emulator) immer an.
// Inzwischen gelöscht G1: Erkennung in saveDocument. G2: Hinweis „Inzwischen gelöscht“ im Bogen (Dialog mit Weg zurück,
// „Erneut speichern“, Drucken als Sicherung, Stand in der Fußleiste) statt der allgemeinen Meldung „Nicht gespeichert“.
// G3: dasselbe für die Selbstreflexion in „Mein Bereich“ und über den Link; das automatische Speichern meldet es einmal.
import { test, expect, seed, USERS, nav, login, axe, readDoc, patchDoc } from './helpers.mjs';
import { YEAR, PROJECT, listDocs, setDoc, createUser } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });

// Löschen wie in einem anderen Fenster (nur im Emulator, an den Regeln vorbei)
async function remove(path) {
  const res = await fetch(`http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents/${path}`, { method: 'DELETE', headers: { Authorization: 'Bearer owner' } });
  expect(res.ok).toBe(true);
  expect(await readDoc(path)).toBeNull();
}
const field = (d, k) => { const v = d.fields?.[k]; return v ? Object.values(v)[0] : undefined; };
const idOf = (d) => d.name.split('/').pop();
/** IDs aller Unterlagen einer Person (sortiert) */
const docIds = async (memberId) => (await listDocs('teamAppraisals')).filter((d) => field(d, 'employeeId') === memberId).map(idOf).sort();
/** Protokoll-Einträge einer Person */
const auditCount = async (memberId) => (await listDocs('auditLog')).filter((d) => field(d, 'employeeId') === memberId).length;
const strengths = (page) => page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ });
const saveDraft = (page) => page.getByRole('button', { name: 'Entwurf speichern' }).first();
// Vorhandene Meldung f.notSaved; „Nicht gespeicherte Änderungen“ in der Fußleiste passt nicht darauf. Seit G2 nur noch in
// der Leseprobe (dort bleibt es bei der bisherigen Meldung).
const notSaved = (page) => page.getByText(/^Nicht gespeichert: Es ist ein Fehler aufgetreten\. Deine Eingaben stehen noch im Bogen\./);
// Inzwischen gelöscht G2: der Hinweis im Bogen
const deleted = (page) => page.getByRole('dialog', { name: 'Inzwischen gelöscht' });
const back = (page) => deleted(page).getByRole('button', { name: 'Zurück zum Bogen' });
const retry = (page) => deleted(page).getByRole('button', { name: 'Erneut speichern' });
const DRAFT = 'teamAppraisals/ap-david-draft';
const DAVID = `/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`;
const REVIEW = 'teamAppraisals/ap-clara-review';
const CLARA = `/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`;
const visible = (page, id) => page.getByTestId(id).filter({ visible: true }).first();
/** Zählt, wie oft „Erneut speichern“ fertig gearbeitet hat (Ladezustand aria-busy kommt und geht wieder). So wird erst
 *  nach dem sichtbaren Ende des Speicherns geprüft, nie nach einer festen Wartezeit. */
const watchRetry = (page) => page.evaluate(() => {
  window.__retryDone = 0;
  new MutationObserver((list) => {
    for (const m of list) if (m.oldValue === 'true' && !m.target.getAttribute('aria-busy') && /Erneut speichern/.test(m.target.textContent || '')) window.__retryDone += 1;
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['aria-busy'], attributeOldValue: true });
});
const retryDone = (page) => page.evaluate(() => window.__retryDone);
/** Zweites Fenster (eigener Kontext) mit derselben Sperre echter Server wie im guard, angemeldet als `user`. */
async function secondWindow(browser, user) {
  const context = await browser.newContext({ baseURL: 'http://127.0.0.1:5174', viewport: { width: 1440, height: 900 }, locale: 'de-DE' });
  const real = [], errors = [];
  await context.route((url) => /(^|\.)(googleapis\.com|firebaseio\.com|firebaseapp\.com|firebasestorage\.app)$/.test(url.hostname), (r) => { real.push(r.request().url()); return r.abort(); });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|auth\/|400 \(Bad Request\)/.test(m.text())) errors.push(m.text()); });
  await login(page, user);
  return { page, real, errors, close: () => context.close() };
}
/** Protokoll einer Person, nach Zeit geordnet */
const auditOf = async (memberId) => (await listDocs('auditLog')).filter((d) => field(d, 'employeeId') === memberId)
  .map((d) => ({ at: field(d, 'at'), action: field(d, 'action'), reason: field(d, 'reason') })).sort((a, b) => String(a.at).localeCompare(String(b.at)));
// Inzwischen gelöscht G2 (Nachbesserung): Bei erkannter Löschung schreibt das Speichern auch keinen Termin am Eintrag
// (scheduleFromForm in saveDocument) und keine Vermerke „eingetragen von“ (saveAuthors in ReviewForm.save). Beides steht
// hinter saveDocument. Die Tests ändern dazu das Gesprächsdatum, damit ein verrutschtes Schreiben auffiele.
const talkDate = (page) => page.getByTestId('sec-talk').getByLabel('Gesprächsdatum');
const TALK = `${YEAR}-11-27`;
/** Was außer der Unterlage beim Speichern geschrieben würde: Mitarbeiter-Eintrag (Termin) und Vermerke */
const extras = async (memberId, docId) => ({ member: await readDoc(`teamMembers/${memberId}`), authors: await readDoc(`appraisalAuthors/${docId}`) });
/** Gegenprobe nach dem gelungenen Speichern: Jetzt stehen Termin und Vermerke da, die Prüfung davor hätte also gegriffen.
 *  Die live eingespielten Regeln kennen die Vermerke noch nicht (Lauf ohne NW_RULES); dort fehlen sie still wie in der App. */
async function expectExtrasWritten(page, memberId, docId, by) {
  const at = await page.evaluate((d) => new Date(`${d}T10:00:00`).toISOString(), TALK);
  await expect.poll(async () => (await readDoc(`teamMembers/${memberId}`))?.scheduledAt, { timeout: 10000 }).toBe(at);
  if (process.env.NW_RULES) await expect.poll(async () => (await readDoc(`appraisalAuthors/${docId}`))?.fields?.['fd:strengths1']?.by, { timeout: 10000 }).toBe(by.toLowerCase());
}

// Inzwischen gelöscht G2: Statt der allgemeinen Meldung „Nicht gespeichert“ (G1) erscheint der Hinweis „Inzwischen
// gelöscht“. Die Erwartungen in a bis e sind deshalb vom Toast auf den Dialog umgestellt; was geschrieben wird, prüfen sie
// unverändert. f (ohne Netz) bleibt bei der Meldung „keine Verbindung“, dort darf kein Hinweis erscheinen.
test.describe('Kein stilles Neuanlegen', () => {
  test('a) Beurteilung: Speichern nach dem Löschen legt nichts an, die Eingabe bleibt', async ({ page, guard }) => {
    await login(page, USERS.managerA);
    await page.goto(DAVID);
    await expect(strengths(page)).toBeVisible({ timeout: 15000 });
    const ids = await docIds('tm-david');
    const logs = await auditCount('tm-david');
    await remove(DRAFT);
    await strengths(page).fill('Nach dem Löschen geschrieben');
    await saveDraft(page).click();
    await expect(deleted(page)).toBeVisible({ timeout: 15000 });
    expect(await readDoc(DRAFT)).toBeNull();
    expect(await docIds('tm-david')).toEqual(ids.filter((id) => id !== 'ap-david-draft'));
    await expect(strengths(page)).toHaveValue('Nach dem Löschen geschrieben');
    await expect(page.getByTestId('form-dirty')).toBeVisible();
    expect(await auditCount('tm-david')).toBe(logs);
    expect(guard.errors).toEqual([]);
  });

  test('b) Zielvereinbarung: Abschließen nach dem Löschen legt nichts an, die Seite bleibt', async ({ page, guard }) => {
    const path = 'teamAppraisals/ap-david-goals';
    const url = `/team/ziele?m=tm-david&jahr=${YEAR}&id=ap-david-goals`;
    await login(page, USERS.managerA);
    await page.goto(url);
    const goal = page.getByTestId('goal-rows').getByRole('listitem').nth(0).getByLabel('Ziel', { exact: true });
    await expect(goal).toHaveValue('OEE auf 85 %', { timeout: 15000 });
    const logs = await auditCount('tm-david');
    await goal.fill('OEE auf 90 %');
    await remove(path);
    await page.getByRole('button', { name: 'Abschließen' }).click();
    const ask = page.getByRole('dialog', { name: 'Zielvereinbarung abschließen?' });
    await ask.getByRole('button', { name: /^(Trotzdem abschließen|Abschließen)$/ }).click();
    await expect(deleted(page)).toBeVisible({ timeout: 15000 });
    expect(await readDoc(path)).toBeNull();
    expect(page.url()).toContain(`/team/ziele?m=tm-david&jahr=${YEAR}&id=ap-david-goals`); // kein Wechsel zur Team-Liste
    await expect(goal).toHaveValue('OEE auf 90 %');
    expect(await auditCount('tm-david')).toBe(logs); // auch kein „abgeschlossen“ im Protokoll
    expect(guard.errors).toEqual([]);
  });

  test('c) „Trotzdem speichern“ legt eine inzwischen gelöschte Unterlage nicht neu an', async ({ page, guard }) => {
    await login(page, USERS.managerA);
    await page.goto(DAVID);
    await expect(strengths(page)).toBeVisible({ timeout: 15000 });
    await strengths(page).fill('Meine Fassung');
    await talkDate(page).fill(TALK);
    const before = await extras('tm-david', 'ap-david-draft');
    await patchDoc(DRAFT, { lastEditedAt: new Date().toISOString(), lastEditedBy: 'jemand.anderes@niederwiesergroup.com' });
    await saveDraft(page).click();
    const conflict = page.getByRole('dialog', { name: 'Inzwischen geändert' });
    await expect(conflict).toBeVisible();
    await remove(DRAFT);
    await conflict.getByRole('button', { name: 'Trotzdem speichern' }).click();
    await expect(deleted(page)).toBeVisible({ timeout: 15000 });
    await expect(conflict).toHaveCount(0);
    expect(await readDoc(DRAFT)).toBeNull();
    expect(await extras('tm-david', 'ap-david-draft')).toEqual(before); // auch mit „Trotzdem“: kein Termin, keine Vermerke
    await expect(strengths(page)).toHaveValue('Meine Fassung');
    expect(guard.errors).toEqual([]);
  });

  test('d) Neue Beurteilung: erstes Speichern legt an, nach dem Löschen wird sie nicht neu angelegt', async ({ page, guard }) => {
    await login(page, USERS.managerA);
    await page.goto(`/team/beurteilung?m=tm-emil&jahr=${YEAR}`);
    await expect(strengths(page)).toBeVisible({ timeout: 15000 });
    const before = await docIds('tm-emil');
    await strengths(page).fill('Erste Fassung');
    await saveDraft(page).click();
    await expect.poll(async () => (await docIds('tm-emil')).length, { timeout: 15000 }).toBe(before.length + 1);
    const [id] = (await docIds('tm-emil')).filter((x) => !before.includes(x));
    await expect.poll(async () => (await readDoc('teamAppraisals/' + id))?.formData?.strengths1, { timeout: 10000 }).toBe('Erste Fassung');
    await expect(page.getByTestId('form-dirty')).toHaveCount(0);
    await remove('teamAppraisals/' + id);
    await strengths(page).fill('Zweite Fassung');
    await saveDraft(page).click();
    await expect(deleted(page)).toBeVisible({ timeout: 15000 });
    expect(await readDoc('teamAppraisals/' + id)).toBeNull();
    expect(await docIds('tm-emil')).toEqual(before);
    await expect(strengths(page)).toHaveValue('Zweite Fassung');
    expect(guard.errors).toEqual([]);
  });

  test('e) Rückweg: nach dem Zurückholen speichert der Bogen hinein, fremde Felder bleiben, keine Dublette', async ({ page, guard }) => {
    await patchDoc(DRAFT, { sharedWithEmployee: true, employeeAcknowledgedAt: '2026-01-10T10:00:00.000Z' });
    await login(page, USERS.managerA);
    await page.goto(DAVID);
    await expect(strengths(page)).toBeVisible({ timeout: 15000 });
    const ids = await docIds('tm-david');
    const kept = await readDoc(DRAFT);
    await remove(DRAFT);
    await strengths(page).fill('Bleibt erhalten');
    await saveDraft(page).click();
    await expect(deleted(page)).toBeVisible({ timeout: 15000 });
    expect(await readDoc(DRAFT)).toBeNull();
    // HR holt zurück: gleiche ID, alle Felder wie beim Löschen; gespeichert wird über „Erneut speichern“ im Hinweis
    await setDoc(DRAFT, kept);
    await retry(page).click();
    await expect(deleted(page)).toHaveCount(0, { timeout: 15000 });
    await expect.poll(async () => (await readDoc(DRAFT))?.formData?.strengths1, { timeout: 15000 }).toBe('Bleibt erhalten');
    const after = await readDoc(DRAFT);
    expect([after.id, after.sharedWithEmployee, after.employeeAcknowledgedAt]).toEqual(['ap-david-draft', true, '2026-01-10T10:00:00.000Z']);
    expect(await docIds('tm-david')).toEqual(ids);
    await expect(page.getByTestId('form-dirty')).toHaveCount(0);
    expect(guard.errors).toEqual([]);
  });

  // Zugleich G2 k): Ohne Netz ist nicht bewiesen, dass die Unterlage fehlt; deshalb kein Hinweis „Inzwischen gelöscht“
  test('f) Ohne Netz: Meldung „keine Verbindung“, kein Hinweis, nichts angelegt; danach mit Netz gespeichert', async ({ page, guard }) => {
    test.setTimeout(90_000);
    await login(page, USERS.managerA);
    await page.goto(DAVID);
    await expect(strengths(page)).toBeVisible({ timeout: 15000 });
    const kept = await readDoc(DRAFT);
    await remove(DRAFT);
    await strengths(page).fill('Offline geschrieben');
    await page.context().setOffline(true);
    await saveDraft(page).click();
    await expect(page.getByText(/^Nicht gespeichert: keine Verbindung\./)).toBeVisible({ timeout: 20000 });
    await expect(page.getByTestId('doc-deleted')).toHaveCount(0);
    await expect(page.getByTestId('form-dirty')).toHaveText('Nicht gespeicherte Änderungen');
    expect(await readDoc(DRAFT)).toBeNull();
    await page.context().setOffline(false);
    await setDoc(DRAFT, kept);
    await saveDraft(page).click();
    await expect.poll(async () => (await readDoc(DRAFT))?.formData?.strengths1, { timeout: 20000 }).toBe('Offline geschrieben');
    await expect(page.getByTestId('form-dirty')).toHaveCount(0);
    expect(guard.errors).toEqual([]);
  });
});

// Inzwischen gelöscht G2: Hinweis im Bogen (Beurteilung und Zielvereinbarung). Es wurde nichts gespeichert, die Eingaben
// stehen noch im Bogen; der Weg zurück ist vorsichtig formuliert („Liegt sie im Papierkorb …“). Knöpfe „Zurück zum Bogen“
// (Anfangsfokus, sicher) und „Erneut speichern“ (ohne „Trotzdem“: eine erneute Konfliktfrage ist gewollt), darunter
// „Drucken“ als Sicherung. Die Fußleiste zeigt „Inzwischen gelöscht, nicht gespeichert“, bis wieder gespeichert ist.
test.describe('Hinweis im Bogen', () => {
  test('a) Realistisch: HR löscht in /hr, Hinweis mit Weg, HR holt im Papierkorb zurück, danach speichert der Bogen hinein', async ({ page, browser, guard }) => {
    test.setTimeout(120_000);
    await patchDoc(DRAFT, { sharedWithEmployee: true, employeeAcknowledgedAt: '2026-01-10T10:00:00.000Z' });
    await login(page, USERS.managerA);
    await page.goto(DAVID);
    await expect(strengths(page)).toBeVisible({ timeout: 15000 });
    const ids = await docIds('tm-david');
    // HR löscht in einem anderen Fenster über die HR-Seite
    const hr = await secondWindow(browser, USERS.hr);
    await nav(hr.page).getByRole('link', { name: 'HR', exact: true }).click();
    const row = hr.page.getByTestId('hr-docs').locator('tr[data-doc="ap-david-draft"]');
    await row.getByRole('button', { name: `Beurteilung ${YEAR} von David Muster löschen` }).click({ timeout: 15000 });
    await hr.page.getByRole('dialog').getByRole('button', { name: 'In den Papierkorb' }).click();
    await expect.poll(async () => await readDoc(DRAFT), { timeout: 15000 }).toBeNull();
    const before = await extras('tm-david', 'ap-david-draft');

    await strengths(page).fill('Nach dem Löschen geschrieben');
    await talkDate(page).fill(TALK);
    await saveDraft(page).click();
    const dialog = deleted(page);
    await expect(dialog).toBeVisible({ timeout: 15000 });
    await expect(dialog).toContainText('Es wurde nichts gespeichert');
    await expect(dialog).toContainText('Liegt sie im Papierkorb, kann HR sie zurückholen');
    await expect(dialog.getByTestId('doc-deleted')).toHaveAttribute('data-variant', 'team');
    await expect(dialog.getByTestId('doc-deleted-trash')).toHaveCount(0); // der Link zum Papierkorb nur für HR
    await expect(back(page)).toBeFocused();
    await expect(dialog.getByTestId('doc-deleted-again')).toHaveText(''); // beim ersten Mal noch kein „wieder“
    expect(await readDoc(DRAFT)).toBeNull();
    expect(await extras('tm-david', 'ap-david-draft')).toEqual(before); // kein Termin am Eintrag, keine Vermerke
    await expect(strengths(page)).toHaveValue('Nach dem Löschen geschrieben');
    await expect(page.getByTestId('form-dirty')).toHaveText('Inzwischen gelöscht, nicht gespeichert');

    // „Erneut speichern“, solange sie gelöscht ist: der Hinweis bleibt, nichts wird geschrieben
    await watchRetry(page);
    await retry(page).click();
    await expect.poll(() => retryDone(page), { timeout: 15000 }).toBe(1);
    await expect(dialog).toBeVisible();
    // Nachbesserung nach der Gesamtprüfung: Der Hinweis sagt an, dass es wieder nicht ging (Live-Region über den Knöpfen)
    await expect(dialog.getByRole('status').filter({ hasText: /noch nicht zurückgeholt/ })).toHaveText('Sie wurde noch nicht zurückgeholt. Es wurde wieder nichts gespeichert.');
    expect(await readDoc(DRAFT)).toBeNull();
    expect(await extras('tm-david', 'ap-david-draft')).toEqual(before);
    // „Zurück zum Bogen“: Hinweis zu, Eingabe bleibt, die Fußleiste sagt weiter, dass nichts gespeichert ist; der Fokus
    // steht wieder im Bogen (Nachbesserung nach der Gesamtprüfung)
    await back(page).click();
    await expect(dialog).toHaveCount(0);
    await expect(saveDraft(page)).toBeFocused();
    await expect(strengths(page)).toHaveValue('Nach dem Löschen geschrieben');
    await expect(page.getByTestId('form-dirty')).toHaveText('Inzwischen gelöscht, nicht gespeichert');

    // HR holt im Papierkorb zurück
    await hr.page.getByTestId('hr-tools').getByRole('link', { name: 'Papierkorb' }).click();
    await hr.page.getByTestId('trash-table').locator('tr[data-trash="tm-david"]').getByRole('button', { name: 'David Muster wiederherstellen' }).click({ timeout: 15000 });
    await hr.page.getByRole('dialog').getByRole('button', { name: 'Wiederherstellen', exact: true }).click();
    await expect.poll(async () => await readDoc(DRAFT), { timeout: 15000 }).not.toBeNull();

    await saveDraft(page).click();
    await expect.poll(async () => (await readDoc(DRAFT))?.formData?.strengths1, { timeout: 15000 }).toBe('Nach dem Löschen geschrieben');
    await expect(page.getByTestId('form-dirty')).toHaveCount(0);
    const after = await readDoc(DRAFT);
    expect([after.id, after.sharedWithEmployee, after.employeeAcknowledgedAt]).toEqual(['ap-david-draft', true, '2026-01-10T10:00:00.000Z']);
    await expectExtrasWritten(page, 'tm-david', 'ap-david-draft', USERS.managerA.email);
    // keine Dublette: dieselben Unterlagen wie vor dem Löschen, genau eine Beurteilung des Jahres (die zweite ist das Vorjahr)
    expect(await docIds('tm-david')).toEqual(ids);
    const reviews = (await listDocs('teamAppraisals')).filter((d) => field(d, 'employeeId') === 'tm-david' && field(d, 'type') === 'review').map(idOf).sort();
    expect(reviews).toEqual(['ap-david-draft', 'ap-david-review-legacy']);
    const heads = (await listDocs('trash')).filter((d) => field(d, 'appraisalId') === 'ap-david-draft');
    expect(heads).toHaveLength(1);
    expect(field(heads[0], 'restoredAt')).toBeTruthy();
    // Protokoll: nur Löschen und Zurückholen, für den Hinweis selbst kein Eintrag
    expect((await auditOf('tm-david')).map((e) => e.action)).toEqual(['appraisal_trashed', 'appraisal_restored']);
    expect(hr.real).toEqual([]);
    expect(hr.errors).toEqual([]);
    await hr.close();
    expect(guard.errors).toEqual([]);
  });

  test('b) HR: Weg über den Papierkorb mit Link in einem neuen Fenster; axe und Handy', async ({ page, guard }) => {
    await patchDoc(REVIEW, { status: 'draft' }); // als Entwurf: keine Begründung nötig (HR mit Begründung in h)
    await login(page, USERS.hr);
    await page.goto(CLARA);
    await expect(page.getByTestId('sec-goals')).toBeVisible({ timeout: 15000 });
    await remove(REVIEW);
    await strengths(page).fill('HR schreibt nach');
    await saveDraft(page).click();
    const dialog = deleted(page);
    await expect(dialog).toBeVisible({ timeout: 15000 });
    await expect(dialog).toContainText('Liegt sie im Papierkorb, kannst du sie dort zurückholen');
    await expect(dialog).not.toContainText('kann HR sie zurückholen');
    const link = dialog.getByTestId('doc-deleted-trash');
    await expect(link).toHaveAccessibleName('Papierkorb öffnen (öffnet ein neues Fenster)');
    await expect(link).toHaveAttribute('href', '/hr/papierkorb');
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener/);
    await expect(back(page)).toBeFocused(); // Links zählen beim Anfangsfokus nicht
    expect(await axe(page)).toEqual([]);
    // am Handy: der Link ist eine volle Tippfläche, nichts ragt heraus
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(dialog).toBeVisible();
    await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))));
    expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    expect(await axe(page)).toEqual([]);
    expect(await readDoc(REVIEW)).toBeNull();
    expect(guard.errors).toEqual([]);
  });

  test('c) Zielvereinbarung: Hinweis beim Abschließen, die Seite bleibt; nach dem Zurückholen „Erneut speichern“ schließt ab', async ({ page, guard }) => {
    const path = 'teamAppraisals/ap-david-goals';
    const url = `/team/ziele?m=tm-david&jahr=${YEAR}&id=ap-david-goals`;
    await login(page, USERS.managerA);
    await page.goto(url);
    const goal = page.getByTestId('goal-rows').getByRole('listitem').nth(0).getByLabel('Ziel', { exact: true });
    await expect(goal).toHaveValue('OEE auf 85 %', { timeout: 15000 });
    const kept = await readDoc(path);
    await goal.fill('OEE auf 90 %');
    await remove(path);
    await page.getByRole('button', { name: 'Abschließen' }).click();
    await page.getByRole('dialog', { name: 'Zielvereinbarung abschließen?' }).getByRole('button', { name: /^(Trotzdem abschließen|Abschließen)$/ }).click();
    const dialog = deleted(page);
    await expect(dialog).toBeVisible({ timeout: 15000 });
    await expect(dialog).toContainText('Liegt sie im Papierkorb, kann HR sie zurückholen');
    await expect(back(page)).toBeFocused();
    expect(page.url()).toContain(url);
    expect(await readDoc(path)).toBeNull();
    await expect(page.getByTestId('form-dirty')).toHaveText('Inzwischen gelöscht, nicht gespeichert');
    // HR holt zurück (gleiche ID, alle Felder), dann „Erneut speichern“: abgeschlossen, Wechsel zur Team-Liste
    await setDoc(path, kept);
    await retry(page).click();
    await expect(page).toHaveURL(/\/team(\?[^/]*)?$/, { timeout: 15000 });
    const after = await readDoc(path);
    expect([after.status, after.goals[0].name, after.id]).toEqual(['completed', 'OEE auf 90 %', 'ap-david-goals']);
    expect(guard.errors).toEqual([]);
  });

  test('d) „Speichern und schließen“: Rückfrage zu, die Seite bleibt, der Hinweis erscheint, nichts geschrieben', async ({ page, guard }) => {
    await login(page, USERS.managerA);
    await page.goto(DAVID);
    await expect(strengths(page)).toBeVisible({ timeout: 15000 });
    await remove(DRAFT);
    await strengths(page).fill('Ungespeichert beim Verlassen');
    await nav(page).getByRole('link', { name: 'Mein Team', exact: true }).click();
    const ask = page.getByRole('dialog', { name: 'Bogen schließen?' });
    await expect(ask).toBeVisible();
    await ask.getByTestId('leave-save').click();
    await expect(deleted(page)).toBeVisible({ timeout: 15000 });
    await expect(ask).toHaveCount(0);
    await expect(back(page)).toBeFocused();
    expect(page.url()).toContain(DAVID);
    expect(await readDoc(DRAFT)).toBeNull();
    await back(page).click();
    await expect(strengths(page)).toHaveValue('Ungespeichert beim Verlassen');
    await expect(page.getByTestId('form-dirty')).toHaveText('Inzwischen gelöscht, nicht gespeichert');
    expect(guard.errors).toEqual([]);
  });

  test('e) Leseprobe: kein Hinweis, die bisherige Meldung, nichts geschrieben', async ({ page, guard }) => {
    await page.addInitScript(() => { try { window.sessionStorage.setItem('nw_web_readonly', '1'); } catch { /* ohne Speicher keine Leseprobe */ } });
    await login(page, USERS.managerA);
    await page.goto(DAVID);
    await expect(strengths(page)).toBeVisible({ timeout: 15000 });
    await remove(DRAFT);
    await strengths(page).fill('Nur zur Probe');
    await saveDraft(page).click();
    await expect(notSaved(page)).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('doc-deleted')).toHaveCount(0);
    await expect(page.getByTestId('form-dirty')).toHaveText('Nicht gespeicherte Änderungen');
    expect(await readDoc(DRAFT)).toBeNull();
    expect(guard.errors).toEqual([]);
  });

  test('f) Drucken: Hinweis zu, dann genau ein Druckaufruf; der Druck zeigt die ungespeicherten Texte', async ({ page, guard }) => {
    // window.print zählt nur und merkt sich, ob beim Aufruf noch ein Dialog im Bild war
    await page.addInitScript(() => { window.__prints = []; window.print = () => { window.__prints.push(Boolean(document.querySelector('[role="dialog"]'))); }; });
    await login(page, USERS.managerA);
    await page.goto(DAVID);
    await expect(strengths(page)).toBeVisible({ timeout: 15000 });
    await remove(DRAFT);
    const fach = page.getByTestId('comp-core').locator('[data-comp="fach"]');
    await strengths(page).fill('Ungespeichert im Druck');
    // Kompetenz-Karte K9: Stufe 3 ohne Begründung ist eingeklappt, erst aufklappen (Textfeld mit Druckfassung)
    await fach.getByTestId('field-unfold').click();
    await fach.getByLabel('Begründung').fill('Begründung nur im Bogen');
    await saveDraft(page).click();
    const dialog = deleted(page);
    await expect(dialog).toBeVisible({ timeout: 15000 });
    await expect(dialog).toContainText('Zur Sicherheit: Druck den Bogen jetzt aus oder sichere ihn als PDF.');
    await dialog.getByTestId('doc-deleted-print').click();
    await expect.poll(() => page.evaluate(() => window.__prints), { timeout: 5000 }).toEqual([false]);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    // im Druck weicht das Textfeld seiner Druckfassung (Absatz), die Fußleiste fehlt
    await page.emulateMedia({ media: 'print' });
    await expect(page.getByTestId('sec-strengths').locator('p').filter({ hasText: 'Ungespeichert im Druck' })).toBeVisible();
    await expect(strengths(page)).toBeHidden();
    await expect(fach.locator('p').filter({ hasText: 'Begründung nur im Bogen' })).toBeVisible();
    await expect(page.getByTestId('form-bar')).toBeHidden();
    await page.emulateMedia({ media: 'screen' });
    expect(await page.evaluate(() => window.__prints)).toEqual([false]);
    expect(await readDoc(DRAFT)).toBeNull();
    expect(guard.errors).toEqual([]);
  });

  test('g) Barrierefrei: Fokus auf „Zurück zum Bogen“, Escape schließt, axe ohne Befund, am Handy 44 px ohne Querscrollen', async ({ page, guard }) => {
    await login(page, USERS.managerA);
    await page.goto(DAVID);
    await expect(strengths(page)).toBeVisible({ timeout: 15000 });
    await remove(DRAFT);
    await strengths(page).fill('Für die Prüfung');
    await saveDraft(page).click();
    const dialog = deleted(page);
    await expect(dialog).toBeVisible({ timeout: 15000 });
    await expect(back(page)).toBeFocused();
    // Nachbesserung nach der Gesamtprüfung: Kernaussage und Weg sind als Beschreibung verknüpft (Vorleser sagen sie an)
    await expect(dialog).toHaveAccessibleDescription(/^Diese Unterlage wurde gelöscht, .*Es wurde nichts gespeichert\..* Liegt sie im Papierkorb, kann HR sie zurückholen\./);
    expect(await axe(page)).toEqual([]);
    // Escape schließt wie „Zurück zum Bogen“; die Eingaben bleiben. Nachbesserung nach der Gesamtprüfung: Der Fokus geht
    // zurück in den Bogen auf „Entwurf speichern“ (der Knopf war beim Öffnen gesperrt, sonst stünde er am Seitenanfang).
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(saveDraft(page)).toBeFocused();
    await expect(strengths(page)).toHaveValue('Für die Prüfung');
    await expect(page.getByTestId('form-dirty')).toHaveText('Inzwischen gelöscht, nicht gespeichert');
    // wieder speichern: der Hinweis kommt wieder; am Handy volle Tippflächen, nichts ragt heraus
    await saveDraft(page).click();
    await expect(dialog).toBeVisible({ timeout: 15000 });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(dialog).toBeVisible();
    // erst messen, wenn das Einblenden (leichtes Vergrößern) fertig ist
    await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))));
    for (const el of [back(page), retry(page), dialog.getByTestId('doc-deleted-print'), dialog.getByRole('button', { name: 'Schließen', exact: true })]) {
      const box = await el.boundingBox();
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(390);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    expect(await axe(page)).toEqual([]);
    expect(await readDoc(DRAFT)).toBeNull();
    expect(guard.errors).toEqual([]);
  });

  test('h) HR mit Begründung: Hinweis ohne Protokoll; nach dem Zurückholen „Erneut speichern“ ohne neues Begründungsfenster', async ({ page, guard }) => {
    const why = 'Tippfehler in den Stärken korrigiert';
    await login(page, USERS.hr);
    await page.goto(CLARA);
    await expect(page.getByTestId('sec-goals')).toBeVisible({ timeout: 15000 });
    await strengths(page).fill('Verhandlungsgeschick, korrigiert');
    await talkDate(page).fill(TALK);
    const kept = await readDoc(REVIEW);
    const before = await extras('tm-clara', 'ap-clara-review');
    await remove(REVIEW);
    await page.getByRole('button', { name: 'Abschließen' }).first().click();
    await page.getByRole('dialog', { name: 'Beurteilung abschließen?' }).getByRole('button', { name: /^(Trotzdem abschließen|Abschließen)$/ }).click();
    const reason = page.getByRole('dialog', { name: 'Warum änderst du diese abgeschlossene Beurteilung?' });
    await reason.getByLabel('Begründung (mindestens 10 Zeichen)').fill(why);
    await reason.getByRole('button', { name: 'Mit Begründung speichern' }).click();
    const dialog = deleted(page);
    await expect(dialog).toBeVisible({ timeout: 15000 });
    await expect(reason).toHaveCount(0);
    expect(await readDoc(REVIEW)).toBeNull();
    expect((await auditOf('tm-clara')).filter((e) => e.action === 'review_changed_by_hr')).toEqual([]);
    expect(await extras('tm-clara', 'ap-clara-review')).toEqual(before); // kein Termin am Eintrag, keine Vermerke
    // HR holt zurück, dann „Erneut speichern“ mit derselben Begründung, ohne zweites Begründungsfenster
    await setDoc(REVIEW, kept);
    await retry(page).click();
    await expect(page).toHaveURL(/\/team(\?[^/]*)?$/, { timeout: 15000 });
    await expect(reason).toHaveCount(0);
    const after = await readDoc(REVIEW);
    expect([after.status, after.formData.strengths1, after.versionHistory[0].changeReason]).toEqual(['completed', 'Verhandlungsgeschick, korrigiert', why]);
    await expect.poll(async () => (await auditOf('tm-clara')).filter((e) => e.action === 'review_changed_by_hr').map((e) => e.reason), { timeout: 10000 }).toEqual([why]);
    await expectExtrasWritten(page, 'tm-clara', 'ap-clara-review', USERS.hr.email);
    expect(guard.errors).toEqual([]);
  });

  test('i) Fassung zurückholen: Hinweis, die zurückgeholte Fassung bleibt im Bogen; nach dem Zurückholen mit Verweis im Verlauf', async ({ page, guard }) => {
    const base = await readDoc(DRAFT);
    const savedAt = `${YEAR}-11-10T09:00:00.000Z`;
    await patchDoc(DRAFT, { versionHistory: [{ savedAt, savedStatus: 'draft', gpsScore: 0, wasScore: 0, wieCoreScore: 0, wieLeaderScore: 0, goals: base.goals,
      coreScores: {}, coreComments: {}, leaderScores: {}, leaderComments: {}, formData: { ...base.formData, strengths1: 'Aus der früheren Fassung' }, careerChecks: null, devPlan: null }] });
    await login(page, USERS.managerA);
    await page.goto(DAVID);
    await expect(strengths(page)).toBeVisible({ timeout: 15000 });
    await visible(page, 'review-versions').locator('summary').click();
    await visible(page, 'version-restore').click();
    await page.getByRole('dialog').getByRole('button', { name: 'Fassung zurückholen' }).click();
    await expect(strengths(page)).toHaveValue('Aus der früheren Fassung');
    await expect(visible(page, 'version-pending')).toContainText('noch nicht gespeichert');
    const kept = await readDoc(DRAFT);
    await remove(DRAFT);
    await saveDraft(page).click();
    const dialog = deleted(page);
    await expect(dialog).toBeVisible({ timeout: 15000 });
    await expect(visible(page, 'version-pending')).toContainText('noch nicht gespeichert');
    await expect(strengths(page)).toHaveValue('Aus der früheren Fassung');
    expect(await readDoc(DRAFT)).toBeNull();
    await setDoc(DRAFT, kept);
    await retry(page).click();
    await expect(dialog).toHaveCount(0, { timeout: 15000 });
    await expect.poll(async () => (await readDoc(DRAFT))?.formData?.strengths1, { timeout: 15000 }).toBe('Aus der früheren Fassung');
    const after = await readDoc(DRAFT);
    expect([after.versionHistory.length, after.versionHistory[0].replacedByVersionOf, after.versionHistory[1].savedAt]).toEqual([2, savedAt, savedAt]);
    await expect(page.getByTestId('version-pending')).toHaveCount(0);
    await expect(page.getByTestId('form-dirty')).toHaveCount(0);
    expect(guard.errors).toEqual([]);
  });

  test('j) Konflikt nach dem Zurückholen: „Erneut speichern“ fragt „Inzwischen geändert“, nichts überschrieben', async ({ page, guard }) => {
    await login(page, USERS.managerA);
    await page.goto(DAVID);
    await expect(strengths(page)).toBeVisible({ timeout: 15000 });
    await strengths(page).fill('Meine Fassung');
    const base = await readDoc(DRAFT);
    await patchDoc(DRAFT, { lastEditedAt: new Date().toISOString(), lastEditedBy: 'jemand.anderes@niederwiesergroup.com', formData: { ...base.formData, strengths1: 'Fremde Fassung' } });
    const kept = await readDoc(DRAFT);
    await remove(DRAFT);
    await saveDraft(page).click();
    await expect(deleted(page)).toBeVisible({ timeout: 15000 });
    await setDoc(DRAFT, kept);
    await retry(page).click();
    const conflict = page.getByRole('dialog', { name: 'Inzwischen geändert' });
    await expect(conflict).toBeVisible({ timeout: 15000 });
    await expect(deleted(page)).toHaveCount(0);
    await expect(page.getByTestId('form-dirty')).toHaveText('Nicht gespeicherte Änderungen'); // nicht mehr „Inzwischen gelöscht“
    expect((await readDoc(DRAFT)).formData.strengths1).toBe('Fremde Fassung');
    await conflict.getByRole('button', { name: 'Abbrechen' }).click();
    await expect(strengths(page)).toHaveValue('Meine Fassung');
    expect((await readDoc(DRAFT)).formData.strengths1).toBe('Fremde Fassung');
    expect(guard.errors).toEqual([]);
  });
});

// Inzwischen gelöscht G3: Selbstreflexion in „Mein Bereich“ und über den Link. Erkannt wird erst, wenn das Schreiben
// fehlschlägt; dann sieht die App beim Server nach (nur lesen). Gelöscht: Hinweis „Inzwischen gelöscht“ wie in der
// Beurteilung (ohne Papierkorb-Link), gibt es für das Jahr inzwischen eine andere: Hinweis mit „Drucken“ statt „Erneut
// speichern“. Vorhanden ohne Rechte: bisherige Meldung. Das automatische Speichern läuft unverändert alle 30 s, meldet
// die Löschung einmal ohne Dialog und schreibt nach dem Zurückholen von selbst hinein. Angelegt wird nie etwas.
test.describe('Selbstreflexion', () => {
  const SELF = 'teamAppraisals/ap-david-self-draft';
  const DAVID_SELF = { id: 'tm-david', email: 'test.d.muster@niederwiesergroup.com', password: 'Test-1234', name: 'David Muster' };
  // Konto für David wie in selbst.spec.mjs: die bestätigte Adresse gehört zu genau einem Mitarbeiter-Eintrag
  async function account(p) {
    await createUser({ email: p.email, password: p.password, name: p.name, verified: true });
    await patchDoc('teamMembers/' + p.id, { email: p.email });
  }
  async function openSelf(page, p) {
    await login(page, p);
    await nav(page).getByRole('link', { name: 'Mein Bereich' }).click();
    await page.getByTestId('my-next').getByRole('link', { name: 'Weiter ausfüllen' }).click();
    await expect(page).toHaveURL(/\/ich\/selbstreflexion$/);
    await expect(strengths(page)).toHaveValue('Planung', { timeout: 15000 });
  }
  /** Kennungen aller Selbstreflexionen einer Person (wie selfIds in selbst.spec.mjs, nur für diese Person) */
  const selfIds = async (memberId) => (await listDocs('teamAppraisals')).filter((d) => /^self/.test(field(d, 'type') || '') && field(d, 'employeeId') === memberId).map(idOf).sort();
  const selfState = (page) => page.getByTestId('self-state');
  const AUTO = 'Automatisch speichern geht gerade nicht: Deine Selbstreflexion wurde inzwischen gelöscht. Deine Eingaben stehen noch hier.';
  // Nachbesserung nach der Gesamtprüfung: Die Meldung hat den Knopf „Was kann ich tun?“ (Text der Meldung samt Knopf)
  const WHAT = 'Was kann ich tun?';
  const what = (page) => page.getByRole('button', { name: WHAT });
  /** Merkt sich jede Meldung (Toast), die erscheint, mit ihrem Text */
  const watchToasts = (page) => page.evaluate(() => {
    window.__toasts = [];
    const take = (el) => { if (el.matches?.('[data-sonner-toast]')) window.__toasts.push(el.textContent || ''); el.querySelectorAll?.('[data-sonner-toast]').forEach((t) => window.__toasts.push(t.textContent || '')); };
    new MutationObserver((list) => { for (const m of list) m.addedNodes.forEach((n) => n.nodeType === 1 && take(n)); }).observe(document.body, { subtree: true, childList: true });
  });
  const toasts = (page) => page.evaluate(() => window.__toasts);
  /** Zählt, wie oft „Entwurf speichern“ fertig gearbeitet hat (auch beim automatischen Speichern zeigt der Knopf den
   *  Ladezustand). So wird erst nach dem Ende eines Laufs geprüft, nie nach einer festen Wartezeit. */
  const watchDraft = (page) => page.evaluate(() => {
    window.__draftDone = 0;
    new MutationObserver((list) => {
      for (const m of list) if (m.oldValue === 'true' && !m.target.getAttribute('aria-busy') && /Entwurf speichern/.test(m.target.textContent || '')) window.__draftDone += 1;
    }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['aria-busy'], attributeOldValue: true });
  });
  const draftDone = (page) => page.evaluate(() => window.__draftDone);
  /** Eine andere Selbstreflexion für dasselbe Jahr, wie sie das Überschreiben über den Link der bisherigen App anlegt */
  async function otherSelf() {
    const member = await readDoc('teamMembers/tm-david');
    const now = new Date().toISOString();
    const id = `self_tm-david_${Date.now()}`;
    await setDoc(`teamAppraisals/${id}`, { id, type: 'self_assessment', isSelfAssessment: true, status: 'completed', employeeId: 'tm-david', employeeName: 'David Muster', userId: member.userId,
      period: YEAR, createdAt: now, updatedAt: now, submittedAt: now, selfCoreScores: { fach: 5, komm: 3, prob: 3, adapt: 3, orga: 3 }, formData: { employee: 'David Muster', strengths1: 'Andere Fassung' } });
    return 'teamAppraisals/' + id;
  }

  test('a) Angemeldet: Hinweis statt Meldung, nichts angelegt; nach dem Zurückholen „Erneut speichern“ in dieselbe Unterlage', async ({ page, guard }) => {
    await account(DAVID_SELF);
    await openSelf(page, DAVID_SELF);
    const before = await selfIds('tm-david');
    const kept = await readDoc(SELF);
    await remove(SELF);
    await strengths(page).fill('Nach dem Löschen geschrieben');
    await saveDraft(page).click();
    const dialog = deleted(page);
    await expect(dialog).toBeVisible({ timeout: 15000 });
    await expect(dialog.getByTestId('doc-deleted')).toHaveAttribute('data-variant', 'self');
    await expect(dialog).toContainText('Deine Selbstreflexion wurde gelöscht, während du sie offen hattest. Es wurde nichts gespeichert.');
    await expect(dialog).toContainText('Sag HR oder deiner Führungskraft Bescheid');
    await expect(dialog.getByTestId('doc-deleted-trash')).toHaveCount(0); // kein Papierkorb-Link in der Selbstreflexion
    await expect(back(page)).toBeFocused();
    await expect(page.getByText(/^Nicht gespeichert:/)).toHaveCount(0); // statt der bisherigen Meldung
    expect(await readDoc(SELF)).toBeNull();
    expect(await selfIds('tm-david')).toEqual(before.filter((id) => id !== 'ap-david-self-draft')); // nichts angelegt
    await expect(strengths(page)).toHaveValue('Nach dem Löschen geschrieben');
    await expect(selfState(page)).toHaveText('Inzwischen gelöscht, nicht gespeichert');
    // Nachbesserung nach der Gesamtprüfung: „Erneut speichern“, solange sie gelöscht ist: Hinweis bleibt und sagt es an
    await watchRetry(page);
    await retry(page).click();
    await expect.poll(() => retryDone(page), { timeout: 15000 }).toBe(1);
    await expect(dialog.getByTestId('doc-deleted-again')).toHaveText('Sie wurde noch nicht zurückgeholt. Es wurde wieder nichts gespeichert.');
    await expect(dialog.getByTestId('doc-deleted-again')).toHaveAttribute('role', 'status');
    expect(await readDoc(SELF)).toBeNull();
    expect(await selfIds('tm-david')).toEqual(before.filter((id) => id !== 'ap-david-self-draft'));
    // HR holt zurück (gleiche ID, alle Felder wie beim Löschen), dann „Erneut speichern“
    await setDoc(SELF, kept);
    await retry(page).click();
    await expect(dialog).toHaveCount(0, { timeout: 15000 });
    await expect.poll(async () => (await readDoc(SELF))?.formData?.strengths1, { timeout: 15000 }).toBe('Nach dem Löschen geschrieben');
    const after = await readDoc(SELF);
    expect([after.id, after.type, after.employeeId, after.createdAt]).toEqual(['ap-david-self-draft', 'self_assessment', 'tm-david', kept.createdAt]);
    expect(await selfIds('tm-david')).toEqual(before); // genau die eine Selbstreflexion, keine Dublette
    await expect(selfState(page)).toHaveText('');
    expect(guard.errors).toEqual([]);
  });

  // Hier mit „Abschicken“ statt „Entwurf speichern“ (sonst gleicher Ablauf wie a): „Erneut speichern“ schickt dann ab.
  test('b) Über den Link: unter den live eingespielten Regeln Hinweis wie angemeldet; unter Stufe 2 bisherige Meldung', async ({ page, guard }) => {
    await page.goto('/s?accessCode=CODE-tm-david');
    await expect(strengths(page)).toHaveValue('Planung', { timeout: 15000 });
    const before = await selfIds('tm-david');
    const kept = await readDoc(SELF);
    await remove(SELF);
    await strengths(page).fill('Über den Link geschrieben');
    await page.getByRole('button', { name: 'Abschicken' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Jetzt abschicken' }).click();
    if (!process.env.NW_RULES) {
      // Live liest der Link nach der Kennung und bekommt eine eindeutige Antwort: gelöscht
      const dialog = deleted(page);
      await expect(dialog).toBeVisible({ timeout: 15000 });
      await expect(dialog.getByTestId('doc-deleted')).toHaveAttribute('data-variant', 'self');
      await expect(dialog).toContainText('Deine Selbstreflexion wurde gelöscht');
      await expect(dialog).toContainText('Sag HR oder deiner Führungskraft Bescheid');
      await expect(back(page)).toBeFocused();
      expect(await readDoc(SELF)).toBeNull();
      expect(await selfIds('tm-david')).toEqual([]);
      await expect(selfState(page)).toHaveText('Inzwischen gelöscht, nicht gespeichert');
      await setDoc(SELF, kept);
      await retry(page).click();
      await expect(page.getByTestId('self-thanks')).toBeVisible({ timeout: 15000 });
      const after = await readDoc(SELF);
      expect([after.status, after.formData.strengths1, after.id]).toEqual(['completed', 'Über den Link geschrieben', 'ap-david-self-draft']);
      expect(await selfIds('tm-david')).toEqual(before);
    } else {
      // Stufe 2 (noch nicht eingespielt): Der Link darf eine fehlende Kennung nicht lesen. „Abgelehnt“ ist dort mehrdeutig
      // (auch eine fremde Selbstreflexion wird abgelehnt), deshalb die bisherige Meldung und kein Hinweis.
      await expect(page.getByText(/^Nicht gespeichert: .*Deine Eingaben stehen noch im Bogen\./)).toBeVisible({ timeout: 15000 });
      await expect(page.getByTestId('doc-deleted')).toHaveCount(0);
      expect(await readDoc(SELF)).toBeNull();
      expect(await selfIds('tm-david')).toEqual([]);
      await expect(strengths(page)).toHaveValue('Über den Link geschrieben');
    }
    expect(guard.errors).toEqual([]);
  });

  test('c) Automatisch speichern: einmal die Meldung ohne Dialog, danach still; nach dem Zurückholen speichert es von selbst', async ({ page, guard }) => {
    test.setTimeout(90_000);
    await account(DAVID_SELF);
    await page.clock.install();
    await openSelf(page, DAVID_SELF);
    const before = await selfIds('tm-david');
    const kept = await readDoc(SELF);
    await watchToasts(page);
    await watchDraft(page);
    await remove(SELF);
    await strengths(page).fill('Automatisch nach dem Löschen');
    await expect(selfState(page)).toHaveText('Nicht gespeicherte Änderungen');
    // erster Lauf nach 30 s: einmal die Meldung, der Stand in der Fußleiste, kein Dialog, der Fokus bleibt im Feld
    await page.clock.fastForward(31_000);
    await expect(page.getByText(AUTO)).toBeVisible({ timeout: 10000 });
    await expect(what(page)).toBeVisible(); // führt zum Hinweis, nur auf Klick (siehe k)
    await expect.poll(() => draftDone(page), { timeout: 10000 }).toBe(1);
    await expect(selfState(page)).toHaveText('Inzwischen gelöscht, nicht gespeichert');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(strengths(page)).toBeFocused();
    // zweiter Lauf (Intervall unverändert): still, keine Meldung, kein Dialog, nichts angelegt
    await page.clock.fastForward(31_000);
    await expect.poll(() => draftDone(page), { timeout: 10000 }).toBe(2);
    await expect(page.getByText(AUTO)).toHaveCount(0); // die erste Meldung ist abgelaufen, eine neue kam nicht
    await expect(page.getByText('Automatisches Speichern fehlgeschlagen', { exact: false })).toHaveCount(0);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(selfState(page)).toHaveText('Inzwischen gelöscht, nicht gespeichert');
    expect(await readDoc(SELF)).toBeNull();
    expect(await selfIds('tm-david')).toEqual([]);
    // HR holt zurück: der nächste Lauf schreibt ohne Klick hinein
    await setDoc(SELF, kept);
    await page.clock.fastForward(31_000);
    await expect(selfState(page)).toContainText('Automatisch gespeichert um', { timeout: 10000 });
    await expect.poll(async () => (await readDoc(SELF))?.formData?.strengths1, { timeout: 10000 }).toBe('Automatisch nach dem Löschen');
    expect((await readDoc(SELF)).isAutoSave).toBe(true);
    expect(await selfIds('tm-david')).toEqual(before);
    expect(await toasts(page)).toEqual([AUTO + WHAT]); // über alle drei Läufe genau eine Meldung
    expect(guard.errors).toEqual([]);
  });

  test('d) Vorhanden, aber keine Rechte: bisherige Meldung „Dir fehlt die Berechtigung“, kein Hinweis', async ({ page, guard }) => {
    test.skip(!process.env.NW_RULES, 'Unter den eingespielten Regeln darf jedes Konto jede Unterlage ändern');
    await account(DAVID_SELF);
    await openSelf(page, DAVID_SELF);
    // Die Unterlage gehört jetzt zu einem anderen Eintrag: Schreiben und Lesen lehnen die Regeln ab (gewollt, der geprüfte Fall)
    await patchDoc(SELF, { employeeId: 'tm-clara' });
    await strengths(page).fill('Ohne Rechte');
    await saveDraft(page).click();
    await expect(page.getByText(/^Nicht gespeichert: Dir fehlt die Berechtigung für diese Unterlage\./)).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('doc-deleted')).toHaveCount(0);
    await expect(selfState(page)).toHaveText('Nicht gespeicherte Änderungen');
    expect((await readDoc(SELF)).formData.strengths1).toBe('Planung');
    await expect(strengths(page)).toHaveValue('Ohne Rechte');
    expect(guard.errors).toEqual([]);
  });

  test('e) Für das Jahr gibt es inzwischen eine andere: Hinweis mit „Drucken“ statt „Erneut speichern“, die andere bleibt unverändert', async ({ page, guard }) => {
    await page.addInitScript(() => { window.__prints = []; window.print = () => { window.__prints.push(Boolean(document.querySelector('[role="dialog"]'))); }; });
    await account(DAVID_SELF);
    await openSelf(page, DAVID_SELF);
    await remove(SELF);
    const other = await otherSelf();
    const otherBefore = await readDoc(other);
    const ids = await selfIds('tm-david');
    await strengths(page).fill('Meine Fassung');
    await saveDraft(page).click();
    const dialog = deleted(page);
    await expect(dialog).toBeVisible({ timeout: 15000 });
    await expect(dialog.getByTestId('doc-deleted')).toHaveAttribute('data-variant', 'replaced');
    await expect(dialog).toContainText('Deine Selbstreflexion wurde gelöscht, und für dieses Jahr gibt es inzwischen eine andere.');
    await expect(dialog).toContainText('Druck deine Eingaben jetzt aus oder sichere sie als PDF.');
    // Nachbesserung nach der Gesamtprüfung: Neuladen zeigt die andere Fassung, die Eingaben hier wären dann weg
    await expect(dialog).toContainText('Lädst du die Seite danach neu, siehst du die andere Fassung; deine Eingaben hier sind dann weg.');
    await expect(retry(page)).toHaveCount(0);
    await expect(dialog.getByTestId('doc-deleted-print')).toHaveCount(0); // keine abgesetzte Druckzeile, „Drucken“ ist der Hauptknopf
    const print = dialog.getByRole('button', { name: 'Drucken', exact: true });
    await expect(print).toHaveClass(/\bbg-nw-blue\b/);
    await expect(back(page)).toBeFocused();
    expect(await readDoc(other)).toEqual(otherBefore);
    expect(await selfIds('tm-david')).toEqual(ids);
    expect(await readDoc(SELF)).toBeNull();
    await print.click();
    await expect.poll(() => page.evaluate(() => window.__prints), { timeout: 5000 }).toEqual([false]);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(strengths(page)).toHaveValue('Meine Fassung');
    await expect(selfState(page)).toHaveText('Inzwischen gelöscht, nicht gespeichert');
    expect(await readDoc(other)).toEqual(otherBefore);
    expect(await selfIds('tm-david')).toEqual(ids);
    expect(guard.errors).toEqual([]);
  });

  test('f) Barrierefrei: axe ohne Befund in beiden Fassungen des Hinweises, am Handy 44 px ohne Querscrollen', async ({ page, guard }) => {
    await account(DAVID_SELF);
    await openSelf(page, DAVID_SELF);
    await remove(SELF);
    await strengths(page).fill('Für die Prüfung');
    const dialog = deleted(page);
    const check = async (buttons, description) => {
      await expect(dialog).toBeVisible({ timeout: 15000 });
      await expect(back(page)).toBeFocused();
      await expect(dialog).toHaveAccessibleDescription(description); // Nachbesserung: Kernaussage und Weg verknüpft
      expect(await axe(page)).toEqual([]);
      await page.setViewportSize({ width: 390, height: 844 });
      await expect(dialog).toBeVisible();
      await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))));
      for (const el of [...buttons, dialog.getByRole('button', { name: 'Schließen', exact: true })]) {
        const box = await el.boundingBox();
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(390);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
      expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
      expect(await axe(page)).toEqual([]);
      await back(page).click();
      await expect(dialog).toHaveCount(0);
      await page.setViewportSize({ width: 1440, height: 900 });
    };
    await saveDraft(page).click();
    await expect(dialog.getByTestId('doc-deleted')).toHaveAttribute('data-variant', 'self', { timeout: 15000 });
    await check([back(page), retry(page), dialog.getByTestId('doc-deleted-print')], /^Deine Selbstreflexion wurde gelöscht, .*Es wurde nichts gespeichert\..* Sag HR oder deiner Führungskraft Bescheid/);
    await otherSelf();
    await saveDraft(page).click();
    await expect(dialog.getByTestId('doc-deleted')).toHaveAttribute('data-variant', 'replaced', { timeout: 15000 });
    await check([back(page), dialog.getByRole('button', { name: 'Drucken', exact: true })], /gibt es inzwischen eine andere\. Es wurde nichts gespeichert\..* Druck deine Eingaben jetzt aus/);
    await expect(strengths(page)).toHaveValue('Für die Prüfung');
    expect(await readDoc(SELF)).toBeNull();
    expect(guard.errors).toEqual([]);
  });

  test('g) „Speichern und schließen“: Rückfrage zu, die Seite bleibt, der Hinweis erscheint, nichts angelegt', async ({ page, guard }) => {
    await account(DAVID_SELF);
    await openSelf(page, DAVID_SELF);
    await remove(SELF);
    await strengths(page).fill('Ungespeichert beim Verlassen');
    await page.getByTestId('form-bar').getByRole('button', { name: 'Schließen', exact: true }).click();
    const ask = page.getByRole('dialog', { name: 'Bogen schließen?' });
    await expect(ask).toBeVisible();
    await ask.getByTestId('leave-save').click();
    await expect(deleted(page)).toBeVisible({ timeout: 15000 });
    await expect(ask).toHaveCount(0);
    await expect(back(page)).toBeFocused();
    await expect(page).toHaveURL(/\/ich\/selbstreflexion$/);
    expect(await readDoc(SELF)).toBeNull();
    expect(await selfIds('tm-david')).toEqual([]);
    await back(page).click();
    // Nachbesserung nach der Gesamtprüfung: Der Fokus steht wieder im Bogen, hier auf dem Auslöser „Schließen“ (das Rückgabeziel
    // der Rückfrage geht an den Hinweis über), nicht am Seitenanfang
    await expect(page.getByTestId('form-bar').getByRole('button', { name: 'Schließen', exact: true })).toBeFocused();
    await expect(strengths(page)).toHaveValue('Ungespeichert beim Verlassen');
    await expect(selfState(page)).toHaveText('Inzwischen gelöscht, nicht gespeichert');
    expect(guard.errors).toEqual([]);
  });

  // Inzwischen gelöscht G3 (Nachbesserung): Der Hinweis bleibt oft länger offen („lass dieses Fenster so lange offen“).
  // Das automatische Speichern läuft dabei unverändert alle 30 s; es darf „Zurück zum Bogen“ nicht kurz sperren, sonst
  // fällt der Fokus aus dem Hinweis.
  test('h) Hinweis offen: das automatische Speichern läuft still weiter, der Fokus bleibt; nach dem Zurückholen speichert es von selbst', async ({ page, guard }) => {
    test.setTimeout(90_000);
    await account(DAVID_SELF);
    await page.clock.install();
    await openSelf(page, DAVID_SELF);
    const before = await selfIds('tm-david');
    const kept = await readDoc(SELF);
    await watchToasts(page);
    await watchDraft(page);
    await remove(SELF);
    await strengths(page).fill('Hinweis bleibt offen');
    await saveDraft(page).click();
    const dialog = deleted(page);
    await expect(dialog).toBeVisible({ timeout: 15000 });
    await expect(back(page)).toBeFocused();
    await expect.poll(() => draftDone(page), { timeout: 10000 }).toBe(1);
    // Lauf im Hintergrund: still, der Hinweis bleibt offen und bedienbar, der Fokus bleibt auf „Zurück zum Bogen“
    await page.clock.fastForward(31_000);
    await expect.poll(() => draftDone(page), { timeout: 10000 }).toBe(2);
    await expect(dialog).toBeVisible();
    await expect(back(page)).toBeEnabled();
    await expect(back(page)).toBeFocused();
    expect(await toasts(page)).toEqual([]);
    expect(await readDoc(SELF)).toBeNull();
    expect(await selfIds('tm-david')).toEqual([]);
    // HR holt zurück: der nächste Lauf schreibt ohne Klick hinein, der Hinweis ist damit erledigt
    await setDoc(SELF, kept);
    await page.clock.fastForward(31_000);
    await expect(dialog).toHaveCount(0, { timeout: 10000 });
    await expect(selfState(page)).toContainText('Automatisch gespeichert um');
    await expect.poll(async () => (await readDoc(SELF))?.formData?.strengths1, { timeout: 10000 }).toBe('Hinweis bleibt offen');
    expect(await selfIds('tm-david')).toEqual(before);
    expect(await toasts(page)).toEqual([]);
    expect(guard.errors).toEqual([]);
  });

  // Inzwischen gelöscht G3 (Nachbesserung nach Prüfung und nach der Gesamtprüfung): Gehört der Hinweis zum Abschicken,
  // speichert der automatische Lauf nach dem Zurückholen nur einen Entwurf. Dann darf nichts mehr „gelöscht, nichts
  // gespeichert“ sagen (die Unterlage ist da, der Entwurf gespeichert). War der Hinweis offen, kommt statt seiner die
  // bekannte Frage „Selbstreflexion abschicken?“, sonst bliebe die bestätigte Abgabe still liegen.
  test('i) Abschicken: nach dem Zurückholen speichert der automatische Lauf, statt des Hinweises kommt die Frage zum Abschicken', async ({ page, guard }) => {
    test.setTimeout(90_000);
    await account(DAVID_SELF);
    await page.clock.install();
    await openSelf(page, DAVID_SELF);
    const before = await selfIds('tm-david');
    const kept = await readDoc(SELF);
    await watchToasts(page);
    await watchDraft(page);
    await remove(SELF);
    await strengths(page).fill('Abgeschickt nach dem Zurückholen');
    await page.getByTestId('form-bar').getByRole('button', { name: 'Abschicken', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Jetzt abschicken' }).click();
    const dialog = deleted(page);
    await expect(dialog).toBeVisible({ timeout: 15000 });
    await expect(dialog.getByTestId('doc-deleted')).toHaveAttribute('data-variant', 'self');
    await expect.poll(() => draftDone(page), { timeout: 10000 }).toBe(1);
    expect(await readDoc(SELF)).toBeNull();
    // HR holt zurück; der nächste automatische Lauf speichert die Eingaben als Entwurf. Danach sagt nichts mehr „gelöscht“:
    // kein Hinweis, die Fußleiste zeigt das automatische Speichern; statt des Hinweises die Frage zum Abschicken
    await setDoc(SELF, kept);
    await page.clock.fastForward(31_000);
    await expect.poll(() => draftDone(page), { timeout: 10000 }).toBe(2);
    await expect.poll(async () => (await readDoc(SELF))?.formData?.strengths1, { timeout: 10000 }).toBe('Abgeschickt nach dem Zurückholen');
    expect((await readDoc(SELF)).status).toBe('draft');
    const ask = page.getByRole('dialog', { name: 'Selbstreflexion abschicken?' });
    await expect(ask).toBeVisible({ timeout: 10000 });
    await expect(dialog).toHaveCount(0);
    await expect(page.getByText('Es wurde nichts gespeichert')).toHaveCount(0);
    await expect(selfState(page)).toContainText('Automatisch gespeichert um');
    await expect(selfState(page)).not.toContainText('Inzwischen gelöscht');
    await expect(ask.getByRole('button', { name: 'Weiter ausfüllen' })).toBeFocused(); // sicherer Knopf zuerst
    await expect(page).toHaveURL(/\/ich\/selbstreflexion$/);
    // „Jetzt abschicken“: abgeschickt, Weiterleitung nach „Mein Bereich“
    await ask.getByRole('button', { name: 'Jetzt abschicken' }).click();
    await expect(page).toHaveURL(/\/ich$/, { timeout: 15000 });
    await expect.poll(async () => (await readDoc(SELF))?.status, { timeout: 10000 }).toBe('completed');
    const after = await readDoc(SELF);
    expect([after.id, after.formData.strengths1, after.createdAt]).toEqual(['ap-david-self-draft', 'Abgeschickt nach dem Zurückholen', kept.createdAt]);
    expect(await selfIds('tm-david')).toEqual(before); // keine Dublette
    const seen = await toasts(page);
    expect(seen.filter((t) => t.includes(AUTO) || t.includes('Automatisches Speichern fehlgeschlagen'))).toEqual([]);
    expect(guard.errors).toEqual([]);
  });

  // Nachbesserung nach der Gesamtprüfung: Erkennt das automatische Speichern die Löschung, kam nur eine Meldung; den Weg
  // (Fenster offen lassen, HR Bescheid sagen, Drucken) erfuhr nur, wer selbst auf „Entwurf speichern“ klickte. Jetzt führt
  // „Was kann ich tun?“ in der Meldung zum Hinweis. Er öffnet sich nur auf diesen Klick, nie aus dem Zeitgeber.
  test('k) Automatisch erkannt: „Was kann ich tun?“ in der Meldung öffnet den Hinweis mit dem Weg', async ({ page, guard }) => {
    test.setTimeout(90_000);
    await account(DAVID_SELF);
    await page.clock.install();
    await openSelf(page, DAVID_SELF);
    await watchDraft(page);
    await remove(SELF);
    await strengths(page).fill('Automatisch erkannt');
    await page.clock.fastForward(31_000);
    await expect(page.getByText(AUTO)).toBeVisible({ timeout: 10000 });
    await expect.poll(() => draftDone(page), { timeout: 10000 }).toBe(1);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    // am Handy ist der Knopf eine volle Tippfläche
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(what(page)).toBeVisible();
    expect((await what(page).boundingBox()).height).toBeGreaterThanOrEqual(44);
    await page.setViewportSize({ width: 1440, height: 900 });
    await what(page).click();
    const dialog = deleted(page);
    await expect(dialog).toBeVisible({ timeout: 10000 });
    await expect(dialog.getByTestId('doc-deleted')).toHaveAttribute('data-variant', 'self');
    await expect(dialog).toContainText('Sag HR oder deiner Führungskraft Bescheid');
    await expect(back(page)).toBeFocused();
    await expect(what(page)).toHaveCount(0); // die Meldung ist weg
    await back(page).click();
    await expect(dialog).toHaveCount(0);
    await expect(saveDraft(page)).toBeFocused();
    await expect(strengths(page)).toHaveValue('Automatisch erkannt');
    await expect(selfState(page)).toHaveText('Inzwischen gelöscht, nicht gespeichert');
    expect(await readDoc(SELF)).toBeNull();
    expect(await selfIds('tm-david')).toEqual([]);
    expect(guard.errors).toEqual([]);
  });

  // Nachbesserung nach der Gesamtprüfung: Wurde der Hinweis zum Abschicken vorher mit „Zurück zum Bogen“ geschlossen, blieb
  // die Fußleiste nach jedem gelungenen Lauf bei „Inzwischen gelöscht, nicht gespeichert“. Jetzt zeigt sie das automatische
  // Speichern; aus dem Zeitgeber kommt kein Dialog. Abschicken geht danach wie immer über die Fußleiste.
  test('j) Abschicken, Hinweis geschlossen: nach dem Zurückholen zeigt die Fußleiste „Automatisch gespeichert“, kein Dialog', async ({ page, guard }) => {
    test.setTimeout(90_000);
    await account(DAVID_SELF);
    await page.clock.install();
    await openSelf(page, DAVID_SELF);
    const before = await selfIds('tm-david');
    const kept = await readDoc(SELF);
    await watchDraft(page);
    await remove(SELF);
    await strengths(page).fill('Geschlossen und zurückgeholt');
    await page.getByTestId('form-bar').getByRole('button', { name: 'Abschicken', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Jetzt abschicken' }).click();
    const dialog = deleted(page);
    await expect(dialog).toBeVisible({ timeout: 15000 });
    await back(page).click();
    await expect(dialog).toHaveCount(0);
    await expect(selfState(page)).toHaveText('Inzwischen gelöscht, nicht gespeichert');
    await expect.poll(() => draftDone(page), { timeout: 10000 }).toBe(1);
    await setDoc(SELF, kept);
    await page.clock.fastForward(31_000);
    await expect.poll(() => draftDone(page), { timeout: 10000 }).toBe(2);
    await expect(selfState(page)).toContainText('Automatisch gespeichert um', { timeout: 10000 });
    await expect(selfState(page)).not.toContainText('Inzwischen gelöscht');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    const saved = await readDoc(SELF);
    expect([saved.status, saved.formData.strengths1, saved.isAutoSave]).toEqual(['draft', 'Geschlossen und zurückgeholt', true]);
    // Abschicken wie immer
    await page.getByTestId('form-bar').getByRole('button', { name: 'Abschicken', exact: true }).click();
    await page.getByRole('dialog', { name: 'Selbstreflexion abschicken?' }).getByRole('button', { name: 'Jetzt abschicken' }).click();
    await expect(page).toHaveURL(/\/ich$/, { timeout: 15000 });
    await expect.poll(async () => (await readDoc(SELF))?.status, { timeout: 10000 }).toBe('completed');
    expect(await selfIds('tm-david')).toEqual(before);
    expect(guard.errors).toEqual([]);
  });
});
