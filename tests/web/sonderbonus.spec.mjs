// Neue App: Sonderaufstockung zum Bonus mit Begründung (Wunsch des Auftraggebers vom 07.12.2026).
// Hinter dem Schalter NEXT_PUBLIC_NW_SONDERBONUS; im Test der Browser-Schlüssel nw_web_sonderbonus (nur Emulator).
// Gespeichert wird in formData.bonusTopUp und formData.bonusTopUpReason. GPS und die bisherige Zeile
// „Tatsächliche Auszahlung“ bleiben unverändert; die Summe steht in einer eigenen Zeile.
import { test, expect, seed, USERS, login, axe, readDoc, patchDoc, openOldApp, oldMemberRow } from './helpers.mjs';
import { YEAR, PROJECT, listDocs, setDoc } from '../e2e/seed.mjs';

const on = (page) => page.addInitScript(() => { try { window.sessionStorage.setItem('nw_web_sonderbonus', '1'); } catch { /* ohne Speicher bleibt der Schalter aus */ } });
const openClara = async (page) => {
  await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
  await expect(page.getByTestId('sec-goals')).toBeVisible({ timeout: 15000 });
};
const gps = (page) => page.getByTestId('review-gps').filter({ visible: true });
// Sonderaufstockung P3: Der Kasten öffnet über diesen Knopf (oder steht offen, wenn schon etwas gespeichert ist)
const ADD = 'Sonderaufstockung hinzufügen', REMOVE = 'Sonderaufstockung entfernen';
const addButton = (page) => page.getByRole('button', { name: ADD });
const field = (d, k) => { const v = d.fields[k]; return v ? Object.values(v)[0] : undefined; };
const topUpLog = async () => (await listDocs('auditLog')).filter((d) => field(d, 'action') === 'bonus_topup_changed')
  .map((d) => ({ at: field(d, 'at'), from: field(d, 'from'), to: field(d, 'to'), reason: field(d, 'reason'), target: field(d, 'target') }))
  .sort((a, b) => String(a.at).localeCompare(String(b.at)));

test.beforeEach(async () => { await seed(); });

test('Ohne Schalter: Bonus-Berechnung wie bisher, keine Eingabe für eine Aufstockung', async ({ page }) => {
  await login(page, USERS.managerA);
  await openClara(page);
  await page.getByTestId('sec-talk').getByLabel(/Bonus/).fill('5000');
  await expect(page.getByTestId('bonus-total')).toHaveText('Tatsächliche Auszahlung: 4.800 € (96 %)');
  await expect(page.getByTestId('bonus-topup')).toHaveCount(0);
  await expect(addButton(page)).toHaveCount(0); // Sonderaufstockung P3: ohne Schalter auch kein Knopf
});

