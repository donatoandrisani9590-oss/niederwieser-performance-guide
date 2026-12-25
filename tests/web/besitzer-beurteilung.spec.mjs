// Neue App, Besitzer Beurteilung B1 (Entscheidung des Auftraggebers vom 08.12.2026, Antwort 1, dazu Interview Runde 2
// Antworten 5 bis 7 und Runde 3 Antwort 11): Legt HR eine NEUE Beurteilung an, gehört sie der heutigen Führungskraft
// der Person (teamMembers.userId), und deren Name steht im Bogen. Nur HR, nur neue Unterlagen; Führungskräfte,
// Mitbeurteilende und HR als Besitzer des Team-Eintrags bleiben wie heute. Alles hinter dem Schalter
// NEXT_PUBLIC_NW_ZIELE_NACHTRAG; im Test der Browser-Schlüssel nw_web_ziele_nachtrag (nur Emulator). Testdaten nur
// synthetisch, Änderungen im Test per setDoc/patchDoc, nicht im Seed.
import { test, expect, seed, USERS, login, axe, readDoc, patchDoc, openOldApp, oldMemberRow } from './helpers.mjs';
import { YEAR, PREV_YEAR, listDocs, setDoc } from '../e2e/seed.mjs';

let ids;
test.beforeEach(async () => { ids = await seed(); });
const on = (page) => page.addInitScript(() => { try { window.sessionStorage.setItem('nw_web_ziele_nachtrag', '1'); } catch { /* ohne Speicher bleibt der Schalter aus */ } });
const docId = (d) => d.name.split('/').pop();
// Alle Beurteilungen (digital) einer Person für ein Jahr, mit Kennung
async function reviewDocs(memberId, year) {
  const out = [];
  for (const d of await listDocs('teamAppraisals')) {
    const x = await readDoc('teamAppraisals/' + docId(d));
    if (x && x.employeeId === memberId && x.type === 'review' && !x.isPdfUpload && String(x.period) === String(year)) out.push({ ...x, _docId: docId(d) });
  }
  return out;
}
const newReviewIds = async () => (await listDocs('teamAppraisals')).map(docId).filter((id) => id.startsWith('appr_'));
const audits = async () => { const out = []; for (const d of await listDocs('auditLog')) out.push(await readDoc('auditLog/' + docId(d))); return out; };
const managerField = (page) => page.getByTestId('sec-talk').getByLabel('Führungskraft', { exact: true });
const strengths = (page) => page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ });
const firstGoal = (page) => page.getByTestId('goal-rows').getByRole('listitem').first().getByLabel('Ziel', { exact: true });
const saveDraft = (page) => page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
const repaired = (d) => Object.keys(d).filter((k) => /^_(autoR|r)epaired/.test(k));
const RUNTIME_AND_ZV = ['onBehalf', 'noOwner', 'hrCreatedAt', 'hrCreatedBy', 'prefilledFromSelfId'];
// Neue Beurteilung über die Adresse öffnen (dieselbe, auf die „Beginnen“ in Akte, Team-Liste und Suche führt)
async function openNew(page, member, year, name) {
  await page.goto(`/team/beurteilung?m=${member}&jahr=${year}`);
  await expect(managerField(page)).toHaveValue(name, { timeout: 15000 });
}
async function saveNew(page, member, year, text) {
  await strengths(page).fill(text);
  await saveDraft(page);
  await expect.poll(async () => (await reviewDocs(member, year)).length, { timeout: 10000 }).toBe(1);
  // Die Datenbank hat die Unterlage etwas früher als der Bogen seine Bestätigung. Wer dazwischen auf „Abmelden“ klickt,
  // bekommt zu Recht die Frage „Bogen schließen?“, deshalb erst weiter, wenn der Bogen „gespeichert“ sagt.
  await expect(page.getByText(/^Entwurf gespeichert · /).first()).toBeVisible();
  return (await reviewDocs(member, year))[0];
}
const logout = async (page) => { await page.getByRole('button', { name: 'Abmelden' }).click(); await expect(page).toHaveURL(/\/anmelden$/); };

