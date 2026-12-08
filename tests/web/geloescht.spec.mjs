// Neue App: „Inzwischen gelöscht“ (Entscheidung des Auftraggebers vom 08.12.2026, Antwort 2 „ja“).
// Wird eine offene Beurteilung oder Zielvereinbarung währenddessen gelöscht, legt Speichern sie nicht mehr still mit
// derselben ID neu an (nur mit den Feldern des Bogens; der Papierkorb übersprang sie danach). Es wird nichts
// geschrieben, die Eingaben bleiben im Bogen. Schalter NEXT_PUBLIC_NW_GELOESCHT: im Teststand (Emulator) immer an.
// Inzwischen gelöscht G1: Erkennung in saveDocument; die Bögen zeigen vorerst die vorhandene Meldung „Nicht gespeichert“.
import { test, expect, seed, USERS, login, readDoc, patchDoc } from './helpers.mjs';
import { YEAR, PROJECT, listDocs, setDoc } from '../e2e/seed.mjs';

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
// Vorhandene Meldung f.notSaved (G1); „Nicht gespeicherte Änderungen“ in der Fußleiste passt nicht darauf
const notSaved = (page) => page.getByText(/^Nicht gespeichert: Es ist ein Fehler aufgetreten\. Deine Eingaben stehen noch im Bogen\./);
const DRAFT = 'teamAppraisals/ap-david-draft';
const DAVID = `/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`;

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
    await expect(notSaved(page)).toBeVisible({ timeout: 15000 });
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
    await expect(notSaved(page)).toBeVisible({ timeout: 15000 });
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
    await patchDoc(DRAFT, { lastEditedAt: new Date().toISOString(), lastEditedBy: 'jemand.anderes@niederwiesergroup.com' });
    await saveDraft(page).click();
    const conflict = page.getByRole('dialog', { name: 'Inzwischen geändert' });
    await expect(conflict).toBeVisible();
    await remove(DRAFT);
    await conflict.getByRole('button', { name: 'Trotzdem speichern' }).click();
    await expect(notSaved(page)).toBeVisible({ timeout: 15000 });
    expect(await readDoc(DRAFT)).toBeNull();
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
    await expect(notSaved(page)).toBeVisible({ timeout: 15000 });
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
    await expect(notSaved(page)).toBeVisible({ timeout: 15000 });
    expect(await readDoc(DRAFT)).toBeNull();
    // HR holt zurück: gleiche ID, alle Felder wie beim Löschen
    await setDoc(DRAFT, kept);
    await saveDraft(page).click();
    await expect.poll(async () => (await readDoc(DRAFT))?.formData?.strengths1, { timeout: 15000 }).toBe('Bleibt erhalten');
    const after = await readDoc(DRAFT);
    expect([after.id, after.sharedWithEmployee, after.employeeAcknowledgedAt]).toEqual(['ap-david-draft', true, '2026-01-10T10:00:00.000Z']);
    expect(await docIds('tm-david')).toEqual(ids);
    await expect(page.getByTestId('form-dirty')).toHaveCount(0);
    expect(guard.errors).toEqual([]);
  });

  test('f) Ohne Netz: Meldung „keine Verbindung“, nichts angelegt; danach mit Netz gespeichert', async ({ page, guard }) => {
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
    expect(await readDoc(DRAFT)).toBeNull();
    await page.context().setOffline(false);
    await setDoc(DRAFT, kept);
    await saveDraft(page).click();
    await expect.poll(async () => (await readDoc(DRAFT))?.formData?.strengths1, { timeout: 20000 }).toBe('Offline geschrieben');
    await expect(page.getByTestId('form-dirty')).toHaveCount(0);
    expect(guard.errors).toEqual([]);
  });
});