test('Mit Schalter: eintragen, Summe in eigener Zeile, GPS unverändert; Abschließen ohne Begründung gesperrt, Entwurf geht', async ({ page }) => {
  await on(page);
  await login(page, USERS.managerA);
  await openClara(page);
  // Sonderaufstockung P4 (Test umgedreht): Früher gab es ohne geplanten Bonus weder Knopf noch Kasten. Seit der
  // Entscheidung vom 07.12.2026 geht die Aufstockung auch ohne geplanten Bonus (dann als Sonderbonus): Der Knopf steht
  // da, der Kasten bleibt zu, bis man ihn drückt.
  await expect(addButton(page)).toBeVisible();
  await expect(page.getByTestId('bonus-topup')).toHaveCount(0);
  await page.getByTestId('sec-talk').getByLabel(/Bonus/).fill('5000');
  const box = page.getByTestId('bonus-topup');
  // Sonderaufstockung P3 (Test angepasst): Der Kasten steht erst nach dem Knopf offen, der Fokus steht dann im Betragsfeld
  await expect(box).toHaveCount(0);
  await addButton(page).click();
  await expect(box).toBeVisible();
  await expect(box.getByLabel(/Sonderaufstockung in €/)).toBeFocused();
  const before = await gps(page).textContent();
  const goalsMark = page.getByTestId('flow-outline').getByRole('listitem').nth(1).getByTestId('open-mark');
  await expect(goalsMark).toHaveCount(0);

  // ganze Euro wie beim geplanten Bonus der bisherigen App: das Komma und die Cent danach werden nicht angenommen
  const amount = box.getByLabel(/Sonderaufstockung in €/);
  await page.keyboard.type('1500,50'); // getippt ohne Klick: der Knopf hat den Fokus ins Feld gesetzt
  await expect(amount).toHaveValue('1500');
  await expect(page.getByTestId('bonus-topup-high')).toHaveCount(0);
  await amount.fill('6000');
  await expect(page.getByTestId('bonus-topup-high')).toBeVisible(); // nur ein Hinweis, keine Sperre
  await amount.fill('500');
  await expect(page.getByTestId('bonus-topup-high')).toHaveCount(0);
  await expect(goalsMark).toBeVisible(); // Begründung fehlt: Schritt „Ziele“ ist offen, wie bei der anderen Sperre

  await expect(page.getByTestId('bonus-total')).toHaveText('Tatsächliche Auszahlung: 4.800 € (96 %)'); // bisherige Zeile unverändert
  await expect(box).toContainText('Auszahlung laut Zielen');
  await expect(page.getByTestId('bonus-grand-total')).toHaveText(/^Auszahlung inkl\. Sonderaufstockung\s*5\.300 €$/);
  await expect(gps(page)).toHaveText(String(before)); // der Score bleibt
  await expect(box.getByLabel(/Begründung/)).toBeVisible();
  await expect(box.getByLabel(/Begründung/)).toHaveAttribute('placeholder', 'Wofür gibt es den Zusatzbetrag?');
  await expect(box.getByLabel('Begründung (Pflicht, mindestens 10 Zeichen)')).toBeVisible(); // Regel steht vorab am Feld
  expect(await axe(page)).toEqual([]);

  // Abschließen ohne Begründung: gesperrt, „Verstanden“ führt zum Feld
  await page.getByRole('button', { name: 'Abschließen' }).click();
  const dlg = page.getByRole('dialog');
  await expect(dlg).toContainText('Begründung fehlt');
  await expect(dlg).toContainText('500 €');
  await dlg.getByRole('button', { name: 'Verstanden' }).click();
  await expect(box.getByLabel(/Begründung/)).toBeFocused();
  await expect(page.getByTestId('bonus-topup-missing')).toBeVisible();
  await expect(box.getByLabel(/Begründung/)).toHaveAttribute('aria-invalid', 'true');

  // als Entwurf speichern geht trotzdem (die Beurteilung war abgeschlossen: Rückfrage „zurück auf Entwurf“)
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  const ask = page.getByRole('dialog');
  if (await ask.count()) await ask.getByRole('button').last().click();
  await expect.poll(async () => (await readDoc('teamAppraisals/ap-clara-review')).formData.bonusTopUp, { timeout: 10000 }).toBe('500');
  const draft = await readDoc('teamAppraisals/ap-clara-review');
  expect([draft.status, draft.formData.plannedBonus, draft.formData.bonusTopUpReason]).toEqual(['draft', '5000', undefined]);
  await expect.poll(async () => (await topUpLog()).length, { timeout: 10000 }).toBe(1);
  // den Hinweis „Entwurf gespeichert“ schließen die Test-Hilfen selbst (draft-info)

  // mit Begründung: Abschließen geht; Score und Bonus bleiben, die Aufstockung steht daneben
  await box.getByLabel(/Begründung/).fill('Messe allein betreut und zwei Kunden gewonnen');
  await expect(page.getByTestId('bonus-topup-missing')).toHaveCount(0);
  await expect(goalsMark).toHaveCount(0);
  await page.getByRole('button', { name: 'Abschließen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /abschließen/i }).click();
  await expect(page).toHaveURL(/\/team$/);
  const done = await readDoc('teamAppraisals/ap-clara-review');
  expect([done.status, done.formData.plannedBonus, done.formData.bonusTopUp, done.formData.bonusTopUpReason])
    .toEqual(['completed', '5000', '500', 'Messe allein betreut und zwei Kunden gewonnen']);
  expect(done.gpsScore).toBe(draft.gpsScore);
  expect(Object.keys(done).filter((k) => /total/i.test(k))).toEqual([]); // kein gespeicherter Gesamtbetrag
  await expect.poll(async () => (await topUpLog()).length, { timeout: 10000 }).toBe(2);
  const log = await topUpLog();
  expect(log.map((e) => [e.target, e.from, e.to, e.reason])).toEqual([
    ['ap-clara-review', '0 €', '500 €', ''],
    ['ap-clara-review', '500 €', '500 €', 'Messe allein betreut und zwei Kunden gewonnen'],
  ]);
});

test('Gespeicherte Aufstockung: ohne Schalter nur lesend sichtbar und in der PDF-Ansicht der Führungskraft; die bisherige App lässt sie beim Speichern stehen', async ({ page, browser }) => {
  const doc = await readDoc('teamAppraisals/ap-clara-review');
  await patchDoc('teamAppraisals/ap-clara-review', { formData: { ...doc.formData, plannedBonus: '5000', bonusTopUp: '400', bonusTopUpReason: 'Messe allein betreut' } });
  await login(page, USERS.managerA);
  await openClara(page);
  const box = page.getByTestId('bonus-topup');
  await expect(box.getByTestId('bonus-topup-value')).toHaveText('400 €');
  await expect(box).toContainText('Messe allein betreut');
  await expect(box.getByRole('textbox')).toHaveCount(0);
  await expect(box.getByRole('button', { name: REMOVE })).toHaveCount(0); // Sonderaufstockung P3: lesend nichts zu entfernen
  await expect(page.getByTestId('bonus-total')).toHaveText('Tatsächliche Auszahlung: 4.800 € (96 %)');
  await expect(page.getByTestId('bonus-grand-total')).toHaveText(/5\.200 €$/);
  await expect(page.getByTestId('form-dirty')).toHaveCount(0); // Öffnen ändert nichts
  await page.getByTestId('form-pdf').click();
  await expect(page.getByTestId('reader-topup')).toContainText('Sonderaufstockung: 400 €');
  await expect(page.getByTestId('reader-topup')).toContainText('Messe allein betreut');

  // bisherige App: Entwurf speichern behält die neuen Schlüssel (sie speichert mit merge)
  const david = await readDoc('teamAppraisals/ap-david-draft');
  await patchDoc('teamAppraisals/ap-david-draft', { formData: { ...david.formData, bonusTopUp: '300', bonusTopUpReason: 'Einspringen im Lager' } });
  const old = await openOldApp(browser, USERS.managerA);
  old.on('dialog', (d) => d.accept().catch(() => {}));
  await oldMemberRow(old, 'David Muster').getByRole('button', { name: 'Fortsetzen', exact: true }).first().click();
  await old.getByRole('button', { name: /Entwurf speichern/ }).first().click();
  await expect.poll(async () => (await readDoc('teamAppraisals/ap-david-draft')).lastEditedAt || '', { timeout: 10000 }).not.toBe(david.lastEditedAt || '');
  const kept = await readDoc('teamAppraisals/ap-david-draft');
  expect([kept.formData.bonusTopUp, kept.formData.bonusTopUpReason, kept.formData.employee]).toEqual(['300', 'Einspringen im Lager', 'David Muster']);
  await old.context().close();
});

test('Handy: Eingabe und Summe passen auf den schmalen Bildschirm', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await on(page);
  const doc = await readDoc('teamAppraisals/ap-clara-review');
  await patchDoc('teamAppraisals/ap-clara-review', { formData: { ...doc.formData, plannedBonus: '5000' } });
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 1 von 6', { timeout: 20000 });
  await page.getByTestId('step-next').click(); // geführter Ablauf am Handy: Schritt 2 „Ziele“
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 2 von 6');
  const box = page.getByTestId('bonus-topup');
  // Sonderaufstockung P3 (Test angepasst): erst der Knopf, mindestens 44 px hoch zum Tippen
  const add = addButton(page);
  expect((await add.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await add.click();
  await expect(box.getByLabel(/Sonderaufstockung in €/)).toBeFocused();
  expect((await box.getByRole('button', { name: REMOVE }).boundingBox()).height).toBeGreaterThanOrEqual(44);
  await box.getByLabel(/Sonderaufstockung in €/).fill('250');
  await expect(page.getByTestId('bonus-grand-total')).toHaveText(/5\.050 €$/);
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(390);
  expect(await axe(page)).toEqual([]);
});

// Sonderaufstockung P3 (Nachbesserung nach Prüfung): Bei 320 px sind die Knöpfe auf Italienisch länger als die Zeile.
// Sie brechen dort um, statt die Seite seitlich rollen zu lassen (WCAG 1.4.10); geschlossen (Knopf) und offen (Entfernen).
test('Handy (320 px): Knopf und Entfernen passen in drei Sprachen ohne Querscrollen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await on(page);
  const doc = await readDoc('teamAppraisals/ap-clara-review');
  await patchDoc('teamAppraisals/ap-clara-review', { formData: { ...doc.formData, plannedBonus: '5000' } });
  await login(page, USERS.managerA);
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  // waagrecht innerhalb (die Bonus-Berechnung darüber ist so breit wie der Inhalt des Abschnitts)
  const inside = async (inner, outer) => {
    const [a, b] = [await inner.boundingBox(), await outer.boundingBox()];
    return a.x >= b.x - 0.5 && a.x + a.width <= b.x + b.width + 0.5;
  };
  for (const [lang, add, remove] of [['de', ADD, REMOVE], ['it', 'Aggiungi integrazione straordinaria', 'Rimuovi integrazione straordinaria'], ['en', 'Add special top-up', 'Remove special top-up']]) {
    await page.evaluate((l) => localStorage.setItem('nw_web_lang', l), lang);
    await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
    await expect(page.getByTestId('step-count')).toHaveText(/1\D+6/, { timeout: 20000 });
    await page.getByTestId('step-next').click(); // geführter Ablauf am Handy: Schritt 2 (Ziele)
    await expect(page.getByTestId('step-count')).toHaveText(/2\D+6/);
    const button = page.getByRole('button', { name: add, exact: true });
    await expect(button).toBeVisible();
    expect((await button.boundingBox()).height, lang).toBeGreaterThanOrEqual(44);
    expect(await inside(button, page.getByTestId('bonus-calc')), lang).toBe(true);
    expect(await overflow(), lang).toBe(0);
    await button.click();
    const box = page.getByTestId('bonus-topup');
    await expect(box.getByTestId('bonus-topup-amount')).toBeFocused();
    const rm = box.getByRole('button', { name: remove, exact: true });
    expect((await rm.boundingBox()).height, lang).toBeGreaterThanOrEqual(44);
    expect(await inside(rm, box), lang).toBe(true);
    expect(await overflow(), lang).toBe(0);
  }
  expect(await axe(page)).toEqual([]);
});

test('Trotzdem speichern: Das Protokoll vergleicht mit dem Stand direkt vor dem Speichern', async ({ page }) => {
  await on(page);
  const id = 'teamAppraisals/ap-david-draft';
  const doc = await readDoc(id);
  await patchDoc(id, { formData: { ...doc.formData, plannedBonus: '5000', bonusTopUp: '500', bonusTopUpReason: 'Messe allein betreut' } });
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  const amount = page.getByTestId('bonus-topup').getByLabel(/Sonderaufstockung in €/);
  await expect(amount).toHaveValue('500', { timeout: 15000 });
  // in einem anderen Fenster setzt jemand 800 € (ohne Protokoll, wie eine Änderung, die hier nicht zu sehen war)
  const mid = await readDoc(id);
  await patchDoc(id, { formData: { ...mid.formData, bonusTopUp: '800', bonusTopUpReason: 'Zweiter Grund genug' }, lastEditedAt: new Date().toISOString(), lastEditedBy: 'hr.test@niederwiesergroup.com' });
  await amount.fill('600');
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  await page.getByRole('dialog', { name: 'Inzwischen geändert' }).getByRole('button', { name: 'Trotzdem speichern' }).click();
  await expect.poll(async () => (await readDoc(id)).formData.bonusTopUp, { timeout: 10000 }).toBe('600');
  await expect.poll(async () => (await topUpLog()).length, { timeout: 10000 }).toBe(1);
  expect((await topUpLog()).map((e) => [e.target, e.from, e.to, e.reason])).toEqual([['ap-david-draft', '800 €', '600 €', 'Messe allein betreut']]);
});

test('Kasten bleibt beim Neutippen ohne geplanten Bonus; PDF-Ansicht zeigt die Aufstockung auch ohne benannte Ziele', async ({ page }) => {
  await on(page);
  const id = 'teamAppraisals/ap-david-draft';
  const doc = await readDoc(id);
  await patchDoc(id, { goals: [{ id: 1, name: '', weight: 100, achievement: 0 }], formData: { ...doc.formData, bonusTopUp: '400', bonusTopUpReason: 'Einspringen im Lager' } });
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  const box = page.getByTestId('bonus-topup');
  const amount = box.getByLabel(/Sonderaufstockung in €/);
  await expect(amount).toHaveValue('400', { timeout: 15000 });
  await amount.fill('');
  await expect(amount).toBeVisible(); // ohne geplanten Bonus verschwand der Kasten früher mitten in der Eingabe
  await expect(box.getByLabel(/Begründung/)).toHaveValue('Einspringen im Lager');
  await amount.pressSequentially('300');
  await expect(amount).toHaveValue('300');
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  await expect.poll(async () => (await readDoc(id)).formData.bonusTopUp, { timeout: 10000 }).toBe('300');
  expect((await readDoc(id)).formData.bonusTopUpReason).toBe('Einspringen im Lager');

  // PDF-Ansicht ohne benanntes Ziel: an einer abgeschlossenen Beurteilung (ein Entwurf ohne Ziele übernähme beim Öffnen
  // die Ziele aus der Zielvereinbarung)
  const cid = 'teamAppraisals/ap-clara-review';
  const clara = await readDoc(cid);
  await patchDoc(cid, { goals: [{ id: 1, name: '', weight: 100, achievement: 0 }], formData: { ...clara.formData, bonusTopUp: '300', bonusTopUpReason: 'Einspringen im Lager' } });
  await openClara(page);
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  await page.getByTestId('form-pdf').click();
  await expect(page.getByTestId('reader-topup')).toContainText('Sonderaufstockung: 300 €');
  await expect(page.getByTestId('reader-topup')).toContainText('Einspringen im Lager');
  await expect(page.getByTestId('reader-goals')).toHaveCount(0); // kein benanntes Ziel, kein Block „Ziele“
});

// Sonderaufstockung P2: Eintragen und ändern darf nur die Führungskraft (Besitzer des Team-Eintrags). HR und
// Mitbeurteilende lesen nur; auch „Fassung zurückholen“ und „Trotzdem speichern“ ändern für sie die Aufstockung nicht.
const LEAD_ONLY = 'Eintragen und ändern kann nur die Führungskraft.';
const SEEN = 'Die beurteilte Person sieht Betrag und Begründung, sobald die Beurteilung freigegeben ist.';

test('Nur die Führungskraft: HR sieht die Aufstockung nur lesend und schließt trotz fehlender Begründung ab', async ({ page }) => {
  await on(page);
  const id = 'teamAppraisals/ap-clara-review';
  const doc = await readDoc(id);
  await patchDoc(id, { status: 'draft', formData: { ...doc.formData, plannedBonus: '5000', bonusTopUp: '400' } });
  await login(page, USERS.hr);
  await openClara(page);
  const box = page.getByTestId('bonus-topup');
  await expect(box.getByTestId('bonus-topup-value')).toHaveText('400 €');
  await expect(box.getByRole('textbox')).toHaveCount(0);
  await expect(box.getByTestId('bonus-topup-lead-only')).toHaveText(LEAD_ONLY);
  await expect(box.getByRole('button', { name: REMOVE })).toHaveCount(0); // Sonderaufstockung P3: nur die Führungskraft entfernt
  await expect(box.getByTestId('bonus-topup-reason-open')).toHaveText('Begründung fehlt, nur die Führungskraft kann sie ergänzen.');
  await expect(page.getByTestId('bonus-grand-total')).toHaveText(/5\.200 €$/);
  // keine Sperre für HR: Schritt „Ziele“ nicht offen, Abschließen geht (nur Hinweis)
  await expect(page.getByTestId('flow-outline').getByRole('listitem').nth(1).getByTestId('open-mark')).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: 'Abschließen' }).click();
  const dlg = page.getByRole('dialog');
  await expect(dlg).not.toContainText('Begründung fehlt');
  await dlg.getByRole('button', { name: /abschließen/i }).click();
  await expect(page).toHaveURL(/\/team$/);
  const done = await readDoc(id);
  expect([done.status, done.formData.plannedBonus, done.formData.bonusTopUp, done.formData.bonusTopUpReason]).toEqual(['completed', '5000', '400', undefined]);
  expect(await topUpLog()).toEqual([]);
});