test.describe('Besitzer Beurteilung B1', () => {
  test('T1 HR legt über die Akte „Beginnen“ an: die Führungskraft besitzt die neue Beurteilung und steht im Bogen', async ({ page, guard }) => {
    const member = await readDoc('teamMembers/tm-emil');
    expect(member.userId).toBe(ids.uidA);
    const goalsBefore = await readDoc('teamAppraisals/ap-emil-goals');
    await on(page);
    await login(page, USERS.hr);
    await page.goto('/team/akte?m=tm-emil');
    await page.getByTestId('file-year-' + YEAR).getByTestId('file-review').getByRole('link', { name: 'Beginnen' }).click();
    await expect(page).toHaveURL(new RegExp(`/team/beurteilung\\?m=tm-emil&jahr=${YEAR}$`));
    await expect(managerField(page)).toHaveValue('Anna Testleiterin', { timeout: 15000 });
    const d = await saveNew(page, 'tm-emil', YEAR, 'Kennt jede Anlage');
    expect([d.type, d.employeeId, String(d.period), d.status, d.userId, d.managerId, d.managerName, d.formData.manager, d.lastEditedBy, d.formData.strengths1])
      .toEqual(['review', 'tm-emil', YEAR, 'draft', member.userId, member.userId, 'Anna Testleiterin', 'Anna Testleiterin', USERS.hr.email, 'Kennt jede Anlage']);
    expect(d._docId.startsWith('appr_')).toBe(true);
    // nur die bekannten Felder: keine Laufzeit-Angaben des Bogens, keine Felder der Zielvereinbarung, keine Reparatur-Spuren, nie der HR-Name
    for (const k of RUNTIME_AND_ZV) expect(k in d, k).toBe(false);
    expect(repaired(d)).toEqual([]);
    expect(JSON.stringify(d)).not.toContain('HR Test');
    // Art nie vertauscht: die Zielvereinbarung desselben Jahres bleibt unverändert, kein Protokoll eines ZV-Nachtrags
    expect(await readDoc('teamAppraisals/ap-emil-goals')).toEqual(goalsBefore);
    expect((await audits()).map((a) => a.action)).not.toContain('goals_created_by_hr');
    // Erneut speichern: dieselbe Unterlage, Besitzer bleibt
    await strengths(page).fill('Kennt jede Anlage und erklärt sie');
    await saveDraft(page);
    await expect.poll(async () => (await reviewDocs('tm-emil', YEAR))[0].formData.strengths1, { timeout: 10000 }).toBe('Kennt jede Anlage und erklärt sie');
    const again = await reviewDocs('tm-emil', YEAR);
    expect(again.length).toBe(1);
    expect([again[0]._docId, again[0].userId, again[0].managerId, again[0].managerName, again[0].formData.manager]).toEqual([d._docId, ids.uidA, ids.uidA, 'Anna Testleiterin', 'Anna Testleiterin']);
    expect(await readDoc('teamAppraisals/ap-emil-goals')).toEqual(goalsBefore);
    expect(guard.errors).toEqual([]);
  });

  test('T2 Früheres Jahr über die Adresse: die heutige Führungskraft besitzt die Beurteilung', async ({ page, guard }) => {
    const member = await readDoc('teamMembers/tm-frieda');
    expect(member.userId).toBe(ids.uidB);
    await on(page);
    await login(page, USERS.hr);
    await openNew(page, 'tm-frieda', PREV_YEAR, 'Bernd Testmann');
    const d = await saveNew(page, 'tm-frieda', PREV_YEAR, 'Sauberer Monatsabschluss');
    expect([d.userId, d.managerId, d.managerName, d.formData.manager, String(d.period)]).toEqual([member.userId, member.userId, 'Bernd Testmann', 'Bernd Testmann', PREV_YEAR]);
    expect(JSON.stringify(d)).not.toContain('HR Test');
    expect(guard.errors).toEqual([]);
  });

  test('T3 Ohne Schalter: HR legt an wie heute (HR besitzt die Beurteilung)', async ({ page, guard }) => {
    await login(page, USERS.hr);
    await openNew(page, 'tm-emil', YEAR, 'HR Test');
    const d = await saveNew(page, 'tm-emil', YEAR, 'Kennt jede Anlage');
    expect([d.userId, d.managerId, d.managerName, d.formData.manager]).toEqual([ids.uidHR, ids.uidHR, 'HR Test', 'HR Test']);
    expect(guard.errors).toEqual([]);
  });

  test('T4 Mit Schalter: Führungskraft und Mitbeurteilende legen an wie heute', async ({ page, guard }) => {
    await on(page);
    await login(page, USERS.managerA);
    await openNew(page, 'tm-emil', YEAR, 'Anna Testleiterin');
    const d = await saveNew(page, 'tm-emil', YEAR, 'Kennt jede Anlage');
    expect([d.userId, d.managerId, d.managerName, d.formData.manager, d.lastEditedBy]).toEqual([ids.uidA, ids.uidA, 'Anna Testleiterin', 'Anna Testleiterin', USERS.managerA.email]);
    // Frieda gehört Bernd und ist mit Anna geteilt: bei Beurteilungen bleibt Anna Besitzerin (nur die ZV geht an Bernd)
    await openNew(page, 'tm-frieda', PREV_YEAR, 'Anna Testleiterin');
    const f = await saveNew(page, 'tm-frieda', PREV_YEAR, 'Sauberer Monatsabschluss');
    expect([f.userId, f.managerId, f.managerName, f.formData.manager]).toEqual([ids.uidA, ids.uidA, 'Anna Testleiterin', 'Anna Testleiterin']);
    expect(JSON.stringify(f)).not.toContain('Bernd Testmann');
    expect(guard.errors).toEqual([]);
  });

  test('T5 Vorhandene Beurteilung mit fremdem Besitzer: HR öffnet ohne Kennung, Besitzer und Name bleiben, keine neue Unterlage', async ({ page, guard }) => {
    await patchDoc('teamAppraisals/ap-david-draft', { userId: ids.uidB, managerId: ids.uidB, managerName: 'Fremd' });
    await on(page);
    await login(page, USERS.hr);
    await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}`);
    await expect(firstGoal(page)).toHaveValue('Ausschuss reduzieren', { timeout: 15000 });
    await expect(managerField(page)).toHaveValue('Anna Testleiterin');
    await strengths(page).fill('Plant voraus');
    await saveDraft(page);
    await expect.poll(async () => (await readDoc('teamAppraisals/ap-david-draft')).formData.strengths1, { timeout: 10000 }).toBe('Plant voraus');
    const d = await readDoc('teamAppraisals/ap-david-draft');
    expect([d.userId, d.managerId, d.managerName, d.formData.manager]).toEqual([ids.uidB, ids.uidB, 'Fremd', 'Anna Testleiterin']);
    expect(await newReviewIds()).toEqual([]);
    expect(guard.errors).toEqual([]);
  });

  test('T5b Vorhandene Beurteilung ohne userId und managerId: mit Schalter gespeichert wie ohne (HR), keine neue Unterlage', async ({ page, guard }) => {
    const { userId, managerId, ...rest } = await readDoc('teamAppraisals/ap-david-draft');
    expect([userId, managerId]).toEqual([ids.uidA, ids.uidA]);
    const run = async (text) => {
      await setDoc('teamAppraisals/ap-david-draft', rest); // Alt-Unterlage: die zwei Felder fehlen
      await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}`);
      await expect(firstGoal(page)).toHaveValue('Ausschuss reduzieren', { timeout: 15000 });
      await strengths(page).fill(text);
      await saveDraft(page);
      await expect.poll(async () => (await readDoc('teamAppraisals/ap-david-draft')).formData.strengths1, { timeout: 10000 }).toBe(text);
      const d = await readDoc('teamAppraisals/ap-david-draft');
      return [d.userId, d.managerId, d.managerName, d.formData.manager];
    };
    await login(page, USERS.hr);
    const off = await run('Ohne Schalter gespeichert');
    await on(page);
    const withFlag = await run('Mit Schalter gespeichert');
    expect(await page.evaluate(() => window.sessionStorage.getItem('nw_web_ziele_nachtrag'))).toBe('1');
    expect(off).toEqual([ids.uidHR, ids.uidHR, 'Testleitung', 'Anna Testleiterin']);
    expect(withFlag).toEqual(off);
    expect(await newReviewIds()).toEqual([]);
    expect(guard.errors).toEqual([]);
  });

  test('T6 HR besitzt den Team-Eintrag selbst: wie heute', async ({ page, guard }) => {
    await patchDoc('teamMembers/tm-emil', { userId: ids.uidHR, ownerEmail: USERS.hr.email });
    await on(page);
    await login(page, USERS.hr);
    await openNew(page, 'tm-emil', YEAR, 'HR Test');
    const d = await saveNew(page, 'tm-emil', YEAR, 'Kennt jede Anlage');
    expect([d.userId, d.managerId, d.managerName, d.formData.manager]).toEqual([ids.uidHR, ids.uidHR, 'HR Test', 'HR Test']);
    expect(guard.errors).toEqual([]);
  });

  test('T7 Altbestand ohne verknüpfte Führungskraft: Besitz bleibt bei HR, Feld „Führungskraft“ und Name leer, auch nach erneutem Öffnen nie der HR-Name', async ({ page, guard }) => {
    await setDoc('teamMembers/tm-ohne', { name: 'Olga Ohneleitung', position: 'Lageristin', department: '', email: 'tm-ohne@test.local', accessCode: 'CODE-tm-ohne', createdAt: '2025-02-01T00:00:00.000Z', invitedAt: null, lastReminderAt: null });
    await on(page);
    await login(page, USERS.hr);
    await openNew(page, 'tm-ohne', YEAR, '');
    let d = await saveNew(page, 'tm-ohne', YEAR, 'Ordnet das Lager');
    expect([d.userId, d.managerId, d.managerName, d.formData.manager]).toEqual([ids.uidHR, ids.uidHR, '', '']);
    expect(JSON.stringify(d)).not.toContain('HR Test');
    const first = d._docId;
    // Nachbesserung nach Prüfung: HR öffnet die gespeicherte Beurteilung später erneut (Adresse ohne Kennung, jetzt eine
    // vorhandene Unterlage) und speichert ohne Eintrag. Feld und managerName bleiben leer, nie der HR-Name.
    await page.goto(`/team/beurteilung?m=tm-ohne&jahr=${YEAR}`);
    await expect(strengths(page)).toHaveValue('Ordnet das Lager', { timeout: 15000 });
    await expect(managerField(page)).toHaveValue('');
    await strengths(page).fill('Ordnet das Lager jeden Tag');
    await saveDraft(page);
    await expect.poll(async () => (await reviewDocs('tm-ohne', YEAR))[0].formData.strengths1, { timeout: 10000 }).toBe('Ordnet das Lager jeden Tag');
    let all = await reviewDocs('tm-ohne', YEAR);
    expect(all.length).toBe(1);
    d = all[0];
    expect([d._docId, d.userId, d.managerId, d.managerName, d.formData.manager]).toEqual([first, ids.uidHR, ids.uidHR, '', '']);
    expect(JSON.stringify(d)).not.toContain('HR Test');
    // HR trägt den Namen selbst ein: er steht wie bisher auch in managerName; der Besitz bleibt bei HR
    await managerField(page).fill('Lea Leitung');
    await saveDraft(page);
    await expect.poll(async () => (await reviewDocs('tm-ohne', YEAR))[0].formData.manager, { timeout: 10000 }).toBe('Lea Leitung');
    all = await reviewDocs('tm-ohne', YEAR);
    expect(all.length).toBe(1);
    d = all[0];
    expect([d._docId, d.userId, d.managerId, d.managerName]).toEqual([first, ids.uidHR, ids.uidHR, 'Lea Leitung']);
    expect(JSON.stringify(d)).not.toContain('HR Test');
    expect(guard.errors).toEqual([]);
  });

  test('T8 HR schließt eine eigene Anlage ab; ändert HR sie danach, wird eine Begründung verlangt', async ({ page, guard }) => {
    await on(page);
    await login(page, USERS.hr);
    await openNew(page, 'tm-emil', YEAR, 'Anna Testleiterin');
    // Ziele aus der Zielvereinbarung desselben Jahres sind vorbelegt
    await expect(firstGoal(page)).toHaveValue('Wartungsquote 95 %');
    await strengths(page).fill('Kennt jede Anlage');
    await page.getByRole('button', { name: 'Abschließen' }).first().click();
    await page.getByRole('dialog').getByRole('button', { name: 'Trotzdem abschließen' }).click();
    await expect.poll(async () => (await reviewDocs('tm-emil', YEAR))[0]?.status, { timeout: 10000 }).toBe('completed');
    const [d] = await reviewDocs('tm-emil', YEAR);
    expect([d.userId, d.managerId, d.managerName]).toEqual([ids.uidA, ids.uidA, 'Anna Testleiterin']);
    await expect.poll(async () => (await audits()).filter((a) => a.action === 'appraisal_completed' && a.target === d._docId).map((a) => a.byUid), { timeout: 10000 }).toEqual([ids.uidHR]);
    await expect(page).toHaveURL(/\/team$/);

    // Später ändert HR die abgeschlossene Beurteilung (Lesemodus, „Bearbeiten“ klickt der Test-Helfer): Begründung ist Pflicht
    await page.goto(`/team/beurteilung?m=tm-emil&jahr=${YEAR}&id=${d._docId}`);
    await expect(strengths(page)).toHaveValue('Kennt jede Anlage', { timeout: 15000 });
    await strengths(page).fill('Kennt jede Anlage und schult das Team');
    await page.getByRole('button', { name: 'Abschließen' }).first().click();
    await page.getByRole('dialog').getByRole('button').last().click();
    const reason = page.getByRole('dialog', { name: 'Warum änderst du diese abgeschlossene Beurteilung?' });
    await expect(reason).toBeVisible();
    expect((await reviewDocs('tm-emil', YEAR))[0].formData.strengths1).toBe('Kennt jede Anlage'); // noch nichts gespeichert
    await reason.getByLabel('Begründung (mindestens 10 Zeichen)').fill('Schulungen nachgetragen');
    await reason.getByRole('button', { name: 'Mit Begründung speichern' }).click();
    await expect.poll(async () => (await reviewDocs('tm-emil', YEAR))[0].formData.strengths1, { timeout: 10000 }).toBe('Kennt jede Anlage und schult das Team');
    const after = await reviewDocs('tm-emil', YEAR);
    expect(after.length).toBe(1);
    expect([after[0]._docId, after[0].status, after[0].userId, after[0].managerId, after[0].versionHistory[0].changeReason, after[0].versionHistory[0].changedBy])
      .toEqual([d._docId, 'completed', ids.uidA, ids.uidA, 'Schulungen nachgetragen', USERS.hr.email]);
    await expect.poll(async () => (await audits()).filter((a) => a.action === 'review_changed_by_hr' && a.target === d._docId).map((a) => [a.byUid, a.reason]), { timeout: 10000 })
      .toEqual([[ids.uidHR, 'Schulungen nachgetragen']]);
    expect(guard.errors).toEqual([]);
  });

  test('T9 Bisherige App: repariert die neue Beurteilung nicht und zeigt sie bei der Führungskraft', async ({ page, browser, guard }) => {
    await on(page);
    await login(page, USERS.hr);
    await openNew(page, 'tm-emil', YEAR, 'Anna Testleiterin');
    const d = await saveNew(page, 'tm-emil', YEAR, 'Kennt jede Anlage');
    const path = 'teamAppraisals/' + d._docId;
    const before = await readDoc(path);
    expect([before.userId, before.managerName]).toEqual([ids.uidA, 'Anna Testleiterin']);

    // HR in der bisherigen App, Kontroll-Unterlage mit falschem Besitzer. Die Reparatur v94 läuft je Seitenaufruf
    // höchstens einmal und entfällt, wenn binnen 2 s weitere Daten eintreffen (bisheriges Verhalten, bleibt so). Läuft
    // sie nicht, repariert HR über „Analyse & Bericht anzeigen“ (dieselbe Prüfung, von Hand). Die Zählung daneben nutzt
    // dieselbe Prüfung ohne Zeitfenster: Am Ende gilt keine Unterlage als falsch zugeordnet, auch die neue nicht.
    await setDoc('teamAppraisals/ap-kontrolle', { id: 'ap-kontrolle', type: 'review', status: 'completed', period: '2019', employeeId: 'tm-clara', employeeName: 'Clara Beispiel', userId: 'falsch', managerId: 'falsch', managerName: 'Kontrolle', createdAt: '2019-11-01T00:00:00.000Z', updatedAt: '2019-11-01T00:00:00.000Z', goals: [] });
    const oldHr = await openOldApp(browser, USERS.hr);
    const auto = await expect.poll(async () => (await readDoc('teamAppraisals/ap-kontrolle'))._autoRepairedBy, { timeout: 6000 }).toBe('system_auto_repair_v94').then(() => true, () => false);
    await oldHr.getByText('HR Dashboard', { exact: true }).first().click();
    await oldHr.getByRole('tab', { name: 'Backup & Restore' }).click();
    const wrong = oldHr.getByText(/^\(\d+ mit falscher Zuordnung von \d+ gesamt\)$/);
    if (!auto) {
      await expect(wrong).toHaveText(/^\(1 mit falscher Zuordnung/);
      oldHr.removeAllListeners('dialog');
      oldHr.on('dialog', (x) => x.accept().catch(() => {}));
      await oldHr.getByRole('button', { name: 'Analyse & Bericht anzeigen' }).click();
    }
    await expect.poll(async () => (await readDoc('teamAppraisals/ap-kontrolle')).userId, { timeout: 15000 }).toBe(ids.uidA);
    await expect(wrong).toHaveText(/^\(0 mit falscher Zuordnung/);
    expect(oldHr.__blocked).toEqual([]);
    await oldHr.context().close();
    const afterHr = await readDoc(path);
    expect(afterHr).toEqual(before);
    expect(repaired(afterHr)).toEqual([]);

    // Führungskraft in der bisherigen App: die Beurteilung steht bei Emil (Entwurf, „Fortsetzen“), ohne Reparatur
    const oldA = await openOldApp(browser, USERS.managerA);
    const emil = oldMemberRow(oldA, 'Emil Probe').first();
    await expect(emil).toContainText('Entwurf', { timeout: 15000 });
    await expect(emil.getByRole('button', { name: 'Fortsetzen', exact: true })).toBeVisible();
    expect(oldA.__blocked).toEqual([]);
    await oldA.context().close();
    const after = await readDoc(path);
    expect(after).toEqual(before);
    expect(repaired(after)).toEqual([]);
    expect([after.userId, after.managerId, after.managerName]).toEqual([ids.uidA, ids.uidA, 'Anna Testleiterin']);
    expect(guard.errors).toEqual([]);
  });

  test('T10 Sonderaufstockung: in der Anlage von HR liest HR nur, die Führungskraft trägt ein', async ({ page, guard }) => {
    await on(page);
    await page.addInitScript(() => { try { window.sessionStorage.setItem('nw_web_sonderbonus', '1'); } catch { /* ohne Speicher bleibt der Schalter aus */ } });
    await login(page, USERS.hr);
    await openNew(page, 'tm-emil', YEAR, 'Anna Testleiterin');
    await page.getByTestId('sec-talk').getByLabel(/Bonus/).fill('5000');
    await expect(page.getByTestId('bonus-calc')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sonderaufstockung hinzufügen' })).toHaveCount(0);
    const d = await saveNew(page, 'tm-emil', YEAR, 'Kennt jede Anlage');
    expect(d.userId).toBe(ids.uidA);
    await expect(page.getByRole('button', { name: 'Sonderaufstockung hinzufügen' })).toHaveCount(0);
    await logout(page);
    await login(page, USERS.managerA);
    await page.goto(`/team/beurteilung?m=tm-emil&jahr=${YEAR}&id=${d._docId}`);
    await expect(strengths(page)).toHaveValue('Kennt jede Anlage', { timeout: 15000 });
    await expect(page.getByRole('button', { name: 'Sonderaufstockung hinzufügen' })).toBeVisible();
    expect(guard.errors).toEqual([]);
  });

  // Wächter für Ziele-Nachtrag Z2 (vor B1 schon grün): Eine Zielvereinbarung als PDF darf den Beurteilungsbogen nie
  // stoppen und nie als vorhandene Unterlage hineingeladen werden. Die Akte zeigt das Jahr PREV_YEAR erst, wenn es dafür
  // eine Unterlage gibt; „Beginnen“ führt auf dieselbe Adresse.
  test('T11 Nur eine Zielvereinbarung als PDF: der Beurteilungsbogen erscheint, die neue Beurteilung gehört der Führungskraft', async ({ page, guard }) => {
    const pdfId = `goals_pdf_tm-frieda_${PREV_YEAR}`;
    await setDoc('teamAppraisals/' + pdfId, {
      id: pdfId, type: 'goals_pdf', isPdfUpload: true, pdfFileName: 'ziele.pdf', pdfUrl: 'https://example.invalid/ziele.pdf', storagePath: null, pdfSize: 1000,
      storageMethod: 'base64_firestore', employeeId: 'tm-frieda', employeeName: 'Frieda Geteilt', position: 'Controllerin', department: '',
      userId: ids.uidB, period: PREV_YEAR, status: 'pdf_uploaded', uploadedBy: USERS.managerB.email, uploadedAt: '2025-11-01T00:00:00.000Z', createdAt: '2025-11-01T00:00:00.000Z',
    });
    const pdfBefore = await readDoc('teamAppraisals/' + pdfId);
    await on(page);
    await login(page, USERS.hr);
    await openNew(page, 'tm-frieda', PREV_YEAR, 'Bernd Testmann');
    await expect(page.getByTestId('form-notice')).toHaveCount(0);
    await expect(page.getByTestId('sec-strengths')).toBeVisible();
    // Ziele-Nachtrag Z2: keine ZV-Logik im Beurteilungsbogen (kein PDF-Hinweis, keine Infozeile „vorhandene geöffnet“)
    await expect(page.getByTestId('form-notice-pdf')).toHaveCount(0);
    await expect(page.getByTestId('goals-existing-opened')).toHaveCount(0);
    const d = await saveNew(page, 'tm-frieda', PREV_YEAR, 'Sauberer Monatsabschluss');
    expect([d.type, d.userId, d.managerId, d.managerName, d._docId.startsWith('appr_')]).toEqual(['review', ids.uidB, ids.uidB, 'Bernd Testmann', true]);
    for (const k of RUNTIME_AND_ZV) expect(k in d, k).toBe(false);
    await expect(page.getByTestId('goals-race')).toHaveCount(0);
    expect(await readDoc('teamAppraisals/' + pdfId)).toEqual(pdfBefore);
    expect(guard.errors).toEqual([]);
  });

  // Wächter für Ziele-Nachtrag Z2 (vor Z2 schon grün): Art nie vertauschen. Eine digitale Zielvereinbarung desselben
  // Jahres wird nie als vorhandene Unterlage in den Beurteilungsbogen geladen; HR legt eine neue Beurteilung an, die
  // Zielvereinbarung bleibt Feld für Feld unverändert.
  test('T11b Digitale Zielvereinbarung desselben Jahres: der Beurteilungsbogen legt eine neue Beurteilung an, die Zielvereinbarung bleibt unverändert', async ({ page, guard }) => {
    const zvId = 'goal_frieda_prev';
    await setDoc('teamAppraisals/' + zvId, {
      id: zvId, type: 'goals', status: 'completed', period: PREV_YEAR, employeeId: 'tm-frieda', employeeName: 'Frieda Geteilt', position: 'Controllerin',
      userId: ids.uidB, managerId: ids.uidB, managerName: 'Bernd Testmann', createdAt: `${PREV_YEAR}-01-15T09:00:00.000Z`, updatedAt: `${PREV_YEAR}-01-20T09:00:00.000Z`,
      formData: { employee: 'Frieda Geteilt', position: 'Controllerin', manager: 'Bernd Testmann', date: `${PREV_YEAR}-01-15`, plannedBonus: '' },
      goals: [{ id: 1, name: 'Abschluss beschleunigen', weight: 100, target: '5 Tage', type: 'performance' }], devGoals: [], devPlan: [],
    });
    const zvBefore = await readDoc('teamAppraisals/' + zvId);
    await on(page);
    await login(page, USERS.hr);
    await openNew(page, 'tm-frieda', PREV_YEAR, 'Bernd Testmann');
    await expect(page.getByTestId('sec-strengths')).toBeVisible();
    await expect(page.getByTestId('form-notice')).toHaveCount(0);
    await expect(page.getByTestId('form-notice-pdf')).toHaveCount(0);
    await expect(page.getByTestId('goals-existing-opened')).toHaveCount(0);
    const d = await saveNew(page, 'tm-frieda', PREV_YEAR, 'Sauberer Monatsabschluss');
    expect([d.type, d._docId.startsWith('appr_'), d.userId, d.managerId]).toEqual(['review', true, ids.uidB, ids.uidB]);
    for (const k of RUNTIME_AND_ZV) expect(k in d, k).toBe(false);
    await expect(page.getByTestId('goals-race')).toHaveCount(0);
    expect(await readDoc('teamAppraisals/' + zvId)).toEqual(zvBefore);
    expect(guard.errors).toEqual([]);
  });
});

// Besitzer Beurteilung B2: Infozeile für HR im Beurteilungsbogen (wie goals-owner-note aus Ziele-Nachtrag Z1). Nur
// Anzeige, nichts wird gespeichert. Nur bei einer NEUEN Beurteilung, die HR im Namen der Führungskraft anlegt, nur mit
// Schalter, nicht in der Leseprobe, nicht im Druck. Altbestand ohne verknüpfte Führungskraft: Hinweis statt Infozeile.
const note = (page) => page.getByTestId('review-owner-note');
const hint = (page) => page.getByTestId('review-owner-hint');
const noLine = async (page) => { await expect(note(page)).toHaveCount(0); await expect(hint(page)).toHaveCount(0); };
const NOTE_ANNA = 'Du legst diese Beurteilung im Namen von Anna Testleiterin an. Sie gehört danach Anna Testleiterin.';
const HINT = 'Diese Person hat keine verknüpfte Führungskraft. Trag den Namen im Feld „Führungskraft“ ein.';
// Altbestand: Team-Eintrag ohne userId (synthetische Testperson, nur im Test angelegt)
const OHNE = { name: 'Olga Ohneleitung', position: 'Lageristin', department: '', email: 'tm-ohne@test.local', accessCode: 'CODE-tm-ohne', createdAt: '2025-02-01T00:00:00.000Z', invitedAt: null, lastReminderAt: null };
const readonly = (page) => page.addInitScript(() => { try { window.sessionStorage.setItem('nw_web_readonly', '1'); } catch { /* ohne Speicher keine Leseprobe */ } });
// Rolle, Symbol nur Schmuck, im Druck ausgeblendet (danach wieder sichtbar)
async function lineBasics(page, el) {
  await expect(el).toHaveAttribute('role', 'note');
  await expect(el.locator('svg')).toHaveCount(1);
  await expect(el.locator('svg')).toHaveAttribute('aria-hidden', 'true');
  await page.emulateMedia({ media: 'print' });
  await expect(el).toBeHidden();
  await page.emulateMedia({ media: 'screen' });
  await expect(el).toBeVisible();
}

test.describe('Besitzer Beurteilung B2: Infozeile', () => {
  test('HR legt neu an: Infozeile „im Namen von“, nach dem Speichern „gehört“, nicht im Druck, nach dem Neuladen keine Zeile', async ({ page, guard }) => {
    await on(page);
    await login(page, USERS.hr);
    await openNew(page, 'tm-emil', YEAR, 'Anna Testleiterin');
    await expect(note(page)).toHaveText(NOTE_ANNA);
    await expect(hint(page)).toHaveCount(0);
    await lineBasics(page, note(page));
    expect(await axe(page)).toEqual([]);
    expect(await newReviewIds()).toEqual([]); // die Zeile selbst speichert nichts
    const d = await saveNew(page, 'tm-emil', YEAR, 'Kennt jede Anlage');
    expect([d.userId, d.managerId, d.managerName, d.formData.manager]).toEqual([ids.uidA, ids.uidA, 'Anna Testleiterin', 'Anna Testleiterin']);
    for (const k of RUNTIME_AND_ZV) expect(k in d, k).toBe(false);
    await expect(note(page)).toHaveText('Diese Beurteilung gehört Anna Testleiterin.');
    await expect(hint(page)).toHaveCount(0);
    await lineBasics(page, note(page));
    // Nach dem Neuladen ist es eine vorhandene Unterlage: keine Zeile mehr, Besitzer und Name bleiben
    await page.reload();
    await expect(strengths(page)).toHaveValue('Kennt jede Anlage', { timeout: 15000 });
    await expect(managerField(page)).toHaveValue('Anna Testleiterin');
    await noLine(page);
    expect((await reviewDocs('tm-emil', YEAR)).length).toBe(1);
    expect(guard.errors).toEqual([]);
  });

  test('Altbestand ohne verknüpfte Führungskraft: Hinweis statt Infozeile, auch nach dem Speichern, nicht im Druck', async ({ page, guard }) => {
    await setDoc('teamMembers/tm-ohne', OHNE);
    await on(page);
    await login(page, USERS.hr);
    await openNew(page, 'tm-ohne', YEAR, '');
    await expect(hint(page)).toHaveText(HINT);
    await expect(note(page)).toHaveCount(0);
    await lineBasics(page, hint(page));
    expect(await axe(page)).toEqual([]);
    const d = await saveNew(page, 'tm-ohne', YEAR, 'Ordnet das Lager');
    expect([d.userId, d.managerId, d.managerName, d.formData.manager]).toEqual([ids.uidHR, ids.uidHR, '', '']);
    await expect(hint(page)).toHaveText(HINT);
    await expect(note(page)).toHaveCount(0);
    expect(guard.errors).toEqual([]);
  });

  test('Keine Zeile ohne Schalter (HR wie heute)', async ({ page, guard }) => {
    await setDoc('teamMembers/tm-ohne', OHNE);
    await login(page, USERS.hr);
    await openNew(page, 'tm-emil', YEAR, 'HR Test');
    await noLine(page);
    await openNew(page, 'tm-ohne', YEAR, 'HR Test');
    await noLine(page);
    expect(await newReviewIds()).toEqual([]);
    expect(guard.errors).toEqual([]);
  });

  test('Keine Zeile für die Führungskraft, für Mitbeurteilende und bei vorhandener Beurteilung', async ({ page, guard }) => {
    await on(page);
    await login(page, USERS.managerA);
    await openNew(page, 'tm-emil', YEAR, 'Anna Testleiterin');
    await noLine(page);
    // Frieda gehört Bernd und ist mit Anna geteilt: bei Beurteilungen bleibt es wie heute, keine Zeile
    await openNew(page, 'tm-frieda', PREV_YEAR, 'Anna Testleiterin');
    await noLine(page);
    await logout(page);
    await login(page, USERS.hr);
    for (const url of [`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`, `/team/beurteilung?m=tm-david&jahr=${YEAR}`]) {
      await page.goto(url);
      await expect(firstGoal(page)).toHaveValue('Ausschuss reduzieren', { timeout: 15000 });
      await noLine(page);
    }
    // Gegenprobe im selben Lauf: HR und eine neue Beurteilung zeigen die Zeile (der Schalter wirkt)
    await openNew(page, 'tm-emil', YEAR, 'Anna Testleiterin');
    await expect(note(page)).toHaveText(NOTE_ANNA);
    expect(await newReviewIds()).toEqual([]);
    expect(guard.errors).toEqual([]);
  });

  test('Leseprobe: weder Infozeile noch Hinweis, es wird nichts angelegt', async ({ page, guard }) => {
    await setDoc('teamMembers/tm-ohne', OHNE);
    const before = JSON.stringify(await listDocs('teamAppraisals'));
    await on(page);
    await readonly(page);
    await login(page, USERS.hr);
    await page.goto(`/team/beurteilung?m=tm-emil&jahr=${YEAR}`);
    await expect(page.getByTestId('readonly-banner')).toBeVisible({ timeout: 15000 });
    await expect(managerField(page)).toHaveValue('Anna Testleiterin', { timeout: 15000 });
    await noLine(page);
    await openNew(page, 'tm-ohne', YEAR, '');
    await noLine(page);
    expect(JSON.stringify(await listDocs('teamAppraisals'))).toBe(before);
    expect(guard.errors).toEqual([]);
  });

  test('Handy 390 px: Infozeile und Hinweis umbrechen ohne waagrechtes Scrollen, auf Deutsch, Italienisch und Englisch', async ({ page, guard }) => {
    await setDoc('teamMembers/tm-ohne', OHNE);
    await on(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await login(page, USERS.hr);
    // waagrecht im Fenster, kein Überlauf, Text auf mehr als eine Zeile umbrochen
    const fits = async (el, lang) => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), lang).toBe(0);
      const box = await el.boundingBox();
      expect(box.x >= 0 && box.x + box.width <= 390, lang).toBe(true);
      expect(await el.evaluate((e) => e.scrollWidth <= e.clientWidth), lang).toBe(true);
      expect(await el.evaluate((e) => { const t = e.querySelector('span'); return t.getBoundingClientRect().height > 1.5 * parseFloat(getComputedStyle(t).lineHeight); }), lang).toBe(true);
    };
    for (const [lang, text, hintText] of [
      ['de', NOTE_ANNA, HINT],
      ['it', 'Crei questa valutazione a nome di Anna Testleiterin. In seguito appartiene a Anna Testleiterin.', 'Questa persona non ha un responsabile collegato. Inserisci il nome nel campo «Responsabile».'],
      ['en', 'You are creating this review on behalf of Anna Testleiterin. It will then belong to Anna Testleiterin.', 'This person has no linked manager. Enter the name in the “Manager” field.'],
    ]) {
      await page.evaluate((l) => localStorage.setItem('nw_web_lang', l), lang);
      await page.goto(`/team/beurteilung?m=tm-emil&jahr=${YEAR}`);
      await expect(note(page)).toHaveText(text, { timeout: 15000 });
      await fits(note(page), lang);
      await page.goto(`/team/beurteilung?m=tm-ohne&jahr=${YEAR}`);
      await expect(hint(page)).toHaveText(hintText, { timeout: 15000 });
      await fits(hint(page), lang);
    }
    expect(await newReviewIds()).toEqual([]);
    expect(guard.errors).toEqual([]);
  });
});
