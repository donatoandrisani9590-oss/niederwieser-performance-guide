// Nutzer-Simulation (Audit): gemeinsame Helfer. Läuft nur gegen den Emulator mit Testdaten.
// Ergebnisse landen als Zeilen in AUDIT_OUT (Ordner), der Bericht wird daraus zusammengestellt.
import fs from 'node:fs';
import path from 'node:path';
import { expect } from '@playwright/test';
import { USERS, YEAR, NEXT_YEAR, createUser, listDocs } from '../e2e/seed.mjs';
import { patchDoc } from '../web/helpers.mjs';

export const OUT = process.env.AUDIT_OUT || '/tmp/audit';
fs.mkdirSync(OUT, { recursive: true });
export const note = (file, row) => fs.appendFileSync(path.join(OUT, file + '.jsonl'), JSON.stringify(row) + '\n');
export const shot = async (page, name) => { fs.mkdirSync(path.join(OUT, 'shots'), { recursive: true }); await page.screenshot({ path: path.join(OUT, 'shots', name + '.png') }).catch(() => {}); };

export const EMIL = { email: 'test.e.probe@niederwiesergroup.com', password: 'Test-1234', name: 'Emil Probe' };
export const NEU = { email: 'test.neu.person@niederwiesergroup.com', password: 'Test-1234', name: 'Nora Neu' };
/** Personen der Simulation anlegen (nach seed()). */
export async function personas() {
  await createUser({ ...EMIL, verified: true });
  await patchDoc('teamMembers/tm-emil', { email: EMIL.email });
  await createUser({ ...NEU, verified: true });
  return {
    hr: { key: 'HR', user: USERS.hr },
    fkA: { key: 'Führungskraft Anna', user: USERS.managerA },
    fkB: { key: 'Führungskraft Bernd', user: USERS.managerB },
    ma: { key: 'Mitarbeiter Emil', user: EMIL },
    neu: { key: 'Neues Konto ohne Zuordnung', user: NEU },
  };
}

export async function signIn(page, user) {
  await page.goto('/anmelden');
  await page.getByLabel('E-Mail-Adresse').fill(user.email);
  await page.getByLabel('Passwort').fill(user.password);
  await page.getByRole('button', { name: 'Anmelden' }).click();
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toContainText('Hallo', { timeout: 20000 });
}
export async function signOut(page) {
  const b = page.getByRole('button', { name: 'Abmelden' }).filter({ visible: true }).first();
  const viaButton = async () => { await b.click({ timeout: 4000 }); const d = page.getByRole('dialog'); await page.waitForTimeout(400); if (await d.count()) await d.getByRole('button').last().click().catch(() => {}); await expect(page).toHaveURL(/\/anmelden$/, { timeout: 10000 }); };
  try { if (!(await b.count())) throw new Error('kein Knopf'); await viaButton(); }
  catch { await page.goto('/wissen').catch(() => {}); await page.evaluate(() => indexedDB.databases().then((d) => Promise.all(d.map((x) => new Promise((r) => { const q = indexedDB.deleteDatabase(x.name); q.onsuccess = q.onerror = q.onblocked = r; }))))).catch(() => {}); await page.goto('/anmelden'); await page.waitForTimeout(800); }
}

/** Sammelt Konsolenfehler und fehlgeschlagene Anfragen; watch.take() liefert und leert sie. */
export function watch(page) {
  let errors = [], failed = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  page.on('response', (r) => { const u = r.url(); if (r.status() >= 400 && !/identitytoolkit|securetoken/.test(u)) failed.push(r.status() + ' ' + u.replace(/^https?:\/\/[^/]+/, '').slice(0, 120)); });
  page.on('requestfailed', (r) => { const u = r.url(); if (!/googleapis\.com|firebaseio|_next\/static|channel\?/.test(u)) failed.push('abgebrochen ' + u.slice(0, 120)); });
  return { take: () => { const x = { errors, failed }; errors = []; failed = []; return x; } };
}
export const dbHash = async () => {
  const names = ['teamMembers', 'teamAppraisals', 'registeredUsers', 'auditLog', 'trash', 'salaryReviewData', 'salaryReviewAccess', 'managerNotes', 'cycleLocks'];
  const out = {};
  for (const n of names) { const docs = await listDocs(n).catch(() => []); out[n] = docs.length + ':' + JSON.stringify(docs.map((d) => [d.name, d.fields])).length; }
  return JSON.stringify(out);
};
export { USERS, YEAR, NEXT_YEAR };
