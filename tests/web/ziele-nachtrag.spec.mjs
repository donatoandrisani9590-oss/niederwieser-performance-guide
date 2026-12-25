// Neue App, Ziele-Nachtrag (Entscheidungen des Auftraggebers vom 08.12.2026, Antworten 3 und 4, Interview Runde 1 bis 3):
// HR legt eine Zielvereinbarung an, auch nachträglich. Alles hinter dem Schalter NEXT_PUBLIC_NW_ZIELE_NACHTRAG; im Test
// der Browser-Schlüssel nw_web_ziele_nachtrag (nur Emulator). Testdaten nur synthetisch, Änderungen im Test per
// setDoc/patchDoc, nicht im Seed.
import { test, expect, seed, USERS, login, axe, readDoc, patchDoc, openOldApp } from './helpers.mjs';
import { YEAR, PREV_YEAR, NEXT_YEAR, listDocs, setDoc } from '../e2e/seed.mjs';

let ids;
test.beforeEach(async () => { ids = await seed(); });
const on = (page) => page.addInitScript(() => { try { window.sessionStorage.setItem('nw_web_ziele_nachtrag', '1'); } catch { /* ohne Speicher bleibt der Schalter aus */ } });
// Alle Zielvereinbarungen (digital) einer Person für ein Jahr, mit Kennung
async function goalDocs(memberId, year) {
  const out = [];
  for (const d of await listDocs('teamAppraisals')) {
    const id = d.name.split('/').pop();
    const x = await readDoc('teamAppraisals/' + id);
    if (x && x.employeeId === memberId && x.type === 'goals' && String(x.period) === String(year)) out.push({ ...x, _docId: id });
  }
  return out;
}
const managerField = (page) => page.getByTestId('sec-talk').getByLabel('Führungskraft', { exact: true });
const firstGoal = (page) => page.getByTestId('goal-rows').locator('> li').first().getByLabel('Ziel', { exact: true });
const saveDraft = (page) => page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
const repaired = (d) => Object.keys(d).filter((k) => /^_(autoR|r)epaired/.test(k));