// Sonderaufstockung P2 (Nachbesserung): Es zählt der Besitz des Team-Eintrags, nicht die Rolle. HR, die zugleich
// Führungskraft ist, trägt ein, und für sie gilt die Sperre beim Abschließen wie für jede Führungskraft.
test('Nur die Führungskraft: HR, die zugleich Führungskraft ist, trägt ein', async ({ page }) => {
  await on(page);
  const hrUser = (await listDocs('registeredUsers')).find((d) => field(d, 'email') === USERS.hr.email);
  await patchDoc('teamMembers/tm-clara', { userId: field(hrUser, 'uid'), ownerEmail: USERS.hr.email });
  const id = 'teamAppraisals/ap-clara-review';
  const doc = await readDoc(id);
  await patchDoc(id, { status: 'draft', formData: { ...doc.formData, plannedBonus: '5000' } });
  await login(page, USERS.hr);
  await openClara(page);
  const box = page.getByTestId('bonus-topup');
  const amount = box.getByTestId('bonus-topup-amount');
  await addButton(page).click(); // Sonderaufstockung P3 (Test angepasst): erst über den Knopf
  await expect(amount).toBeVisible();
  await expect(box.getByTestId('bonus-topup-lead-only')).toHaveCount(0);
  await amount.fill('250');
  // ohne Begründung ist der Schritt „Ziele“ offen und Abschließen gesperrt, wie bei jeder Führungskraft
  await expect(page.getByTestId('flow-outline').getByRole('listitem').nth(1).getByTestId('open-mark')).toBeVisible();
  await page.getByRole('button', { name: 'Abschließen' }).click();
  await expect(page.getByRole('dialog')).toContainText('Begründung fehlt');
  await page.getByRole('dialog').getByRole('button', { name: 'Verstanden' }).click();
  await box.getByTestId('bonus-topup-reason').fill('Projekt Lieferantenwechsel allein geführt');
  await page.getByRole('button', { name: 'Abschließen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /abschließen/i }).click();
  await expect(page).toHaveURL(/\/team$/);
  const done = await readDoc(id);
  expect([done.status, done.formData.bonusTopUp, done.formData.bonusTopUpReason]).toEqual(['completed', '250', 'Projekt Lieferantenwechsel allein geführt']);
  await expect.poll(async () => (await topUpLog()).map((e) => [e.target, e.from, e.to]), { timeout: 10000 }).toEqual([['ap-clara-review', '0 €', '250 €']]);
});

test('Nur die Führungskraft: Die geteilte Führungskraft liest nur, die eigene Führungskraft trägt ein', async ({ page }) => {
  await on(page);
  const id = 'teamAppraisals/ap-frieda-review';
  const doc = await readDoc(id);
  await patchDoc(id, { formData: { ...doc.formData, plannedBonus: '5000', bonusTopUp: '300', bonusTopUpReason: 'Jahresabschluss allein gestemmt' } });
  const url = `/team/beurteilung?m=tm-frieda&jahr=${YEAR}&id=ap-frieda-review`;
  // Anna: Frieda ist mit ihr geteilt (sharedWith), sie ist nicht die Führungskraft
  await login(page, USERS.managerA);
  await page.goto(url);
  await expect(page.getByRole('button', { name: 'Abschließen' })).toBeVisible({ timeout: 15000 }); // Bogen entsperrt (Bearbeiten)
  const box = page.getByTestId('bonus-topup');
  await expect(box.getByTestId('bonus-topup-value')).toHaveText('300 €');
  await expect(box).toContainText('Jahresabschluss allein gestemmt');
  await expect(box.getByRole('textbox')).toHaveCount(0);
  await expect(box.getByTestId('bonus-topup-lead-only')).toHaveText(LEAD_ONLY);
  await expect(box.getByRole('button', { name: REMOVE })).toHaveCount(0); // Sonderaufstockung P3: nur die Führungskraft entfernt
  await expect(box.getByTestId('bonus-topup-reason-open')).toHaveCount(0); // Begründung vorhanden
  expect(await axe(page)).toEqual([]);

  // Bernd: Besitzer des Team-Eintrags, er darf eintragen
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);
  await login(page, USERS.managerB);
  await page.goto(url);
  const amount = page.getByTestId('bonus-topup').getByLabel(/Sonderaufstockung in €/);
  await expect(amount).toHaveValue('300', { timeout: 15000 });
  await expect(page.getByTestId('bonus-topup').getByLabel(/Begründung/)).toHaveValue('Jahresabschluss allein gestemmt');
  await expect(page.getByTestId('bonus-topup-lead-only')).toHaveCount(0);
  await amount.fill('350');
  await page.getByRole('button', { name: 'Abschließen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /abschließen/i }).click();
  await expect(page).toHaveURL(/\/team$/);
  const done = await readDoc(id);
  expect([done.status, done.formData.bonusTopUp, done.formData.bonusTopUpReason]).toEqual(['completed', '350', 'Jahresabschluss allein gestemmt']);
  await expect.poll(async () => (await topUpLog()).map((e) => [e.target, e.from, e.to]), { timeout: 10000 }).toEqual([['ap-frieda-review', '300 €', '350 €']]);
});

test('Nur die Führungskraft: HR holt eine Fassung mit anderem Betrag zurück, die Aufstockung bleibt', async ({ page }) => {
  await on(page);
  const id = 'teamAppraisals/ap-david-draft';
  const doc = await readDoc(id);
  const fd = { ...doc.formData, plannedBonus: '5000', bonusTopUp: '400', bonusTopUpReason: 'Einspringen im Lager' };
  await patchDoc(id, { formData: fd, versionHistory: [{ savedAt: `${YEAR}-11-20T10:00:00.000Z`, gpsScore: 0, goals: doc.goals, formData: { ...fd, strengths1: 'Aus der alten Fassung', bonusTopUp: '900', bonusTopUpReason: 'Alter Grund aus der Fassung' } }] });
  await login(page, USERS.hr);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  const box = page.getByTestId('bonus-topup');
  await expect(box.getByTestId('bonus-topup-value')).toHaveText('400 €', { timeout: 15000 });
  const visible = (tid) => page.getByTestId(tid).filter({ visible: true }).first();
  await visible('review-versions').locator('summary').click();
  await visible('version-restore').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Fassung zurückholen' }).click();
  const strength = page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ });
  await expect(strength).toHaveValue('Aus der alten Fassung'); // die Fassung steht im Bogen
  await expect(box.getByTestId('bonus-topup-value')).toHaveText('400 €'); // die Aufstockung nicht
  await expect(box).toContainText('Einspringen im Lager');
  await expect(box).not.toContainText('Alter Grund aus der Fassung');
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  await expect.poll(async () => (await readDoc(id)).formData.strengths1, { timeout: 10000 }).toBe('Aus der alten Fassung');
  const after = await readDoc(id);
  expect([after.formData.bonusTopUp, after.formData.bonusTopUpReason, after.versionHistory.length]).toEqual(['400', 'Einspringen im Lager', 2]);
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  await page.waitForTimeout(1000); // das Protokoll wird nach dem Speichern geschrieben: kurz warten, dann darf keins da sein
  expect(await topUpLog()).toEqual([]);
});

// Sonderaufstockung (Gesamtprüfung): Ohne Schalter (Rückfall) bleibt eine gespeicherte Aufstockung auch für die
// Führungskraft nur lesend. „Fassung zurückholen“ holt deren Aufstockung dann nicht zurück, gespeichert wird das
// gespeicherte Paar, und das Protokoll meldet nichts.
test('Ohne Schalter: Die Führungskraft holt eine Fassung mit anderem Betrag zurück, die Aufstockung bleibt', async ({ page }) => {
  const id = 'teamAppraisals/ap-david-draft';
  const doc = await readDoc(id);
  const fd = { ...doc.formData, plannedBonus: '5000', bonusTopUp: '400', bonusTopUpReason: 'Einspringen im Lager' };
  await patchDoc(id, { formData: fd, versionHistory: [{ savedAt: `${YEAR}-11-20T10:00:00.000Z`, gpsScore: 0, goals: doc.goals, formData: { ...fd, strengths1: 'Aus der alten Fassung', bonusTopUp: '900', bonusTopUpReason: 'Alter Grund aus der Fassung' } }] });
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  const box = page.getByTestId('bonus-topup');
  await expect(box.getByTestId('bonus-topup-value')).toHaveText('400 €', { timeout: 15000 });
  await expect(box.getByRole('textbox')).toHaveCount(0); // ohne Schalter nur lesend
  const visible = (tid) => page.getByTestId(tid).filter({ visible: true }).first();
  await visible('review-versions').locator('summary').click();
  await visible('version-restore').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Fassung zurückholen' }).click();
  const strength = page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ });
  await expect(strength).toHaveValue('Aus der alten Fassung'); // die Fassung steht im Bogen
  await expect(box.getByTestId('bonus-topup-value')).toHaveText('400 €'); // die Aufstockung nicht
  await expect(box).toContainText('Einspringen im Lager');
  await expect(box).not.toContainText('Alter Grund aus der Fassung');
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  await expect.poll(async () => (await readDoc(id)).formData.strengths1, { timeout: 10000 }).toBe('Aus der alten Fassung');
  const after = await readDoc(id);
  expect([after.formData.bonusTopUp, after.formData.bonusTopUpReason, after.versionHistory.length]).toEqual(['400', 'Einspringen im Lager', 2]);
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  await expect(box.getByTestId('bonus-topup-value')).toHaveText('400 €');
  await page.waitForTimeout(1000); // das Protokoll wird nach dem Speichern geschrieben: kurz warten, dann darf keins da sein
  expect(await topUpLog()).toEqual([]);
});

