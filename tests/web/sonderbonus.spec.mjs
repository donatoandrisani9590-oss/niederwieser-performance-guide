// Neue App: Sonderaufstockung zum Bonus mit Begründung (Wunsch des Auftraggebers vom 07.12.2026).
// Hinter dem Schalter NEXT_PUBLIC_NW_SONDERBONUS; im Test der Browser-Schlüssel nw_web_sonderbonus (nur Emulator).
// Gespeichert wird in formData.bonusTopUp und formData.bonusTopUpReason. GPS und die bisherige Zeile
// „Tatsächliche Auszahlung“ bleiben unverändert; die Summe steht in einer eigenen Zeile.
import { test, expect, seed, USERS, login, axe, readDoc, patchDoc, openOldApp, oldMemberRow } from './helpers.mjs';
import { YEAR, listDocs } from '../e2e/seed.mjs';

const on = (page) => page.addInitScript(() => { try { window.sessionStorage.setItem('nw_web_sonderbonus', '1'); } catch { /* ohne Speicher bleibt der Schalter aus */ } });
const openClara = async (page) => {
  await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
  await expect(page.getByTestId('sec-goals')).toBeVisible({ timeout: 15000 });
};
const gps = (page) => page.getByTestId('review-gps').filter({ visible: true });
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
});

test('Mit Schalter: eintragen, Summe in eigener Zeile, GPS unverändert; Abschließen ohne Begründung gesperrt, Entwurf geht', async ({ page }) => {
  await on(page);
  await login(page, USERS.managerA);
  await openClara(page);
  await expect(page.getByTestId('bonus-topup')).toHaveCount(0); // ohne geplanten Bonus gibt es keine Berechnung und keine Aufstockung
  await page.getByTestId('sec-talk').getByLabel(/Bonus/).fill('5000');
  const box = page.getByTestId('bonus-topup');
  await expect(box).toBeVisible();
  const before = await gps(page).textContent();
  const goalsMark = page.getByTestId('flow-outline').getByRole('listitem').nth(1).getByTestId('open-mark');
  await expect(goalsMark).toHaveCount(0);

  // ganze Euro wie beim geplanten Bonus der bisherigen App: das Komma und die Cent danach werden nicht angenommen
  const amount = box.getByLabel(/Sonderaufstockung in €/);
  await amount.click();
  await page.keyboard.type('1500,50');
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
  await box.getByLabel(/Sonderaufstockung in €/).fill('250');
  await expect(page.getByTestId('bonus-grand-total')).toHaveText(/5\.050 €$/);
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(390);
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