test.describe('Besitzer', () => {
  test('HR legt über die Akte „Beginnen“ an: die Führungskraft steht im Bogen und besitzt die Zielvereinbarung', async ({ page, guard }) => {
    await on(page);
    await login(page, USERS.hr);
    await page.goto('/team/akte?m=tm-clara');
    await page.getByTestId('file-year-' + YEAR).getByTestId('file-goals-next').getByRole('link', { name: 'Beginnen' }).click();
    await expect(page).toHaveURL(new RegExp(`/team/ziele\\?m=tm-clara&jahr=${NEXT_YEAR}$`));
    await expect(managerField(page)).toHaveValue('Anna Testleiterin', { timeout: 15000 });
    const note = page.getByTestId('goals-owner-note');
    await expect(note).toHaveText('Du legst diese Zielvereinbarung im Namen von Anna Testleiterin an. Sie gehört danach Anna Testleiterin.');
    await expect(page.getByTestId('goals-owner-hint')).toHaveCount(0);
    expect(await axe(page)).toEqual([]);
    await firstGoal(page).fill('Lieferzeiten halten');
    await saveDraft(page);
    await expect.poll(async () => (await goalDocs('tm-clara', NEXT_YEAR)).length, { timeout: 10000 }).toBe(1);
    const [zv] = await goalDocs('tm-clara', NEXT_YEAR);
    expect([zv.userId, zv.managerId, zv.managerName, zv.formData.manager, zv.status, zv.lastEditedBy, zv.goals[0].name])
      .toEqual([ids.uidA, ids.uidA, 'Anna Testleiterin', 'Anna Testleiterin', 'draft', USERS.hr.email, 'Lieferzeiten halten']);
    // nur die bekannten Felder: keine Laufzeit-Angaben des Bogens, keine Reparatur-Spuren, nie der HR-Name
    for (const k of ['onBehalf', 'noOwner', 'hrCreatedAt', 'hrCreatedBy', 'prefilledFromSelfId']) expect(k in zv, k).toBe(false);
    expect(repaired(zv)).toEqual([]);
    expect(JSON.stringify(zv)).not.toContain('HR Test');
    await expect(note).toHaveText('Diese Zielvereinbarung gehört Anna Testleiterin.');
    // Nach dem Neuladen ist es eine vorhandene Unterlage: keine Infozeile mehr, Besitzer und Name bleiben
    await page.reload();
    await expect(managerField(page)).toHaveValue('Anna Testleiterin', { timeout: 15000 });
    await expect(firstGoal(page)).toHaveValue('Lieferzeiten halten');
    await expect(page.getByTestId('goals-owner-note')).toHaveCount(0);
    expect(guard.errors).toEqual([]);
  });

  test('Früheres Jahr: die heutige Führungskraft besitzt die Zielvereinbarung; ohne Profilnamen kommt der Name aus ihren Unterlagen', async ({ page, guard }) => {
    // Bernds Konto-Eintrag ohne Namen: der Name kommt aus seiner Beurteilung von Frieda (Feld „Führungskraft“)
    await setDoc(`registeredUsers/${ids.uidB}`, { email: USERS.managerB.email, uid: ids.uidB, createdAt: '2025-01-10T00:00:00.000Z' });
    await on(page);
    await login(page, USERS.hr);
    await page.goto(`/team/ziele?m=tm-frieda&jahr=${PREV_YEAR}`);
    await expect(managerField(page)).toHaveValue('Bernd Testmann', { timeout: 15000 });
    await expect(page.getByTestId('goals-owner-note')).toHaveText('Du legst diese Zielvereinbarung im Namen von Bernd Testmann an. Sie gehört danach Bernd Testmann.');
    await firstGoal(page).fill('Abschluss beschleunigen');
    await saveDraft(page);
    await expect.poll(async () => (await goalDocs('tm-frieda', PREV_YEAR)).length, { timeout: 10000 }).toBe(1);
    const [zv] = await goalDocs('tm-frieda', PREV_YEAR);
    expect([zv.userId, zv.managerId, zv.managerName, zv.formData.manager, String(zv.period)]).toEqual([ids.uidB, ids.uidB, 'Bernd Testmann', 'Bernd Testmann', PREV_YEAR]);
    await expect(page.getByTestId('goals-owner-note')).toHaveText('Diese Zielvereinbarung gehört Bernd Testmann.');
    expect(guard.errors).toEqual([]);
  });

  test('Person ohne verknüpfte Führungskraft: Besitz bleibt bei HR, Feld „Führungskraft“ leer mit Hinweis, auch nach erneutem Öffnen nie der HR-Name', async ({ page, guard }) => {
    const { userId, ...rest } = await readDoc('teamMembers/tm-clara');
    expect(userId).toBe(ids.uidA);
    await setDoc('teamMembers/tm-clara', rest); // Altbestand: der Eintrag hat keine userId
    await on(page);
    await login(page, USERS.hr);
    await page.goto(`/team/ziele?m=tm-clara&jahr=${NEXT_YEAR}`);
    const hint = page.getByTestId('goals-owner-hint');
    // Besitzer Beurteilung B2: derselbe Hinweis wie im Beurteilungsbogen (eine Komponente, ein Text für beide Bögen)
    await expect(hint).toHaveText('Diese Person hat keine verknüpfte Führungskraft. Trag den Namen im Feld „Führungskraft“ ein.', { timeout: 15000 });
    await expect(page.getByTestId('goals-owner-note')).toHaveCount(0);
    await expect(managerField(page)).toHaveValue('');
    expect(await axe(page)).toEqual([]);
    await firstGoal(page).fill('Lieferzeiten halten');
    await saveDraft(page);
    await expect.poll(async () => (await goalDocs('tm-clara', NEXT_YEAR)).length, { timeout: 10000 }).toBe(1);
    let [zv] = await goalDocs('tm-clara', NEXT_YEAR);
    expect([zv.userId, zv.managerId, zv.managerName, zv.formData.manager]).toEqual([ids.uidHR, ids.uidHR, '', '']);
    expect(JSON.stringify(zv)).not.toContain('HR Test');
    await expect(hint).toBeVisible();
    const first = zv._docId;
    // Besitzer Beurteilung B1, Nachbesserung nach Prüfung: HR öffnet die gespeicherte Zielvereinbarung später erneut
    // (Adresse ohne Kennung, jetzt eine vorhandene Unterlage) und speichert ohne Eintrag. Feld und managerName bleiben
    // leer, nie der HR-Name.
    await page.goto(`/team/ziele?m=tm-clara&jahr=${NEXT_YEAR}`);
    await expect(firstGoal(page)).toHaveValue('Lieferzeiten halten', { timeout: 15000 });
    await expect(managerField(page)).toHaveValue('');
    await firstGoal(page).fill('Lieferzeiten halten und messen');
    await saveDraft(page);
    await expect.poll(async () => (await goalDocs('tm-clara', NEXT_YEAR))[0].goals[0].name, { timeout: 10000 }).toBe('Lieferzeiten halten und messen');
    [zv] = await goalDocs('tm-clara', NEXT_YEAR);
    expect([zv._docId, zv.userId, zv.managerId, zv.managerName, zv.formData.manager]).toEqual([first, ids.uidHR, ids.uidHR, '', '']);
    expect(JSON.stringify(zv)).not.toContain('HR Test');
    // HR trägt den Namen selbst ein: er steht wie bisher auch in managerName; der Besitz bleibt bei HR
    await managerField(page).fill('Lea Leitung');
    await saveDraft(page);
    await expect.poll(async () => (await goalDocs('tm-clara', NEXT_YEAR))[0].formData.manager, { timeout: 10000 }).toBe('Lea Leitung');
    [zv] = await goalDocs('tm-clara', NEXT_YEAR);
    expect([zv._docId, zv.userId, zv.managerId, zv.managerName]).toEqual([first, ids.uidHR, ids.uidHR, 'Lea Leitung']);
    expect(JSON.stringify(zv)).not.toContain('HR Test');
    expect((await goalDocs('tm-clara', NEXT_YEAR)).length).toBe(1);
    expect(guard.errors).toEqual([]);
  });

  test('Mitbeurteilende öffnen eine vorhandene Zielvereinbarung mit leerem Namen: nie der eigene Name', async ({ page, guard }) => {
    // Besitzer Beurteilung B1, Nachbesserung nach Prüfung: Friedas Zielvereinbarung gehört Bernd, der Name blieb leer
    // (z. B. leere Namenskette beim Anlegen). Anna steht in Friedas Teilen-Liste und speichert weiter.
    await setDoc('teamAppraisals/ap-frieda-goals-next', {
      id: 'ap-frieda-goals-next', type: 'goals', status: 'draft', period: NEXT_YEAR, employeeId: 'tm-frieda', employeeName: 'Frieda Geteilt',
      position: 'Controllerin', userId: ids.uidB, managerId: ids.uidB, managerName: '', createdAt: `${YEAR}-12-01T09:00:00.000Z`, updatedAt: `${YEAR}-12-01T09:00:00.000Z`,
      formData: { employee: 'Frieda Geteilt', position: 'Controllerin', manager: '', date: `${YEAR}-12-01`, plannedBonus: '' },
      goals: [{ id: 101, name: 'Abschluss beschleunigen', weight: 100, target: '', type: 'performance' }], devGoals: [], devPlan: [],
    });
    await on(page);
    await login(page, USERS.managerA);
    await page.goto(`/team/ziele?m=tm-frieda&jahr=${NEXT_YEAR}`);
    await expect(firstGoal(page)).toHaveValue('Abschluss beschleunigen', { timeout: 15000 });
    await expect(managerField(page)).toHaveValue('');
    await firstGoal(page).fill('Abschluss in 3 Tagen');
    await saveDraft(page);
    await expect.poll(async () => (await readDoc('teamAppraisals/ap-frieda-goals-next')).goals[0].name, { timeout: 10000 }).toBe('Abschluss in 3 Tagen');
    const zv = await readDoc('teamAppraisals/ap-frieda-goals-next');
    expect([zv.userId, zv.managerId, zv.managerName, zv.formData.manager, zv.lastEditedBy]).toEqual([ids.uidB, ids.uidB, '', '', USERS.managerA.email]);
    expect(JSON.stringify(zv)).not.toContain('Anna Testleiterin');
    expect((await goalDocs('tm-frieda', NEXT_YEAR)).length).toBe(1);
    expect(guard.errors).toEqual([]);
  });

  test('Vorhandene Zielvereinbarung: Besitzer und Name bleiben, auch ohne userId und managerId keine Korrektur', async ({ page, guard }) => {
    // a) fremder Besitzer
    await patchDoc('teamAppraisals/ap-emil-goals-next', { status: 'draft', userId: ids.uidB, managerId: ids.uidB, managerName: 'Fremde Leitung', formData: { employee: 'Emil Probe', manager: 'Fremde Leitung' } });
    await on(page);
    await login(page, USERS.hr);
    await page.goto(`/team/ziele?m=tm-emil&jahr=${NEXT_YEAR}`);
    await expect(managerField(page)).toHaveValue('Fremde Leitung', { timeout: 15000 });
    await expect(page.getByTestId('goals-owner-note')).toHaveCount(0);
    await expect(page.getByTestId('goals-owner-hint')).toHaveCount(0);
    await page.getByTestId('sec-talk').getByLabel(/Bonus/).fill('1000');
    await saveDraft(page);
    await expect.poll(async () => (await readDoc('teamAppraisals/ap-emil-goals-next')).formData.plannedBonus, { timeout: 10000 }).toBe('1000');
    let d = await readDoc('teamAppraisals/ap-emil-goals-next');
    expect([d.userId, d.managerId, d.managerName, d.formData.manager]).toEqual([ids.uidB, ids.uidB, 'Fremde Leitung', 'Fremde Leitung']);
    expect((await goalDocs('tm-emil', NEXT_YEAR)).length).toBe(1);

    // b) Alt-Unterlage ohne userId und managerId: wird nicht als neu behandelt, gespeichert wie ohne Schalter (heute: HR)
    const { userId, managerId, ...rest } = await readDoc('teamAppraisals/ap-emil-goals-next');
    expect([userId, managerId]).toEqual([ids.uidB, ids.uidB]);
    await setDoc('teamAppraisals/ap-emil-goals-next', { ...rest, managerName: 'Testleitung', formData: { employee: 'Emil Probe', manager: 'Testleitung' } });
    await page.goto(`/team/ziele?m=tm-emil&jahr=${NEXT_YEAR}`);
    await expect(managerField(page)).toHaveValue('Testleitung', { timeout: 15000 });
    await expect(page.getByTestId('goals-owner-note')).toHaveCount(0);
    await page.getByTestId('sec-talk').getByLabel(/Bonus/).fill('2000');
    await saveDraft(page);
    await expect.poll(async () => (await readDoc('teamAppraisals/ap-emil-goals-next')).formData.plannedBonus, { timeout: 10000 }).toBe('2000');
    d = await readDoc('teamAppraisals/ap-emil-goals-next');
    expect([d.userId, d.managerId, d.managerName, d.formData.manager]).toEqual([ids.uidHR, ids.uidHR, 'Testleitung', 'Testleitung']);
    expect(guard.errors).toEqual([]);
  });

  test('Die Führungskraft legt an: wie bisher, keine Infozeile', async ({ page, guard }) => {
    await on(page);
    await login(page, USERS.managerA);
    await page.goto(`/team/ziele?m=tm-clara&jahr=${NEXT_YEAR}`);
    await expect(managerField(page)).toHaveValue('Anna Testleiterin', { timeout: 15000 });
    await expect(page.getByTestId('goals-owner-note')).toHaveCount(0);
    await expect(page.getByTestId('goals-owner-hint')).toHaveCount(0);
    await firstGoal(page).fill('Lieferzeiten halten');
    await saveDraft(page);
    await expect.poll(async () => (await goalDocs('tm-clara', NEXT_YEAR)).length, { timeout: 10000 }).toBe(1);
    const [zv] = await goalDocs('tm-clara', NEXT_YEAR);
    expect([zv.userId, zv.managerId, zv.managerName, zv.formData.manager, zv.lastEditedBy]).toEqual([ids.uidA, ids.uidA, 'Anna Testleiterin', 'Anna Testleiterin', USERS.managerA.email]);
    await expect(page.getByTestId('goals-owner-note')).toHaveCount(0);
    expect(guard.errors).toEqual([]);
  });

  test('Mitbeurteilende legen im Namen der Führungskraft an: Bernd besitzt Friedas Zielvereinbarung, nie Annas Name', async ({ page, guard }) => {
    await on(page);
    await login(page, USERS.managerA); // Anna steht in Friedas Teilen-Liste, Frieda gehört Bernd
    await page.goto(`/team/ziele?m=tm-frieda&jahr=${NEXT_YEAR}`);
    await expect(managerField(page)).toHaveValue('Bernd Testmann', { timeout: 15000 });
    const note = page.getByTestId('goals-owner-note');
    await expect(note).toHaveText('Du legst diese Zielvereinbarung im Namen von Bernd Testmann an. Sie gehört danach Bernd Testmann.');
    await firstGoal(page).fill('Abschluss beschleunigen');
    await saveDraft(page);
    await expect.poll(async () => (await goalDocs('tm-frieda', NEXT_YEAR)).length, { timeout: 10000 }).toBe(1);
    const [zv] = await goalDocs('tm-frieda', NEXT_YEAR);
    expect([zv.userId, zv.managerId, zv.managerName, zv.formData.manager, zv.lastEditedBy]).toEqual([ids.uidB, ids.uidB, 'Bernd Testmann', 'Bernd Testmann', USERS.managerA.email]);
    expect(JSON.stringify(zv)).not.toContain('Anna Testleiterin');
    await expect(note).toHaveText('Diese Zielvereinbarung gehört Bernd Testmann.');
    // Anna speichert danach weiter in dieselbe Unterlage (Teilen-Liste), der Besitzer bleibt Bernd
    await firstGoal(page).fill('Abschluss in 3 Tagen');
    await saveDraft(page);
    await expect.poll(async () => (await goalDocs('tm-frieda', NEXT_YEAR))[0].goals[0].name, { timeout: 10000 }).toBe('Abschluss in 3 Tagen');
    const [again] = await goalDocs('tm-frieda', NEXT_YEAR);
    expect([again._docId, again.userId, again.managerId]).toEqual([zv._docId, ids.uidB, ids.uidB]);
    expect(guard.errors).toEqual([]);
  });

  test('Bisherige App: repariert die neue Zielvereinbarung nicht (Kontroll-Unterlagen werden repariert)', async ({ page, browser, guard }) => {
    await on(page);
    await login(page, USERS.hr);
    await page.goto(`/team/ziele?m=tm-clara&jahr=${NEXT_YEAR}`);
    await expect(managerField(page)).toHaveValue('Anna Testleiterin', { timeout: 15000 });
    await firstGoal(page).fill('Lieferzeiten halten');
    await saveDraft(page);
    await expect.poll(async () => (await goalDocs('tm-clara', NEXT_YEAR)).length, { timeout: 10000 }).toBe(1);
    const [zv] = await goalDocs('tm-clara', NEXT_YEAR);
    const path = 'teamAppraisals/' + zv._docId;
    const before = await readDoc(path);

    // HR in der bisherigen App, Kontroll-Unterlage mit HR als Besitzer. Die Reparatur v94 läuft je Seitenaufruf
    // höchstens einmal und entfällt, wenn binnen 2 s weitere Daten eintreffen (bisheriges Verhalten, bleibt so). Läuft
    // sie nicht, repariert HR über „Analyse & Bericht anzeigen“ (dieselbe Prüfung, von Hand). Die Zählung daneben nutzt
    // dieselbe Prüfung ohne Zeitfenster: Am Ende gilt keine Unterlage als falsch zugeordnet, auch die neue nicht.
    const control = (id, emp, owner) => setDoc('teamAppraisals/' + id, { id, type: 'goals', status: 'draft', period: PREV_YEAR, employeeId: emp.id, employeeName: emp.name, userId: owner, managerId: owner, managerName: 'Kontrolle', createdAt: '2025-11-01T00:00:00.000Z', updatedAt: '2025-11-01T00:00:00.000Z', goals: [] });
    await control('ap-kontrolle-hr', { id: 'tm-emil', name: 'Emil Probe' }, ids.uidHR);
    const oldHr = await openOldApp(browser, USERS.hr);
    const auto = await expect.poll(async () => (await readDoc('teamAppraisals/ap-kontrolle-hr'))._autoRepairedBy, { timeout: 6000 }).toBe('system_auto_repair_v94').then(() => true, () => false);
    await oldHr.getByText('HR Dashboard', { exact: true }).first().click();
    await oldHr.getByRole('tab', { name: 'Backup & Restore' }).click();
    const wrong = oldHr.getByText(/^\(\d+ mit falscher Zuordnung von \d+ gesamt\)$/);
    if (!auto) {
      await expect(wrong).toHaveText(/^\(1 mit falscher Zuordnung/);
      oldHr.removeAllListeners('dialog');
      oldHr.on('dialog', (d) => d.accept().catch(() => {}));
      await oldHr.getByRole('button', { name: 'Analyse & Bericht anzeigen' }).click();
    }
    await expect.poll(async () => (await readDoc('teamAppraisals/ap-kontrolle-hr')).userId, { timeout: 15000 }).toBe(ids.uidA);
    await expect(wrong).toHaveText(/^\(0 mit falscher Zuordnung/);
    expect(oldHr.__blocked).toEqual([]);
    await oldHr.context().close();
    expect(await readDoc(path)).toEqual(before);

    // Führungskraft in der bisherigen App: die Rückfall-Suche über employeeId repariert nur fremde Unterlagen
    await control('ap-kontrolle-fk', { id: 'tm-clara', name: 'Clara Beispiel' }, ids.uidB);
    const oldA = await openOldApp(browser, USERS.managerA);
    await expect.poll(async () => (await readDoc('teamAppraisals/ap-kontrolle-fk'))._autoRepairedBy, { timeout: 20000 }).toBe('manager_fallback_query');
    expect(oldA.__blocked).toEqual([]);
    await oldA.context().close();
    const after = await readDoc(path);
    expect(after).toEqual(before);
    expect(repaired(after)).toEqual([]);
    expect([after.userId, after.managerId]).toEqual([ids.uidA, ids.uidA]);
    expect(guard.errors).toEqual([]);
  });

  test('Leseprobe: weder Infozeile noch Hinweis, ein Speicherversuch legt nichts an', async ({ page, guard }) => {
    await on(page);
    await page.addInitScript(() => { try { window.sessionStorage.setItem('nw_web_readonly', '1'); } catch { /* ohne Speicher keine Leseprobe */ } });
    const before = JSON.stringify(await listDocs('teamAppraisals'));
    // Zuerst Altbestand ohne verknüpfte Führungskraft (sonst stünde der Hinweis da), noch ohne Eingabe
    const member = await readDoc('teamMembers/tm-clara');
    const { userId, ...rest } = member;
    expect(userId).toBe(ids.uidA);
    await setDoc('teamMembers/tm-clara', rest);
    await login(page, USERS.hr);
    await page.goto(`/team/ziele?m=tm-clara&jahr=${NEXT_YEAR}`);
    await expect(page.getByTestId('readonly-banner')).toBeVisible({ timeout: 15000 });
    await expect(managerField(page)).toHaveValue('', { timeout: 15000 });
    await expect(page.getByTestId('goals-owner-hint')).toHaveCount(0);
    await expect(page.getByTestId('goals-owner-note')).toHaveCount(0);
    // Verknüpfte Führungskraft: der Bogen nennt sie wie mit Schalter, nur die Infozeile entfällt
    await setDoc('teamMembers/tm-clara', member);
    await page.reload();
    await expect(managerField(page)).toHaveValue('Anna Testleiterin', { timeout: 15000 });
    await expect(page.getByTestId('goals-owner-note')).toHaveCount(0);
    await expect(page.getByTestId('goals-owner-hint')).toHaveCount(0);
    await firstGoal(page).fill('Lieferzeiten halten');
    await saveDraft(page);
    await expect(page.getByText(/^Nicht gespeichert: Es ist ein Fehler aufgetreten\./)).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('goals-owner-note')).toHaveCount(0);
    expect(await goalDocs('tm-clara', NEXT_YEAR)).toEqual([]);
    expect(JSON.stringify(await listDocs('teamAppraisals'))).toBe(before);
    expect(guard.errors).toEqual([]);
  });

  test('Ohne Schalter: HR legt an wie heute (HR besitzt die Zielvereinbarung, keine Infozeile)', async ({ page, guard }) => {
    await login(page, USERS.hr);
    await page.goto(`/team/ziele?m=tm-clara&jahr=${NEXT_YEAR}`);
    await expect(managerField(page)).toHaveValue('HR Test', { timeout: 15000 });
    await expect(page.getByTestId('goals-owner-note')).toHaveCount(0);
    await expect(page.getByTestId('goals-owner-hint')).toHaveCount(0);
    await firstGoal(page).fill('Lieferzeiten halten');
    await saveDraft(page);
    await expect.poll(async () => (await goalDocs('tm-clara', NEXT_YEAR)).length, { timeout: 10000 }).toBe(1);
    const [zv] = await goalDocs('tm-clara', NEXT_YEAR);
    expect([zv.userId, zv.managerId, zv.managerName, zv.formData.manager]).toEqual([ids.uidHR, ids.uidHR, 'HR Test', 'HR Test']);
    expect(guard.errors).toEqual([]);
  });
});

// Ziele-Nachtrag Z2: keine doppelte digitale Zielvereinbarung. Nur im Weg im Namen der Führungskraft (HR, bei der ZV wie
// in Z1 auch Mitbeurteilende), nur mit Schalter, nur im Zielvereinbarungsbogen. Vor dem Anlegen wird der Server gefragt:
// Eine vorhandene digitale Zielvereinbarung wird geöffnet; liegt nur ein PDF vor, kommt ein Hinweis, das Anlegen bleibt
// erlaubt und das PDF unverändert. Vor dem ersten Schreiben wird noch einmal gefragt.
const OPENED = (y) => `Für ${y} gibt es schon eine Zielvereinbarung. Du siehst hier die vorhandene, es wird keine zweite angelegt.`;
const PDF_HINT = 'Für dieses Jahr liegt die Zielvereinbarung schon als PDF vor. Du kannst sie zusätzlich digital anlegen, das PDF bleibt unverändert.';
const RACE = (y) => `Für ${y} hat inzwischen jemand eine Zielvereinbarung angelegt. Damit es keine zweite gibt, wurde nichts gespeichert.`;
// Zielvereinbarung als PDF (wie die PDF-Ablage sie speichert), synthetisch
async function goalsPdf(memberId, name, year, owner) {
  const id = `goals_pdf_${memberId}_${year}`;
  await setDoc('teamAppraisals/' + id, {
    id, type: 'goals_pdf', isPdfUpload: true, pdfFileName: 'ziele.pdf', pdfUrl: 'https://example.invalid/ziele.pdf', storagePath: null, pdfSize: 1000,
    storageMethod: 'base64_firestore', employeeId: memberId, employeeName: name, position: '', department: '', userId: owner, period: year,
    status: 'pdf_uploaded', uploadedBy: USERS.managerA.email, uploadedAt: '2025-11-01T00:00:00.000Z', createdAt: '2025-11-01T00:00:00.000Z',
  });
  return id;
}
// Rolle, nicht im Druck (danach wieder sichtbar)
async function noteBasics(page, el) {
  await expect(el).toHaveAttribute('role', 'note');
  await page.emulateMedia({ media: 'print' });
  await expect(el).toBeHidden();
  await page.emulateMedia({ media: 'screen' });
  await expect(el).toBeVisible();
}

test.describe('Doppelt', () => {
  test('Vorhandene digitale Zielvereinbarung: die Adresse ohne Kennung öffnet sie mit Infozeile, keine zweite', async ({ page, guard }) => {
    await patchDoc('teamAppraisals/ap-emil-goals-next', { status: 'draft' });
    await on(page);
    await login(page, USERS.hr);
    await page.goto(`/team/ziele?m=tm-emil&jahr=${NEXT_YEAR}`);
    const opened = page.getByTestId('goals-existing-opened');
    await expect(opened).toHaveText(OPENED(NEXT_YEAR), { timeout: 15000 });
    await expect(firstGoal(page)).toHaveValue('Neue Anlage einfahren');
    await expect(page.getByTestId('goals-owner-note')).toHaveCount(0);
    await expect(page.getByTestId('form-notice-pdf')).toHaveCount(0);
    await noteBasics(page, opened);
    expect(await axe(page)).toEqual([]);
    await page.getByTestId('sec-talk').getByLabel(/Bonus/).fill('1500');
    await saveDraft(page);
    await expect.poll(async () => (await readDoc('teamAppraisals/ap-emil-goals-next')).formData?.plannedBonus, { timeout: 10000 }).toBe('1500');
    const d = await readDoc('teamAppraisals/ap-emil-goals-next');
    expect([d.userId, d.managerId, d.type]).toEqual([ids.uidA, ids.uidA, 'goals']);
    expect((await goalDocs('tm-emil', NEXT_YEAR)).map((x) => x._docId)).toEqual(['ap-emil-goals-next']);
    // Über die Kennung geöffnet: keine Infozeile (dort wird nichts gesucht)
    await page.goto(`/team/ziele?m=tm-emil&jahr=${NEXT_YEAR}&id=ap-emil-goals-next`);
    await expect(page.getByTestId('sec-talk').getByLabel(/Bonus/)).toHaveValue('1500', { timeout: 15000 });
    await expect(opened).toHaveCount(0);
    expect(guard.errors).toEqual([]);
  });

  test('Mitbeurteilende: die vorhandene Zielvereinbarung wird ebenfalls geöffnet, mit Infozeile', async ({ page, guard }) => {
    await setDoc('teamAppraisals/ap-frieda-goals-next', {
      id: 'ap-frieda-goals-next', type: 'goals', status: 'draft', period: NEXT_YEAR, employeeId: 'tm-frieda', employeeName: 'Frieda Geteilt',
      position: 'Controllerin', userId: ids.uidB, managerId: ids.uidB, managerName: 'Bernd Testmann', createdAt: `${YEAR}-12-01T09:00:00.000Z`, updatedAt: `${YEAR}-12-01T09:00:00.000Z`,
      formData: { employee: 'Frieda Geteilt', position: 'Controllerin', manager: 'Bernd Testmann', date: `${YEAR}-12-01`, plannedBonus: '' },
      goals: [{ id: 101, name: 'Abschluss beschleunigen', weight: 100, target: '', type: 'performance' }], devGoals: [], devPlan: [],
    });
    await on(page);
    await login(page, USERS.managerA); // Anna steht in Friedas Teilen-Liste
    await page.goto(`/team/ziele?m=tm-frieda&jahr=${NEXT_YEAR}`);
    await expect(page.getByTestId('goals-existing-opened')).toHaveText(OPENED(NEXT_YEAR), { timeout: 15000 });
    await expect(firstGoal(page)).toHaveValue('Abschluss beschleunigen');
    await expect(page.getByTestId('goals-owner-note')).toHaveCount(0);
    expect((await goalDocs('tm-frieda', NEXT_YEAR)).length).toBe(1);
    expect(guard.errors).toEqual([]);
  });

  test('Nur ein PDF: Hinweis statt Stopp, HR legt die digitale Zielvereinbarung an, das PDF bleibt unverändert', async ({ page, guard }) => {
    const pdfId = await goalsPdf('tm-clara', 'Clara Beispiel', YEAR, ids.uidA);
    const pdfBefore = await readDoc('teamAppraisals/' + pdfId);
    expect(await goalDocs('tm-clara', YEAR)).toEqual([]);
    await on(page);
    await login(page, USERS.hr);
    await page.goto(`/team/ziele?m=tm-clara&jahr=${YEAR}`);
    const hint = page.getByTestId('form-notice-pdf');
    await expect(hint).toHaveText(PDF_HINT, { timeout: 15000 });
    await expect(page.getByTestId('form-notice')).toHaveCount(0);
    await expect(page.getByTestId('goals-existing-opened')).toHaveCount(0);
    await expect(managerField(page)).toHaveValue('Anna Testleiterin');
    await expect(page.getByTestId('goals-owner-note')).toBeVisible();
    await noteBasics(page, hint);
    expect(await axe(page)).toEqual([]);
    await firstGoal(page).fill('Einkaufsvolumen bündeln');
    await saveDraft(page);
    await expect.poll(async () => (await goalDocs('tm-clara', YEAR)).length, { timeout: 10000 }).toBe(1);
    const [z] = await goalDocs('tm-clara', YEAR);
    expect([z.type, z.status, String(z.period), z.userId, z.managerId, z.goals[0].name, z._docId.startsWith('goal_'), z.isPdfUpload])
      .toEqual(['goals', 'draft', YEAR, ids.uidA, ids.uidA, 'Einkaufsvolumen bündeln', true, undefined]);
    expect(await readDoc('teamAppraisals/' + pdfId)).toEqual(pdfBefore);
    // Jetzt gibt es die digitale: der Hinweis entfällt
    await expect(hint).toHaveCount(0);
    // Erneut über die Adresse: die digitale wird geöffnet, kein PDF-Hinweis, keine zweite
    await page.goto(`/team/ziele?m=tm-clara&jahr=${YEAR}`);
    await expect(page.getByTestId('goals-existing-opened')).toHaveText(OPENED(YEAR), { timeout: 15000 });
    await expect(firstGoal(page)).toHaveValue('Einkaufsvolumen bündeln');
    await expect(hint).toHaveCount(0);
    await firstGoal(page).fill('Einkaufsvolumen bündeln und messen');
    await saveDraft(page);
    await expect.poll(async () => (await readDoc('teamAppraisals/' + z._docId)).goals[0].name, { timeout: 10000 }).toBe('Einkaufsvolumen bündeln und messen');
    expect((await goalDocs('tm-clara', YEAR)).map((x) => x._docId)).toEqual([z._docId]);
    expect(await readDoc('teamAppraisals/' + pdfId)).toEqual(pdfBefore);
    expect(guard.errors).toEqual([]);
  });

  test('Wettlauf: inzwischen angelegt, vor dem ersten Schreiben erneut geprüft, nichts geschrieben, die vorhandene öffnen', async ({ page, guard }) => {
    await on(page);
    await login(page, USERS.hr);
    await page.goto(`/team/ziele?m=tm-clara&jahr=${NEXT_YEAR}`);
    await expect(managerField(page)).toHaveValue('Anna Testleiterin', { timeout: 15000 });
    await firstGoal(page).fill('Lieferzeiten halten');
    // Jemand legt gleichzeitig an (z. B. in der bisherigen App)
    await setDoc('teamAppraisals/ap-clara-goals-race', {
      id: 'ap-clara-goals-race', type: 'goals', status: 'draft', period: NEXT_YEAR, employeeId: 'tm-clara', employeeName: 'Clara Beispiel',
      position: 'Sachbearbeiterin Einkauf', userId: ids.uidA, managerId: ids.uidA, managerName: 'Anna Testleiterin', createdAt: `${YEAR}-12-01T09:00:00.000Z`, updatedAt: `${YEAR}-12-01T09:00:00.000Z`,
      formData: { employee: 'Clara Beispiel', position: 'Sachbearbeiterin Einkauf', manager: 'Anna Testleiterin', date: `${YEAR}-12-01`, plannedBonus: '' },
      goals: [{ id: 7, name: 'Wareneingang prüfen', weight: 100, target: '', type: 'performance' }], devGoals: [], devPlan: [],
    });
    const other = await readDoc('teamAppraisals/ap-clara-goals-race');
    await saveDraft(page);
    const race = page.getByTestId('goals-race');
    await expect(race).toContainText(RACE(NEXT_YEAR), { timeout: 15000 });
    const dialog = page.getByRole('dialog', { name: 'Zielvereinbarung gibt es schon' });
    await expect(dialog).toBeVisible();
    expect(await axe(page)).toEqual([]);
    expect((await goalDocs('tm-clara', NEXT_YEAR)).map((x) => x._docId)).toEqual(['ap-clara-goals-race']);
    // „Zurück“: die Eingaben bleiben im Bogen, weiter nicht gespeichert
    await dialog.getByRole('button', { name: 'Zurück' }).click();
    await expect(race).toHaveCount(0);
    await expect(firstGoal(page)).toHaveValue('Lieferzeiten halten');
    await expect(page.getByTestId('form-dirty')).toHaveText('Nicht gespeicherte Änderungen');
    // Erneut speichern: wieder gefragt, wieder nichts geschrieben; „Vorhandene öffnen“ öffnet sie über die Kennung
    await saveDraft(page);
    await expect(race).toBeVisible({ timeout: 15000 });
    await dialog.getByRole('button', { name: 'Vorhandene öffnen' }).click();
    await expect(page).toHaveURL(new RegExp(`/team/ziele\\?m=tm-clara&jahr=${NEXT_YEAR}&id=ap-clara-goals-race$`));
    await expect(firstGoal(page)).toHaveValue('Wareneingang prüfen', { timeout: 15000 });
    expect((await goalDocs('tm-clara', NEXT_YEAR)).map((x) => x._docId)).toEqual(['ap-clara-goals-race']);
    expect(await readDoc('teamAppraisals/ap-clara-goals-race')).toEqual(other);
    expect(guard.errors).toEqual([]);
  });

  test('Wettlauf mit einem PDF: kein Stopp, die digitale Zielvereinbarung wird gespeichert, das PDF bleibt (Wächter)', async ({ page, guard }) => {
    await on(page);
    await login(page, USERS.hr);
    await page.goto(`/team/ziele?m=tm-clara&jahr=${NEXT_YEAR}`);
    await expect(managerField(page)).toHaveValue('Anna Testleiterin', { timeout: 15000 });
    await expect(page.getByTestId('form-notice-pdf')).toHaveCount(0);
    await firstGoal(page).fill('Lieferzeiten halten');
    const pdfId = await goalsPdf('tm-clara', 'Clara Beispiel', NEXT_YEAR, ids.uidA);
    const pdfBefore = await readDoc('teamAppraisals/' + pdfId);
    await saveDraft(page);
    await expect.poll(async () => (await goalDocs('tm-clara', NEXT_YEAR)).length, { timeout: 10000 }).toBe(1);
    await expect(page.getByTestId('goals-race')).toHaveCount(0);
    expect((await goalDocs('tm-clara', NEXT_YEAR))[0].goals[0].name).toBe('Lieferzeiten halten');
    expect(await readDoc('teamAppraisals/' + pdfId)).toEqual(pdfBefore);
    expect(guard.errors).toEqual([]);
  });

  // Z2 Nachbesserung nach Prüfung: Leseprobe mit Schalter (PDF-Hinweis entfällt, nichts wird angelegt)
  test('Leseprobe: kein PDF-Hinweis, ein Speicherversuch legt nichts an, das PDF bleibt; die Infozeile zur vorhandenen steht', async ({ page, guard }) => {
    const pdfId = await goalsPdf('tm-clara', 'Clara Beispiel', YEAR, ids.uidA);
    const pdfBefore = await readDoc('teamAppraisals/' + pdfId);
    const before = JSON.stringify(await listDocs('teamAppraisals'));
    await on(page);
    await page.addInitScript(() => { try { window.sessionStorage.setItem('nw_web_readonly', '1'); } catch { /* ohne Speicher keine Leseprobe */ } });
    await login(page, USERS.hr);
    // Vorhandene digitale: auch in der Leseprobe geöffnet, die Infozeile sagt nur, was zu sehen ist
    await page.goto(`/team/ziele?m=tm-emil&jahr=${NEXT_YEAR}`);
    await expect(page.getByTestId('readonly-banner')).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('goals-existing-opened')).toHaveText(OPENED(NEXT_YEAR), { timeout: 15000 });
    await expect(firstGoal(page)).toHaveValue('Neue Anlage einfahren');
    // Nur ein PDF: kein Hinweis (es lässt sich nichts anlegen), der Bogen öffnet trotzdem
    await page.goto(`/team/ziele?m=tm-clara&jahr=${YEAR}`);
    await expect(page.getByTestId('readonly-banner')).toBeVisible({ timeout: 15000 });
    await expect(managerField(page)).toHaveValue('Anna Testleiterin', { timeout: 15000 });
    await expect(page.getByTestId('form-notice-pdf')).toHaveCount(0);
    await expect(page.getByTestId('form-notice')).toHaveCount(0);
    await expect(page.getByTestId('goals-existing-opened')).toHaveCount(0);
    await expect(page.getByTestId('goals-owner-note')).toHaveCount(0);
    await firstGoal(page).fill('Einkaufsvolumen bündeln');
    await saveDraft(page);
    await expect(page.getByText(/^Nicht gespeichert: Es ist ein Fehler aufgetreten\./)).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('goals-race')).toHaveCount(0);
    await expect(page.getByTestId('form-notice-pdf')).toHaveCount(0);
    expect(await goalDocs('tm-clara', YEAR)).toEqual([]);
    expect(await readDoc('teamAppraisals/' + pdfId)).toEqual(pdfBefore);
    expect(JSON.stringify(await listDocs('teamAppraisals'))).toBe(before);
    expect(guard.errors).toEqual([]);
  });

  // Z2 Nachbesserung nach Prüfung: die neuen Texte auch auf Italienisch und Englisch (Infozeile, PDF-Hinweis, Rückfrage)
  test('Italienisch und Englisch: Infozeile, PDF-Hinweis und Rückfrage in der gewählten Sprache', async ({ page, guard }) => {
    const pdfId = await goalsPdf('tm-clara', 'Clara Beispiel', YEAR, ids.uidA);
    const pdfBefore = await readDoc('teamAppraisals/' + pdfId);
    // Inzwischen angelegte Zielvereinbarung (z. B. aus der bisherigen App), synthetisch
    const other = (m, name, position, owner, ownerName) => setDoc(`teamAppraisals/ap-${m}-goals-race`, {
      id: `ap-${m}-goals-race`, type: 'goals', status: 'draft', period: NEXT_YEAR, employeeId: m, employeeName: name, position,
      userId: owner, managerId: owner, managerName: ownerName, createdAt: `${YEAR}-12-01T09:00:00.000Z`, updatedAt: `${YEAR}-12-01T09:00:00.000Z`,
      formData: { employee: name, position, manager: ownerName, date: `${YEAR}-12-01`, plannedBonus: '' },
      goals: [{ id: 7, name: 'Wareneingang prüfen', weight: 100, target: '', type: 'performance' }], devGoals: [], devPlan: [],
    });
    await on(page);
    await login(page, USERS.hr);
    for (const [lang, opened, pdf, race, raceOther] of [
      ['it', `Per il ${NEXT_YEAR} esiste già un accordo sugli obiettivi. Qui vedi quello esistente, non ne viene creato un secondo.`,
        'Per quest’anno l’accordo sugli obiettivi è già presente come PDF. Puoi crearlo anche in digitale, il PDF resta invariato.',
        { save: 'Salva bozza', title: 'L’accordo sugli obiettivi esiste già', text: `Nel frattempo qualcuno ha creato un accordo sugli obiettivi per il ${NEXT_YEAR}. Per non averne due, non è stato salvato nulla.`, note: 'Se apri quello esistente, i dati inseriti qui non vengono ripresi. Con «Indietro» restano nella scheda.', open: 'Apri quello esistente', back: 'Indietro' },
        ['tm-clara', 'Clara Beispiel', 'Sachbearbeiterin Einkauf', ids.uidA, 'Anna Testleiterin']],
      ['en', `A goal agreement for ${NEXT_YEAR} already exists. You are seeing the existing one here; no second one is created.`,
        'For this year the goal agreement already exists as a PDF. You can also create it digitally; the PDF stays unchanged.',
        { save: 'Save draft', title: 'Goal agreement already exists', text: `Someone has created a goal agreement for ${NEXT_YEAR} in the meantime. To avoid a second one, nothing was saved.`, note: 'If you open the existing one, your entries here are not carried over. With “Back” they stay in the form.', open: 'Open existing', back: 'Back' },
        ['tm-frieda', 'Frieda Geteilt', 'Controllerin', ids.uidB, 'Bernd Testmann']],
    ]) {
      await page.evaluate((l) => localStorage.setItem('nw_web_lang', l), lang);
      await page.goto(`/team/ziele?m=tm-emil&jahr=${NEXT_YEAR}`);
      await expect(page.getByTestId('goals-existing-opened'), lang).toHaveText(opened, { timeout: 15000 });
      await page.goto(`/team/ziele?m=tm-clara&jahr=${YEAR}`);
      await expect(page.getByTestId('form-notice-pdf'), lang).toHaveText(pdf, { timeout: 15000 });
      // Rückfrage: neuer Bogen (Infozeile aus Z1 zeigt, dass er bereit ist), dann legt jemand gleichzeitig an
      const [m] = raceOther;
      await page.goto(`/team/ziele?m=${m}&jahr=${NEXT_YEAR}`);
      await expect(page.getByTestId('goals-owner-note'), lang).toBeVisible({ timeout: 15000 });
      await other(...raceOther);
      const kept = await readDoc(`teamAppraisals/ap-${m}-goals-race`);
      await page.getByRole('button', { name: race.save, exact: true }).first().click();
      const dialog = page.getByRole('dialog', { name: race.title });
      await expect(dialog.getByTestId('goals-race'), lang).toContainText(race.text, { timeout: 15000 });
      await expect(dialog.getByTestId('goals-race'), lang).toContainText(race.note);
      await expect(dialog.getByRole('button', { name: race.open, exact: true }), lang).toBeVisible();
      await dialog.getByRole('button', { name: race.back, exact: true }).click();
      await expect(page.getByTestId('goals-race'), lang).toHaveCount(0);
      expect((await goalDocs(m, NEXT_YEAR)).map((x) => x._docId), lang).toEqual([`ap-${m}-goals-race`]);
      expect(await readDoc(`teamAppraisals/ap-${m}-goals-race`), lang).toEqual(kept);
    }
    expect(await goalDocs('tm-clara', YEAR)).toEqual([]);
    expect(await readDoc('teamAppraisals/' + pdfId)).toEqual(pdfBefore);
    expect(guard.errors).toEqual([]);
  });

  test('Führungskraft mit Schalter: wie bisher, weder Infozeile noch PDF-Hinweis', async ({ page, guard }) => {
    await goalsPdf('tm-clara', 'Clara Beispiel', YEAR, ids.uidA);
    await on(page);
    await login(page, USERS.managerA);
    await page.goto(`/team/ziele?m=tm-emil&jahr=${NEXT_YEAR}`);
    await expect(firstGoal(page)).toHaveValue('Neue Anlage einfahren', { timeout: 15000 });
    await expect(page.getByTestId('goals-existing-opened')).toHaveCount(0);
    await page.goto(`/team/ziele?m=tm-clara&jahr=${YEAR}`);
    await expect(managerField(page)).toHaveValue('Anna Testleiterin', { timeout: 15000 });
    await expect(page.getByTestId('form-notice-pdf')).toHaveCount(0);
    await expect(page.getByTestId('form-notice')).toHaveCount(0);
    await expect(page.getByTestId('goals-owner-note')).toHaveCount(0);
    expect(guard.errors).toEqual([]);
  });

  test('Ohne Schalter: HR wie heute, weder Infozeile noch PDF-Hinweis', async ({ page, guard }) => {
    await goalsPdf('tm-clara', 'Clara Beispiel', YEAR, ids.uidA);
    await login(page, USERS.hr);
    await page.goto(`/team/ziele?m=tm-emil&jahr=${NEXT_YEAR}`);
    await expect(firstGoal(page)).toHaveValue('Neue Anlage einfahren', { timeout: 15000 });
    await expect(page.getByTestId('goals-existing-opened')).toHaveCount(0);
    await page.goto(`/team/ziele?m=tm-clara&jahr=${YEAR}`);
    await expect(managerField(page)).toHaveValue('HR Test', { timeout: 15000 });
    await expect(page.getByTestId('form-notice-pdf')).toHaveCount(0);
    await expect(page.getByTestId('form-notice')).toHaveCount(0);
    expect(guard.errors).toEqual([]);
  });
});