test('Nur die Führungskraft: „Trotzdem speichern“ durch HR lässt den neuen Betrag der Führungskraft stehen', async ({ page }) => {
  await on(page);
  const id = 'teamAppraisals/ap-david-draft';
  const doc = await readDoc(id);
  await patchDoc(id, { formData: { ...doc.formData, plannedBonus: '5000', bonusTopUp: '500', bonusTopUpReason: 'Messe allein betreut' } });
  await login(page, USERS.hr);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  const box = page.getByTestId('bonus-topup');
  await expect(box.getByTestId('bonus-topup-value')).toHaveText('500 €', { timeout: 15000 });
  // inzwischen ändert die Führungskraft in einem anderen Fenster die Aufstockung (ohne Protokoll, nur zum Prüfen)
  const mid = await readDoc(id);
  await patchDoc(id, { formData: { ...mid.formData, bonusTopUp: '800', bonusTopUpReason: 'Messe und Kundentag allein betreut' }, lastEditedAt: new Date().toISOString(), lastEditedBy: USERS.managerA.email });
  await page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ }).fill('Ruhig unter Druck');
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  await page.getByRole('dialog', { name: 'Inzwischen geändert' }).getByRole('button', { name: 'Trotzdem speichern' }).click();
  await expect.poll(async () => (await readDoc(id)).formData.strengths1, { timeout: 10000 }).toBe('Ruhig unter Druck');
  const after = await readDoc(id);
  expect([after.formData.bonusTopUp, after.formData.bonusTopUpReason]).toEqual(['800', 'Messe und Kundentag allein betreut']);
  // die Anzeige zieht auf den gespeicherten Stand nach
  await expect(box.getByTestId('bonus-topup-value')).toHaveText('800 €');
  await expect(box).toContainText('Messe und Kundentag allein betreut');
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  await page.waitForTimeout(1000);
  expect(await topUpLog()).toEqual([]);
});

// Sonderaufstockung (Gesamtprüfung), Test umgedreht mit „Inzwischen gelöscht G1“: Früher legte das Speichern eine
// inzwischen gelöschte Beurteilung (Papierkorb in einem anderen Fenster) still neu an, die Aufstockung kam aus dem Stand
// beim Öffnen mit. Seit der Entscheidung vom 08.12.2026 (Antwort 2 „ja“) wird mit dem Schalter NEXT_PUBLIC_NW_GELOESCHT
// nichts mehr angelegt; im Teststand ist er immer an. Nach dem Zurückholen (gleiche ID, alle Felder) speichert HR mit
// merge hinein, die Aufstockung kommt aus dem zurückgeholten Stand, und das Protokoll meldet nichts (HR hat sie nicht
// geändert). Der Weg ohne Schalter (stilles Neuanlegen samt topUpSource) ist unveränderter Code und bleibt durch die
// Einheitentests von topUpSource abgedeckt; im Browser lässt sich der Schalter nicht ausschalten (kein Browser-Schlüssel).
// Seit „Inzwischen gelöscht G2“ erscheint dabei der Hinweis „Inzwischen gelöscht“ statt der Meldung „Nicht gespeichert“.
test('Nur die Führungskraft: HR speichert eine inzwischen gelöschte Beurteilung, nichts wird neu angelegt; nach dem Zurückholen kommt die Aufstockung mit', async ({ page }) => {
  await on(page);
  const id = 'teamAppraisals/ap-clara-review';
  const doc = await readDoc(id);
  await patchDoc(id, { status: 'draft', formData: { ...doc.formData, plannedBonus: '5000', bonusTopUp: '400', bonusTopUpReason: 'Messe allein betreut' } });
  const kept = await readDoc(id);
  await login(page, USERS.hr);
  await openClara(page);
  const box = page.getByTestId('bonus-topup');
  await expect(box.getByTestId('bonus-topup-value')).toHaveText('400 €');
  // inzwischen ist die Unterlage gelöscht (nur im Emulator)
  const res = await fetch(`http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents/${id}`, { method: 'DELETE', headers: { Authorization: 'Bearer owner' } });
  expect(res.ok).toBe(true);
  expect(await readDoc(id)).toBeNull();
  await page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ }).fill('Ruhig unter Druck');
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  // Inzwischen gelöscht G2: statt der allgemeinen Meldung „Nicht gespeichert“ der Hinweis „Inzwischen gelöscht“
  const gone = page.getByRole('dialog', { name: 'Inzwischen gelöscht' });
  await expect(gone).toBeVisible({ timeout: 15000 });
  expect(await readDoc(id)).toBeNull();
  expect(await topUpLog()).toEqual([]);
  await gone.getByRole('button', { name: 'Zurück zum Bogen' }).click();
  await expect(gone).toHaveCount(0);
  // HR holt die Beurteilung zurück (gleiche ID, alle Felder wie beim Löschen) und speichert erneut
  await setDoc(id, kept);
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  await expect(page.getByText(/Beurteilung für Clara Beispiel als Entwurf gespeichert/)).toBeVisible({ timeout: 15000 });
  await expect.poll(async () => (await readDoc(id))?.formData?.strengths1, { timeout: 10000 }).toBe('Ruhig unter Druck');
  const after = await readDoc(id);
  expect([after.formData.bonusTopUp, after.formData.bonusTopUpReason, after.formData.plannedBonus]).toEqual(['400', 'Messe allein betreut', '5000']);
  await expect(box.getByTestId('bonus-topup-value')).toHaveText('400 €');
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  await page.waitForTimeout(1000); // das Protokoll wird nach dem Speichern geschrieben: kurz warten, dann darf keins da sein
  expect(await topUpLog()).toEqual([]);
});

// Sonderaufstockung P3: Knopf „Sonderaufstockung hinzufügen“. Öffnen schreibt nichts; alte Unterlagen bekommen ohne
// Eingabe keine neuen Schlüssel. „Sonderaufstockung entfernen“ leert Betrag und Begründung (leere Zeichenkette, weil
// mit merge gespeichert wird) nach einer Rückfrage; ohne Werte schließt der Kasten sofort. Der Fokus geht jeweils mit.
const DAVID = `/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`;

test('Knopf: Öffnen ohne Eingabe schreibt nichts, Entfernen ohne Werte schließt ohne Rückfrage', async ({ page }) => {
  await on(page);
  const id = 'teamAppraisals/ap-david-draft';
  const doc = await readDoc(id);
  await patchDoc(id, { formData: { ...doc.formData, plannedBonus: '5000' } });
  await login(page, USERS.managerA);
  await page.goto(DAVID);
  const add = addButton(page);
  await expect(add).toBeVisible({ timeout: 15000 });
  const box = page.getByTestId('bonus-topup');
  await expect(box).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
  await add.click();
  const amount = box.getByLabel(/Sonderaufstockung in €/);
  await expect(amount).toBeFocused();
  await expect(add).toHaveCount(0);
  await expect(box.getByLabel(/Begründung/)).toHaveCount(0); // die Begründung kommt erst mit einem Betrag
  await expect(page.getByTestId('form-dirty')).toHaveCount(0); // Öffnen ändert nichts
  expect(await axe(page)).toEqual([]);
  // ohne Werte: Entfernen schließt sofort, der Fokus geht zurück an den Knopf
  await box.getByRole('button', { name: REMOVE }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(box).toHaveCount(0);
  await expect(add).toBeFocused();
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  // geöffnet lassen und etwas anderes speichern: keine neuen Schlüssel, kein Protokoll
  await add.click();
  await expect(amount).toBeFocused();
  await page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ }).fill('Ruhig unter Druck');
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  await expect.poll(async () => (await readDoc(id)).formData.strengths1, { timeout: 10000 }).toBe('Ruhig unter Druck');
  const after = await readDoc(id);
  expect(['bonusTopUp', 'bonusTopUpReason'].filter((k) => k in after.formData)).toEqual([]);
  expect(after.formData.plannedBonus).toBe('5000');
  await page.waitForTimeout(1000); // das Protokoll wird nach dem Speichern geschrieben: kurz warten, dann darf keins da sein
  expect(await topUpLog()).toEqual([]);
});

test('Knopf: Entfernen leert Betrag und Begründung nach Rückfrage, Protokoll 400 € → 0 €', async ({ page }) => {
  await on(page);
  const id = 'teamAppraisals/ap-david-draft';
  const doc = await readDoc(id);
  await patchDoc(id, { formData: { ...doc.formData, plannedBonus: '5000', bonusTopUp: '400', bonusTopUpReason: 'Einspringen im Lager' } });
  await login(page, USERS.managerA);
  await page.goto(DAVID);
  const box = page.getByTestId('bonus-topup');
  const amount = box.getByLabel(/Sonderaufstockung in €/);
  await expect(amount).toHaveValue('400', { timeout: 15000 }); // gespeichert: der Kasten steht ohne Knopf offen
  await expect(addButton(page)).toHaveCount(0);
  const remove = box.getByRole('button', { name: REMOVE });
  // Abbrechen lässt alles stehen
  await remove.click();
  const dlg = page.getByRole('dialog', { name: 'Sonderaufstockung entfernen?' });
  await expect(dlg).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await dlg.getByRole('button', { name: 'Abbrechen' }).click();
  await expect(dlg).toHaveCount(0);
  await expect(amount).toHaveValue('400');
  await expect(box.getByLabel(/Begründung/)).toHaveValue('Einspringen im Lager');
  await expect(remove).toBeFocused();
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  // Entfernen leert beide; der Kasten schließt, der Fokus geht an den Knopf
  await remove.click();
  await dlg.getByRole('button', { name: 'Entfernen' }).click();
  await expect(box).toHaveCount(0);
  await expect(addButton(page)).toBeFocused();
  await expect(page.getByTestId('bonus-grand-total')).toHaveCount(0);
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  await expect.poll(async () => (await readDoc(id)).formData.bonusTopUp, { timeout: 10000 }).toBe('');
  const after = await readDoc(id);
  expect([after.formData.bonusTopUp, after.formData.bonusTopUpReason, after.formData.plannedBonus]).toEqual(['', '', '5000']);
  await expect.poll(async () => (await topUpLog()).map((e) => [e.target, e.from, e.to, e.reason]), { timeout: 10000 })
    .toEqual([['ap-david-draft', '400 €', '0 €', '']]);
  // neu geöffnet: leere Schlüssel, der Kasten bleibt zu, bis man den Knopf drückt
  await page.reload();
  await expect(addButton(page)).toBeVisible({ timeout: 15000 });
  await expect(box).toHaveCount(0);
});