// Ziele-Nachtrag Z3: Einstieg „Nachträglich anlegen“ in der Akte, in der Zeile „Zielvereinbarung Y“. Nur HR, nur mit
// Schalter, nicht in der Leseprobe, nur für ein Jahr bis zum laufenden Zyklusjahr und nur, wenn es für Y keine DIGITALE
// Zielvereinbarung gibt (ein PDF verhindert den Einstieg nicht). Im Bogen ist „Abschließen“ der hervorgehobene Knopf,
// „Entwurf speichern“ bleibt, die Gewichtsprüfung auch.
const BACKFILL = 'file-goals-backfill';
const PRIMARY = /(^|\s)bg-nw-blue(\s|$)/;
const goalRow = (page, i) => page.getByTestId('goal-rows').locator('> li').nth(i);

test.describe('Einstieg', () => {
  test('HR mit Schalter: „Nachträglich anlegen“ bei jedem Jahr ohne digitale Zielvereinbarung; der Bogen gehört der Führungskraft, „Abschließen“ ist hervorgehoben', async ({ page, guard }) => {
    const before = JSON.stringify(await listDocs('teamAppraisals'));
    await on(page);
    await login(page, USERS.hr);
    await page.goto('/team/akte?m=tm-clara');
    const cur = page.getByTestId('file-year-' + YEAR), prev = page.getByTestId('file-year-' + PREV_YEAR);
    const link = cur.getByTestId('file-goals').getByTestId(BACKFILL);
    await expect(link).toHaveText('Nachträglich anlegen', { timeout: 15000 });
    await expect(link).toHaveAttribute('href', `/team/ziele?m=tm-clara&jahr=${YEAR}&von=akte`);
    await expect(prev.getByTestId('file-goals').getByTestId(BACKFILL)).toHaveAttribute('href', `/team/ziele?m=tm-clara&jahr=${PREV_YEAR}&von=akte`);
    await expect(page.getByTestId(BACKFILL)).toHaveCount(2);
    // Die übrigen Links bleiben, wie sie sind: „Beginnen“ für das kommende Jahr, kein „Öffnen“ ohne Zielvereinbarung
    await expect(cur.getByTestId('file-goals-next').getByRole('link', { name: 'Beginnen' })).toHaveAttribute('href', `/team/ziele?m=tm-clara&jahr=${NEXT_YEAR}`);
    await expect(cur.getByTestId('file-goals').getByRole('link', { name: 'Öffnen' })).toHaveCount(0);
    expect(await axe(page)).toEqual([]);
    // Handy: Tippfläche mindestens 44 px hoch
    await page.setViewportSize({ width: 390, height: 844 });
    expect(Math.round((await link.boundingBox()).height)).toBeGreaterThanOrEqual(44);
    expect(await axe(page)).toEqual([]);
    await page.setViewportSize({ width: 1440, height: 900 });
    expect(JSON.stringify(await listDocs('teamAppraisals'))).toBe(before); // die Akte schreibt nichts

    await link.click();
    await expect(page).toHaveURL(new RegExp(`/team/ziele\\?m=tm-clara&jahr=${YEAR}&von=akte$`));
    await expect(managerField(page)).toHaveValue('Anna Testleiterin', { timeout: 15000 });
    await expect(page.getByTestId('goals-owner-note')).toHaveText('Du legst diese Zielvereinbarung im Namen von Anna Testleiterin an. Sie gehört danach Anna Testleiterin.');
    await expect(page.getByTestId('form-notice-pdf')).toHaveCount(0);
    await expect(page.getByTestId('goals-existing-opened')).toHaveCount(0);
    // „Abschließen“ ist der einzige hervorgehobene Knopf, „Entwurf speichern“ bleibt verfügbar
    const bar = page.getByTestId('form-bar');
    const complete = bar.getByRole('button', { name: 'Abschließen', exact: true });
    const draft = bar.getByRole('button', { name: 'Entwurf speichern', exact: true });
    await expect(complete).toHaveClass(PRIMARY);
    await expect(draft).toBeEnabled();
    await expect(draft).not.toHaveClass(PRIMARY);
    await expect(bar.locator('button.bg-nw-blue')).toHaveCount(1);
    expect(await axe(page)).toEqual([]);
    // Gewichtsprüfung bleibt: 50 % + 40 % (zweites Ziel mit vorbelegtem Gewicht) lassen sich nicht abschließen, es wird
    // nichts geschrieben
    await firstGoal(page).fill('Einkaufsvolumen bündeln');
    await goalRow(page, 0).getByLabel('Gewicht in %').fill('50');
    await goalRow(page, 1).getByLabel('Ziel', { exact: true }).fill('Lieferanten bewerten');
    await complete.click();
    const blocked = page.getByRole('dialog', { name: 'Abschließen noch nicht möglich' });
    await expect(blocked).toContainText('Die Zielgewichte ergeben 90 % statt 100 %.');
    await blocked.getByRole('button', { name: 'Verstanden' }).click();
    await expect(blocked).toHaveCount(0);
    expect(await goalDocs('tm-clara', YEAR)).toEqual([]);
    // 60 % + 40 % = 100 %: HR schließt ab, die Zielvereinbarung gehört der Führungskraft und steht bei Person und Jahr
    await goalRow(page, 0).getByLabel('Gewicht in %').fill('60');
    await complete.click();
    await page.getByRole('dialog', { name: 'Zielvereinbarung abschließen?' }).getByRole('button', { name: 'Trotzdem abschließen' }).click();
    await expect.poll(async () => (await goalDocs('tm-clara', YEAR)).length, { timeout: 10000 }).toBe(1);
    const [zv] = await goalDocs('tm-clara', YEAR);
    expect([zv.type, zv.status, String(zv.period), zv.employeeId, zv.userId, zv.managerId, zv.managerName, zv._docId.startsWith('goal_')])
      .toEqual(['goals', 'completed', YEAR, 'tm-clara', ids.uidA, ids.uidA, 'Anna Testleiterin', true]);
    expect(zv.goals.map((g) => [g.name, Number(g.weight)])).toEqual([['Einkaufsvolumen bündeln', 60], ['Lieferanten bewerten', 40]]);
    for (const k of ['onBehalf', 'noOwner', 'von', 'hrCreatedAt', 'hrCreatedBy', 'prefilledFromSelfId']) expect(k in zv, k).toBe(false);
    // Zurück in der Akte: „Öffnen“ statt des Einstiegs; das Vorjahr behält ihn
    await page.goto('/team/akte?m=tm-clara');
    await expect(cur.getByTestId('file-goals').getByRole('link', { name: 'Öffnen' })).toHaveAttribute('href', `/team/ziele?m=tm-clara&jahr=${YEAR}&id=${zv._docId}`, { timeout: 15000 });
    await expect(cur.getByTestId(BACKFILL)).toHaveCount(0);
    await expect(prev.getByTestId(BACKFILL)).toBeVisible();
    expect(guard.errors).toEqual([]);
  });

  test('Kein Einstieg: ohne Schalter, bei vorhandener digitaler Zielvereinbarung (auch Entwurf), nach dem laufenden Jahr, in der Leseprobe', async ({ page, guard }) => {
    // a) ohne Schalter: HR wie heute
    await login(page, USERS.hr);
    await page.goto('/team/akte?m=tm-clara');
    await expect(page.getByTestId('file-year-' + YEAR).getByTestId('file-goals-next').getByRole('link', { name: 'Beginnen' })).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId(BACKFILL)).toHaveCount(0);
    // b) mit Schalter: Emils Zielvereinbarung für YEAR ist digital vorhanden, sein Vorjahr hat keine
    await on(page);
    await page.goto('/team/akte?m=tm-emil');
    const emil = page.getByTestId('file-year-' + YEAR);
    await expect(emil.getByTestId('file-goals').getByRole('link', { name: 'Öffnen' })).toHaveAttribute('href', `/team/ziele?m=tm-emil&jahr=${YEAR}&id=ap-emil-goals`, { timeout: 15000 });
    await expect(emil.getByTestId(BACKFILL)).toHaveCount(0);
    await expect(page.getByTestId('file-year-' + PREV_YEAR).getByTestId(BACKFILL)).toHaveAttribute('href', `/team/ziele?m=tm-emil&jahr=${PREV_YEAR}&von=akte`);
    // auch ein Entwurf ist eine digitale Zielvereinbarung: öffnen statt eine zweite anlegen
    await patchDoc('teamAppraisals/ap-emil-goals', { status: 'draft' });
    await page.reload();
    await expect(emil.getByTestId('file-goals')).toContainText('Entwurf', { timeout: 15000 });
    await expect(emil.getByTestId('file-goals').getByRole('link', { name: 'Öffnen' })).toBeVisible();
    await expect(emil.getByTestId(BACKFILL)).toHaveCount(0);
    // c) Jahr nach dem laufenden: eine schon im nächsten Zyklus begonnene Beurteilung zeigt das Jahr in der Akte, ohne Einstieg
    await setDoc('teamAppraisals/ap-clara-review-next', {
      id: 'ap-clara-review-next', type: 'review', status: 'draft', period: NEXT_YEAR, employeeId: 'tm-clara', employeeName: 'Clara Beispiel', position: 'Sachbearbeiterin Einkauf',
      userId: ids.uidA, managerId: ids.uidA, managerName: 'Anna Testleiterin', createdAt: `${NEXT_YEAR}-09-01T09:00:00.000Z`, updatedAt: `${NEXT_YEAR}-09-01T09:00:00.000Z`,
      goals: [], formData: { employee: 'Clara Beispiel', position: 'Sachbearbeiterin Einkauf', manager: 'Anna Testleiterin', date: `${NEXT_YEAR}-09-01` },
    });
    await page.goto('/team/akte?m=tm-clara');
    const next = page.getByTestId('file-year-' + NEXT_YEAR);
    await expect(next.getByTestId('file-goals')).toBeVisible({ timeout: 15000 });
    await expect(next.getByTestId(BACKFILL)).toHaveCount(0);
    await expect(page.getByTestId('file-year-' + YEAR).getByTestId(BACKFILL)).toBeVisible();
    // d) Leseprobe: kein Einstieg, die übrigen Links bleiben; nichts wird geschrieben
    const before = JSON.stringify(await listDocs('teamAppraisals'));
    await page.addInitScript(() => { try { window.sessionStorage.setItem('nw_web_readonly', '1'); } catch { /* ohne Speicher keine Leseprobe */ } });
    await page.goto('/team/akte?m=tm-clara');
    await expect(page.getByTestId('readonly-banner')).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('file-year-' + YEAR).getByTestId('file-goals-next').getByRole('link', { name: 'Beginnen' })).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId(BACKFILL)).toHaveCount(0);
    expect(JSON.stringify(await listDocs('teamAppraisals'))).toBe(before);
    expect(guard.errors).toEqual([]);
  });

  test('Kein Einstieg für die Führungskraft und für Mitbeurteilende (mit Schalter); „Beginnen“ und „Öffnen“ wie bisher', async ({ page, guard }) => {
    await on(page);
    await login(page, USERS.managerA);
    await page.goto('/team/akte?m=tm-clara');
    await expect(page.getByTestId('file-year-' + YEAR).getByTestId('file-goals-next').getByRole('link', { name: 'Beginnen' })).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId(BACKFILL)).toHaveCount(0);
    // Anna steht in Friedas Teilen-Liste (Frieda gehört Bernd)
    await page.goto('/team/akte?m=tm-frieda');
    await expect(page.getByTestId('file-year-' + YEAR).getByTestId('file-review').getByRole('link', { name: 'Öffnen' })).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId(BACKFILL)).toHaveCount(0);
    expect(guard.errors).toEqual([]);
  });

  test('Nur ein PDF: der Einstieg erscheint trotzdem, der Bogen weist auf das PDF hin, das PDF bleibt unverändert', async ({ page, guard }) => {
    const pdfId = await goalsPdf('tm-clara', 'Clara Beispiel', YEAR, ids.uidA);
    const pdfBefore = await readDoc('teamAppraisals/' + pdfId);
    await on(page);
    await login(page, USERS.hr);
    await page.goto('/team/akte?m=tm-clara');
    const cur = page.getByTestId('file-year-' + YEAR);
    await cur.getByTestId(BACKFILL).click({ timeout: 15000 });
    await expect(page).toHaveURL(new RegExp(`/team/ziele\\?m=tm-clara&jahr=${YEAR}&von=akte$`));
    await expect(page.getByTestId('form-notice-pdf')).toHaveText(PDF_HINT, { timeout: 15000 });
    await expect(page.getByTestId('goals-owner-note')).toBeVisible();
    await expect(managerField(page)).toHaveValue('Anna Testleiterin');
    await firstGoal(page).fill('Einkaufsvolumen bündeln');
    await saveDraft(page);
    await expect.poll(async () => (await goalDocs('tm-clara', YEAR)).length, { timeout: 10000 }).toBe(1);
    const [zv] = await goalDocs('tm-clara', YEAR);
    expect([zv.type, zv.userId, zv.managerId, zv.isPdfUpload]).toEqual(['goals', ids.uidA, ids.uidA, undefined]);
    expect(await readDoc('teamAppraisals/' + pdfId)).toEqual(pdfBefore);
    // Zurück in der Akte: „Öffnen“ statt des Einstiegs
    await page.goto('/team/akte?m=tm-clara');
    await expect(cur.getByTestId('file-goals').getByRole('link', { name: 'Öffnen' })).toHaveAttribute('href', `/team/ziele?m=tm-clara&jahr=${YEAR}&id=${zv._docId}`, { timeout: 15000 });
    await expect(cur.getByTestId(BACKFILL)).toHaveCount(0);
    expect(await readDoc('teamAppraisals/' + pdfId)).toEqual(pdfBefore);
    expect(guard.errors).toEqual([]);
  });

  test('Italienisch und Englisch: der Einstieg in der gewählten Sprache', async ({ page, guard }) => {
    await on(page);
    await login(page, USERS.hr);
    for (const [lang, text] of [['it', 'Crea a posteriori'], ['en', 'Create retroactively']]) {
      await page.evaluate((l) => localStorage.setItem('nw_web_lang', l), lang);
      await page.goto('/team/akte?m=tm-clara');
      await expect(page.getByTestId('file-year-' + YEAR).getByTestId(BACKFILL), lang).toHaveText(text, { timeout: 15000 });
    }
    expect(guard.errors).toEqual([]);
  });
});