test('Knopf: Gespeicherten Betrag ohne Begründung leeren, der Kasten bleibt offen', async ({ page }) => {
  await on(page);
  const id = 'teamAppraisals/ap-david-draft';
  const doc = await readDoc(id);
  await patchDoc(id, { formData: { ...doc.formData, plannedBonus: '5000', bonusTopUp: '400' } });
  await login(page, USERS.managerA);
  await page.goto(DAVID);
  const box = page.getByTestId('bonus-topup');
  const amount = box.getByLabel(/Sonderaufstockung in €/);
  await expect(amount).toHaveValue('400', { timeout: 15000 });
  await amount.fill('');
  await expect(amount).toBeVisible(); // bleibt offen, obwohl weder Betrag noch Begründung dasteht
  await expect(amount).toBeFocused();
  await expect(addButton(page)).toHaveCount(0);
  await amount.pressSequentially('250');
  await expect(amount).toHaveValue('250');
  await expect(page.getByTestId('bonus-grand-total')).toHaveText(/Sonderaufstockung\s*250 €$/); // Ziel noch bei 0 %
});

test('Knopf: HR und die geteilte Führungskraft sehen keinen Knopf', async ({ page }) => {
  await on(page);
  const cid = 'teamAppraisals/ap-clara-review';
  const clara = await readDoc(cid);
  await patchDoc(cid, { status: 'draft', formData: { ...clara.formData, plannedBonus: '5000' } });
  const fid = 'teamAppraisals/ap-frieda-review';
  const frieda = await readDoc(fid);
  await patchDoc(fid, { formData: { ...frieda.formData, plannedBonus: '5000' } });
  await login(page, USERS.hr);
  await openClara(page);
  await expect(page.getByTestId('bonus-calc')).toBeVisible(); // es gibt eine Bonus-Berechnung: die Führungskraft hätte den Knopf
  await expect(addButton(page)).toHaveCount(0);
  await expect(page.getByTestId('bonus-topup')).toHaveCount(0);
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-frieda&jahr=${YEAR}&id=ap-frieda-review`);
  await expect(page.getByRole('button', { name: 'Abschließen' })).toBeVisible({ timeout: 15000 }); // Bogen entsperrt (Bearbeiten)
  await expect(page.getByTestId('bonus-calc')).toBeVisible();
  await expect(addButton(page)).toHaveCount(0);
  await expect(page.getByTestId('bonus-topup')).toHaveCount(0);
});

// Sonderaufstockung P4: Auch ohne geplanten Bonus darf die Führungskraft aufstocken (dann als Sonderbonus). Ohne
// Bonus-Berechnung steht im Kasten nur die Zeile „Sonderaufstockung“: keine „Auszahlung laut Zielen“ und keine Summe.
test('Ohne geplanten Bonus: Sonderbonus eintragen, begründen und abschließen, ohne Auszahlung laut Zielen und ohne Summe', async ({ page }) => {
  await on(page);
  const id = 'teamAppraisals/ap-clara-review';
  await patchDoc(id, { status: 'draft' }); // plannedBonus ist in den Testdaten leer
  await login(page, USERS.managerA);
  await openClara(page);
  const add = addButton(page);
  await expect(add).toBeVisible();
  await expect(page.getByTestId('bonus-calc')).toHaveCount(0); // kein geplanter Bonus, keine Bonus-Berechnung
  const before = await gps(page).textContent();
  await add.click();
  const box = page.getByTestId('bonus-topup');
  const amount = box.getByLabel(/Sonderaufstockung in €/);
  await expect(amount).toBeFocused();
  await expect(box).toContainText('Auch ohne geplanten Bonus möglich (dann als Sonderbonus).');
  // Seit P5 sieht die beurteilte Person Betrag und Begründung (freigegebene Fassung); das steht vorab am Feld
  await expect(box).toContainText(SEEN);
  await page.keyboard.type('750');
  await expect(amount).toHaveValue('750');
  await expect(box.getByTestId('bonus-topup-line')).toHaveText(/^Sonderaufstockung\s*750 €$/);
  await expect(box).not.toContainText('Auszahlung laut Zielen');
  await expect(page.getByTestId('bonus-grand-total')).toHaveCount(0);
  await expect(page.getByTestId('bonus-topup-high')).toHaveCount(0); // ohne Plan kein Vergleich mit dem geplanten Bonus
  await expect(gps(page)).toHaveText(String(before)); // der Score bleibt
  expect(await axe(page)).toEqual([]);

  // ohne Begründung gesperrt wie mit Plan; die Meldung schickt zum Kasten, nicht zur Bonus-Berechnung
  await page.getByRole('button', { name: 'Abschließen' }).click();
  const dlg = page.getByRole('dialog');
  await expect(dlg).toContainText('750 €');
  await expect(dlg).toContainText('im Kasten „Sonderaufstockung“');
  await expect(dlg).not.toContainText('Bonus-Berechnung');
  await dlg.getByRole('button', { name: 'Verstanden' }).click();
  await expect(box.getByLabel(/Begründung/)).toBeFocused();
  await box.getByLabel(/Begründung/).fill('Inventur am Wochenende allein vorbereitet');
  await page.getByRole('button', { name: 'Abschließen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /abschließen/i }).click();
  await expect(page).toHaveURL(/\/team$/);
  const done = await readDoc(id);
  expect([done.status, done.formData.plannedBonus, done.formData.bonusTopUp, done.formData.bonusTopUpReason])
    .toEqual(['completed', '', '750', 'Inventur am Wochenende allein vorbereitet']);
  expect(Object.keys(done).filter((k) => /total/i.test(k))).toEqual([]); // kein gespeicherter Gesamtbetrag
  await expect.poll(async () => (await topUpLog()).map((e) => [e.target, e.from, e.to, e.reason]), { timeout: 10000 })
    .toEqual([['ap-clara-review', '0 €', '750 €', 'Inventur am Wochenende allein vorbereitet']]);
});

// Sonderaufstockung (Gesamtprüfung): Lesend ohne Bonus-Berechnung steht der Betrag nur einmal da (oben im Kasten), wie in
// der PDF-Ansicht. Die Zeile „Sonderaufstockung“ unten gibt es ohne Bonus-Berechnung nur im Eingabezweig (Test oben).
test('Lesend ohne Bonus-Berechnung: Der Betrag steht einmal da, wie in der PDF-Ansicht', async ({ page }) => {
  await on(page);
  const id = 'teamAppraisals/ap-frieda-review';
  const doc = await readDoc(id);
  await patchDoc(id, { formData: { ...doc.formData, plannedBonus: '', bonusTopUp: '750', bonusTopUpReason: 'Jahresabschluss allein gestemmt' } });
  await login(page, USERS.managerA); // Frieda ist mit Anna geteilt: Sie liest nur
  await page.goto(`/team/beurteilung?m=tm-frieda&jahr=${YEAR}&id=ap-frieda-review`);
  await expect(page.getByRole('button', { name: 'Abschließen' })).toBeVisible({ timeout: 15000 }); // Bogen entsperrt (Bearbeiten)
  const box = page.getByTestId('bonus-topup');
  await expect(box.getByTestId('bonus-topup-lead-only')).toHaveText(LEAD_ONLY);
  await expect(box).toContainText(SEEN); // der Hinweis steht auch lesend da
  await expect(page.getByTestId('bonus-calc')).toHaveCount(0); // kein geplanter Bonus, keine Bonus-Berechnung
  await expect(box.getByTestId('bonus-topup-value')).toHaveText('750 €');
  await expect(box.getByTestId('bonus-topup-line')).toHaveCount(0); // keine zweite Zeile mit demselben Betrag
  await expect(page.getByTestId('bonus-grand-total')).toHaveCount(0);
  await expect(box).not.toContainText('Auszahlung laut Zielen');
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  await page.getByTestId('form-pdf').click();
  await expect(page.getByTestId('reader-topup')).toContainText('Sonderaufstockung: 750 €');
  await expect(page.getByTestId('reader-payout')).toHaveCount(0);
});

// Sonderaufstockung (Gesamtprüfung): Geplanter Bonus ohne Ziele ist die andere Hälfte von „keine Bonus-Berechnung“
// (hasCalc im Bogen, calc.rows in der PDF-Ansicht, wie bei der eigenen CSV-Datei). Auch dann keine „Auszahlung laut Zielen
// 0 €“ und keine Summe; der Hinweis „höher als der geplante Bonus“ vergleicht weiter mit dem Plan. An der abgeschlossenen
// Beurteilung (ein Entwurf ohne Ziele übernähme beim Öffnen die Ziele aus der Zielvereinbarung).
test('Geplanter Bonus ohne Ziele: keine Auszahlung laut Zielen und keine Summe, im Bogen und in der PDF-Ansicht', async ({ page }) => {
  await on(page);
  const id = 'teamAppraisals/ap-clara-review';
  const doc = await readDoc(id);
  await patchDoc(id, { goals: [], formData: { ...doc.formData, plannedBonus: '5000', bonusTopUp: '6000', bonusTopUpReason: 'Messe allein betreut' } });
  await login(page, USERS.managerA);
  await openClara(page);
  const box = page.getByTestId('bonus-topup');
  await expect(box.getByTestId('bonus-topup-amount')).toHaveValue('6000'); // „Bearbeiten“ klicken die Test-Hilfen (form-edit)
  await expect(page.getByTestId('bonus-calc')).toHaveCount(0);
  await expect(box.getByTestId('bonus-topup-line')).toHaveText(/^Sonderaufstockung\s*6\.000 €$/);
  await expect(page.getByTestId('bonus-grand-total')).toHaveCount(0);
  await expect(box).not.toContainText('Auszahlung laut Zielen');
  await expect(page.getByTestId('bonus-topup-high')).toBeVisible(); // mit Plan vergleicht der Hinweis weiter
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  await page.getByTestId('form-pdf').click();
  const reader = page.getByTestId('doc-reader');
  await expect(reader.getByTestId('reader-topup')).toContainText('Sonderaufstockung: 6.000 €');
  await expect(reader.getByTestId('reader-payout')).toHaveCount(0);
  await expect(reader).not.toContainText('Auszahlung');
  expect((await readDoc(id)).goals).toEqual([]); // Öffnen hat keine Ziele übernommen
});

// Sonderaufstockung P4 (R5): Die sechs Stellen bleiben nur als Schutz gegen Tippfehler. Eine längere Eingabe wird
// nicht mehr still gekürzt („1.200.000“ ergab früher 120.000 €), sondern nicht übernommen, und ein Hinweis erscheint.
test('Mehr als sechs Stellen: Eingabe wird nicht übernommen, ein Hinweis erscheint', async ({ page }) => {
  await on(page);
  const id = 'teamAppraisals/ap-david-draft';
  const doc = await readDoc(id);
  await patchDoc(id, { formData: { ...doc.formData, plannedBonus: '5000' } });
  await login(page, USERS.managerA);
  await page.goto(DAVID);
  await expect(addButton(page)).toBeVisible({ timeout: 15000 });
  await addButton(page).click();
  const box = page.getByTestId('bonus-topup');
  const amount = box.getByLabel(/Sonderaufstockung in €/);
  const tooLong = page.getByTestId('bonus-topup-too-long');
  const TEXT = 'Höchstens 6 Stellen (bis 999.999 €). Die Eingabe wurde nicht übernommen, bitte prüfe den Betrag.';
  await expect(amount).toBeFocused();
  await page.keyboard.type('999999');
  await expect(amount).toHaveValue('999999');
  await expect(tooLong).toHaveCount(0);
  await page.keyboard.type('9'); // die siebte Stelle wird nicht angenommen
  await expect(amount).toHaveValue('999999');
  await expect(tooLong).toHaveText(TEXT);
  // der Hinweis gehört zum Feld (Screenreader) und steht in einem Bereich, der Änderungen ansagt
  const described = await amount.evaluate((el) => (el.getAttribute('aria-describedby') || '').split(' ').map((x) => document.getElementById(x)?.textContent || '').join(' '));
  expect(described).toContain(TEXT);
  await expect(page.getByRole('status').filter({ hasText: TEXT })).toHaveCount(1);
  expect(await axe(page)).toEqual([]);

  // eine gültige Eingabe nimmt den Hinweis weg; eingefügt mit Tausenderpunkten bleibt der bisherige Betrag
  await amount.fill('250');
  await expect(amount).toHaveValue('250');
  await expect(tooLong).toHaveCount(0);
  await amount.fill('1.200.000');
  await expect(amount).toHaveValue('250');
  await expect(tooLong).toHaveText(TEXT);
  await expect(page.getByTestId('bonus-grand-total')).toHaveText(/Sonderaufstockung\s*250 €$/); // Ziel noch bei 0 %
  await box.getByLabel(/Begründung/).fill('Einspringen im Lager über Wochen');
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  await expect.poll(async () => (await readDoc(id)).formData.bonusTopUp, { timeout: 10000 }).toBe('250');
  expect((await readDoc(id)).formData.bonusTopUpReason).toBe('Einspringen im Lager über Wochen');
});

// Sonderaufstockung P5: Die beurteilte Person sieht nur die freigegebene Fassung (Stand vom Tag des Teilens, sharedSnapshot).
// Weicht die Aufstockung im Bogen davon ab, sagt der Kasten das der Führungskraft, und nur ihr. Der Hinweis bleibt nach
// dem Speichern und nach dem Entfernen der Aufstockung stehen, solange die Freigabe den alten Stand zeigt.
// Sonderaufstockung P5 (Nachbesserung, Test angepasst): Neu freigeben geht nur bei einer abgeschlossenen Beurteilung (Team-
// Liste: „Erst abschließen, dann freigeben.“). Mit ungespeicherten Änderungen oder als Entwurf nennt der Hinweis deshalb
// zuerst „speichern und abschließen“ (STALE_TAIL_SAVE); nur abgeschlossen und unverändert die kurze Fassung (STALE_TAIL).
const STALE_TAIL = 'Damit die Person den neuen Stand sieht: Freigabe zurücknehmen und erneut freigeben.';
const STALE_TAIL_SAVE = 'Damit die Person den neuen Stand sieht: speichern und abschließen, dann Freigabe zurücknehmen und erneut freigeben.';
test('Freigegebene Beurteilung: Hinweis an die Führungskraft, wenn die freigegebene Fassung eine andere Aufstockung zeigt', async ({ page }) => {
  await on(page);
  const id = 'teamAppraisals/ap-clara-review';
  const doc = await readDoc(id);
  const formData = { ...doc.formData, plannedBonus: '5000', bonusTopUp: '400', bonusTopUpReason: 'Messe allein betreut' };
  const shared = { ...doc, formData }; delete shared.versionHistory; delete shared.id;
  await patchDoc(id, { formData, sharedWithEmployee: true, sharedWithEmployeeAt: `${YEAR}-11-21T10:00:00.000Z`, sharedEmployeeEmail: 'test.c.beispiel@niederwiesergroup.com', sharedSnapshot: shared });
  await login(page, USERS.managerA);
  await openClara(page);
  const box = page.getByTestId('bonus-topup');
  const amount = box.getByLabel(/Sonderaufstockung in €/);
  const stale = page.getByTestId('bonus-topup-stale');
  await expect(amount).toHaveValue('400'); // „Bearbeiten“ klicken die Test-Hilfen (form-edit)
  await expect(stale).toHaveCount(0); // gleicher Stand wie freigegeben: kein Hinweis
  await amount.fill('600');
  await expect(stale).toHaveText(`Die freigegebene Fassung zeigt 400 €. ${STALE_TAIL_SAVE}`);
  await expect(box.getByRole('status').filter({ hasText: STALE_TAIL_SAVE })).toHaveCount(1);
  expect(await axe(page)).toEqual([]);
  // gleicher Betrag, andere Begründung
  await amount.fill('400');
  await expect(stale).toHaveCount(0);
  await box.getByLabel(/Begründung/).fill('Messe allein betreut und Kunden gewonnen');
  await expect(stale).toHaveText(`Die freigegebene Fassung zeigt eine andere Begründung. ${STALE_TAIL_SAVE}`);
  await amount.fill('600');
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  await expect(page.getByRole('dialog')).toBeVisible(); // abgeschlossen: Rückfrage „zurück auf Entwurf“
  await page.getByRole('dialog').getByRole('button').last().click();
  await expect.poll(async () => (await readDoc(id)).formData.bonusTopUp, { timeout: 10000 }).toBe('600');
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  await expect(stale).toHaveText(`Die freigegebene Fassung zeigt 400 €. ${STALE_TAIL_SAVE}`); // bleibt nach dem Speichern
  const saved = await readDoc(id);
  expect([saved.sharedWithEmployee, saved.sharedSnapshot.formData.bonusTopUp, saved.sharedSnapshot.formData.bonusTopUpReason]).toEqual([true, '400', 'Messe allein betreut']);

  // HR liest dieselbe Beurteilung ohne Hinweis (nur die Führungskraft teilt neu)
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);
  await login(page, USERS.hr);
  await openClara(page);
  await expect(box.getByTestId('bonus-topup-value')).toHaveText('600 €');
  await expect(stale).toHaveCount(0);
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);

  // neu geöffnet sieht die Führungskraft den Hinweis wieder; nach dem Entfernen steht er beim Knopf
  await login(page, USERS.managerA);
  await openClara(page);
  await expect(amount).toHaveValue('600');
  await expect(stale).toHaveText(`Die freigegebene Fassung zeigt 400 €. ${STALE_TAIL_SAVE}`);
  await box.getByRole('button', { name: REMOVE }).click();
  await page.getByRole('dialog', { name: 'Sonderaufstockung entfernen?' }).getByRole('button', { name: 'Entfernen' }).click();
  await expect(box).toHaveCount(0);
  await expect(addButton(page)).toBeFocused();
  await expect(stale).toHaveText(`Die freigegebene Fassung zeigt 400 €. ${STALE_TAIL_SAVE}`);
  expect(await axe(page)).toEqual([]);
});

// Sonderaufstockung P5 (Nachbesserung): Im Lesemodus der abgeschlossenen Beurteilung lässt sich neu freigeben, der Hinweis
// nennt nur „Freigabe zurücknehmen und erneut freigeben“. Nach einer Änderung im Bogen kommt „speichern und abschließen“ dazu.
test.describe('Freigegebene Beurteilung im Lesemodus', () => {
  test.use({ readMode: 'keep' }); // „Bearbeiten“ klickt hier der Test selbst
  test('abgeschlossen und unverändert: kurzer Hinweis; nach einer Änderung zuerst speichern und abschließen', async ({ page }) => {
    await on(page);
    const id = 'teamAppraisals/ap-clara-review';
    const doc = await readDoc(id);
    expect(doc.status).toBe('completed');
    const sharedFd = { ...doc.formData, plannedBonus: '5000', bonusTopUp: '400', bonusTopUpReason: 'Messe allein betreut' };
    const shared = { ...doc, formData: sharedFd }; delete shared.versionHistory; delete shared.id;
    await patchDoc(id, { formData: { ...sharedFd, bonusTopUp: '600' }, sharedWithEmployee: true, sharedWithEmployeeAt: `${YEAR}-11-21T10:00:00.000Z`, sharedEmployeeEmail: 'test.c.beispiel@niederwiesergroup.com', sharedSnapshot: shared });
    await login(page, USERS.managerA);
    await openClara(page);
    const box = page.getByTestId('bonus-topup');
    const stale = page.getByTestId('bonus-topup-stale');
    await expect(page.getByTestId('form-edit')).toBeVisible(); // Lesemodus
    await expect(box.getByTestId('bonus-topup-value')).toHaveText('600 €');
    await expect(stale).toHaveText(`Die freigegebene Fassung zeigt 400 €. ${STALE_TAIL}`);
    expect(await axe(page)).toEqual([]);
    await page.getByTestId('form-edit').click();
    const amount = box.getByLabel(/Sonderaufstockung in €/);
    await expect(amount).toHaveValue('600');
    await expect(stale).toHaveText(`Die freigegebene Fassung zeigt 400 €. ${STALE_TAIL}`); // nur entsperrt, nichts geändert
    await amount.fill('700');
    await expect(stale).toHaveText(`Die freigegebene Fassung zeigt 400 €. ${STALE_TAIL_SAVE}`);
    await expect(box.getByRole('status').filter({ hasText: STALE_TAIL_SAVE })).toHaveCount(1);
    expect(await axe(page)).toEqual([]);
    expect((await readDoc(id)).formData.bonusTopUp).toBe('600'); // nur angezeigt, nichts gespeichert
  });
});

// Sonderaufstockung P6: Die Lese-/PDF-Ansicht aus dem Bogen (Führungskraft, auch HR) zeigt unter der Aufstockung dieselben
// Zeilen wie der Kasten im Bogen: Auszahlung laut Zielen, Sonderaufstockung und die Summe. Nur mit Bonus-Berechnung
// (geplanter Bonus und Ziele, ungefilterte Zielliste wie im Bogen); sonst steht nur der Betrag da. Gerechnet wird nur zur
// Anzeige, gespeichert wird nichts. „Mein Bereich“ zeigt die Zeilen nie (R3, tests/web/ich.spec.mjs).
const payoutLines = (goals, topUp, total) => new RegExp(`^Auszahlung laut Zielen\\s*${goals} €\\s*Sonderaufstockung\\s*\\+ ${topUp} €\\s*Auszahlung inkl\\. Sonderaufstockung\\s*${total} €$`);
test('PDF-Ansicht der Führungskraft: Auszahlung laut Zielen, Sonderaufstockung und Summe wie im Bogen; ohne Bonus-Berechnung nur der Betrag', async ({ page }) => {
  await on(page);
  const id = 'teamAppraisals/ap-clara-review';
  const doc = await readDoc(id);
  await patchDoc(id, { formData: { ...doc.formData, plannedBonus: '5000', bonusTopUp: '400', bonusTopUpReason: 'Messe allein betreut' } });
  await login(page, USERS.managerA);
  await openClara(page);
  await expect(page.getByTestId('bonus-total')).toHaveText('Tatsächliche Auszahlung: 4.800 € (96 %)');
  await expect(page.getByTestId('bonus-grand-total')).toHaveText(/5\.200 €$/);
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  await page.getByTestId('form-pdf').click();
  const reader = page.getByTestId('doc-reader');
  const payout = reader.getByTestId('reader-payout');
  await expect(payout).toHaveText(payoutLines('4.800', '400', '5.200'));
  await expect(payout.getByTestId('reader-grand-total')).toHaveText(/^Auszahlung inkl\. Sonderaufstockung\s*5\.200 €$/);
  await expect(reader.getByTestId('reader-topup')).toContainText('Sonderaufstockung: 400 €');
  await expect(reader).toContainText('Geplanter Bonus bei 100 %: 5.000 €'); // Zeile wie bisher
  expect(await axe(page)).toEqual([]);
  await page.emulateMedia({ media: 'print' });
  await expect(payout).toBeVisible(); // auch im PDF für die Personalakte
  await page.emulateMedia({ media: 'screen' });

  // Ziel ohne Namen: Der Block „Ziele“ fehlt, die Bonus-Berechnung rechnet wie im Bogen mit der ungefilterten Zielliste
  await patchDoc(id, { goals: [{ id: 1, name: '', weight: 100, achievement: 50 }] });
  await openClara(page);
  await expect(page.getByTestId('bonus-total')).toHaveText('Tatsächliche Auszahlung: 2.500 € (50 %)');
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  await page.getByTestId('form-pdf').click();
  await expect(reader.getByTestId('reader-goals')).toHaveCount(0);
  await expect(payout).toHaveText(payoutLines('2.500', '400', '2.900'));

  // ohne geplanten Bonus keine Bonus-Berechnung: nur der Betrag, keine Auszahlung laut Zielen und keine Summe (wie im Bogen)
  await patchDoc(id, { formData: { ...doc.formData, plannedBonus: '', bonusTopUp: '400', bonusTopUpReason: 'Messe allein betreut' } });
  await openClara(page);
  await expect(page.getByTestId('bonus-calc')).toHaveCount(0);
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  await page.getByTestId('form-pdf').click();
  await expect(reader.getByTestId('reader-topup')).toContainText('Sonderaufstockung: 400 €');
  await expect(payout).toHaveCount(0);
  await expect(reader).not.toContainText('Auszahlung');
  const saved = await readDoc(id);
  expect(Object.keys(saved).concat(Object.keys(saved.formData)).filter((k) => /total|payout/i.test(k))).toEqual([]); // nichts gespeichert
});
