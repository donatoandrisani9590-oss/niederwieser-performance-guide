#!/usr/bin/env node
// Platz-Prüfung: Erscheint jede historische Unterlage weiter an ihrem Platz (Person · Jahr · Art)?
//
// Regel des Auftraggebers (29.11.2026): Das Datenmodell darf wachsen, aber bestehende Unterlagen müssen
// unverändert bleiben und immer wieder an ihrem eigentlichen Platz auftauchen.
//
// Das Skript liest die Zuordnungs-Funktionen direkt aus index.html (es rechnet also mit genau dem Code, der
// in der App läuft), wendet sie auf eine Sicherung an und vergleicht zwei Code-Stände miteinander:
//
//   node tests/tools/platz-pruefung.mjs --sicherung <pfad/firestore_readable.json>            Stand jetzt gegen origin/main
//   node tests/tools/platz-pruefung.mjs --sicherung <pfad> --basis <git-stand>                 gegen einen anderen Stand
//   node tests/tools/platz-pruefung.mjs --sicherung <pfad> --aus <ordner-ausserhalb-des-repos>  schreibt die Liste der Abweichungen
//   node tests/tools/platz-pruefung.mjs --selbsttest                                           prüft das Skript mit erfundenen Daten
//
// Datenschutz: Die Sicherung wird nur gelesen. Auf dem Bildschirm erscheinen nur Zahlen. Die Liste unter --aus
// enthält Kennungen (keine Namen, keine Inhalte) und gehört nicht ins Repository.
// Ende mit Fehler (Exit 1), wenn eine Unterlage ihren Platz wechselt oder aus allen Ansichten fällt.

process.env.TZ = process.env.NW_TZ || 'Europe/Rome'; // Die App rechnet das Jahr in der Ortszeit des Browsers

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf('--' + name); return i >= 0 ? (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true) : null; };

// Funktionen, die bestimmen, wo eine Unterlage erscheint
const NAMES = ['nwDocYear', 'nwDateCycleYear', 'nwIsGoalDoc', 'nwCycleYear', 'nwMemberStatus'];
// Art einer Unterlage, fest aus dem gespeicherten Typ (unabhängig vom Code-Stand, damit ältere Stände vergleichbar bleiben)
const kindOf = (a) => { const t = String(a.type || ''); return a.isPdfUpload === true || /_pdf$/.test(t) ? 'pdf:' + (t || 'ohne-typ') : /^self/.test(t) ? 'self' : /^goal/.test(t) ? 'goals' : t === 'review' || t === '' ? 'review' : 'sonstige:' + t; };

// Schneidet „const NAME = …;“ aus dem Quelltext (Klammern, Zeichenketten und Kommentare werden beachtet)
function cut(src, name) {
  const m = new RegExp('\\n[ \\t]*const ' + name + ' = ').exec(src);
  if (!m) return null;
  let i = m.index + 1, depth = 0;
  const start = i;
  while (i < src.length) {
    const c = src[i], n = src[i + 1];
    if (c === '/' && n === '/') { i = src.indexOf('\n', i); continue; }
    if (c === '/' && n === '*') { i = src.indexOf('*/', i + 2) + 2; continue; }
    if (c === '"' || c === "'" || c === '`') { i++; while (i < src.length && src[i] !== c) { if (src[i] === '\\') i++; i++; } i++; continue; }
    if (c === '(' || c === '{' || c === '[') depth++;
    else if (c === ')' || c === '}' || c === ']') depth--;
    else if (c === ';' && depth === 0) return src.slice(start, i + 1);
    i++;
  }
  return null;
}

// Baut aus einem index.html-Stand die Zuordnung als ausführbare Funktionen
function load(src, label) {
  const parts = NAMES.map((n) => [n, cut(src, n)]);
  const missing = parts.filter(([, code]) => !code).map(([n]) => n);
  if (missing.length) throw new Error(`${label}: Zuordnungs-Funktion nicht gefunden: ${missing.join(', ')}`);
  const code = `(function () { let teamAppraisals = [];\n${parts.map(([, c]) => c).join('\n')}\n` +
    `return { setSource: (s) => { teamAppraisals = s; }, ${NAMES.join(', ')} }; })()`;
  return vm.runInNewContext(code, { Date, String, Number, Math, Object, Array, JSON, RegExp, isNaN, parseFloat, parseInt, console });
}

// Platz jeder Unterlage und Belegung jedes Feldes der Status-Matrix
function places(fn, data) {
  const members = data.teamMembers.map((m) => ({ ...m, id: m.id || m._id }));
  const docs = data.teamAppraisals.map((a) => ({ ...a, id: a.id || a._id }));
  const memberIds = new Set(members.map((m) => m.id));
  fn.setSource(docs);
  const raw = {}, counts = { ohneMitarbeiter: 0, ohneJahr: 0 };
  const years = new Set();
  for (const a of docs) {
    const year = String(fn.nwIsGoalDoc(a) ? fn.nwDocYear(a) : fn.nwCycleYear(a));
    const kind = kindOf(a);
    if (!memberIds.has(a.employeeId)) counts.ohneMitarbeiter++;
    if (!/^\d{4}$/.test(year)) counts.ohneJahr++; else { years.add(year); years.add(String(Number(year) - 1)); years.add(String(Number(year) + 1)); }
    raw[a.id] = [a.employeeId || '', kind, year].join('|');
  }
  // Was die Team-Übersicht je Mitarbeiter, Jahr und Spalte zeigt
  const shown = {}, seen = new Set();
  // Digital und PDF je Spalte einzeln: Die Team-Übersicht zeigt beides nebeneinander
  const SLOTS = ['selfDigital', 'selfPdf', 'reviewDigital', 'reviewPdf', 'goalsDigital', 'goalsPdf', 'goalsForReview'];
  for (const m of members) for (const y of years) {
    const st = fn.nwMemberStatus(m, y, docs);
    for (const s of SLOTS) if (st[s] && st[s].id) { shown[[m.id, y, s].join('|')] = st[s].id; seen.add(st[s].id); }
  }
  // Unterlagen eines vorhandenen Mitarbeiters, die in keinem Jahr und keiner Spalte gezeigt werden
  // (ältere Fassungen neben einer neueren sind hier mitgezählt: es wird je Feld nur eine gezeigt)
  const nirgends = docs.filter((a) => memberIds.has(a.employeeId) && !seen.has(a.id)).map((a) => a.id);
  return { raw, shown, counts, nirgends, total: { docs: docs.length, members: members.length } };
}

function compare(base, head) {
  const moved = Object.keys(base.raw).filter((id) => base.raw[id] !== head.raw[id]).map((id) => ({ id, vorher: base.raw[id], nachher: head.raw[id] || 'fehlt' }));
  const keys = new Set([...Object.keys(base.shown), ...Object.keys(head.shown)]);
  const slots = [...keys].filter((k) => base.shown[k] !== head.shown[k]).map((k) => ({ feld: k, vorher: base.shown[k] || 'leer', nachher: head.shown[k] || 'leer' }));
  const lost = base.nirgends.length || head.nirgends.length ? head.nirgends.filter((id) => !base.nirgends.includes(id)) : [];
  return { moved, slots, lost };
}

// Wie nah liegen Erstell-Daten an der Jahresgrenze 1. Juli? (dort entscheidet die Zeitzone über das Jahr)
function boundary(data) {
  return data.teamAppraisals.filter((a) => {
    const d = new Date(a.createdAt || a.submittedAt || '');
    if (isNaN(d)) return false;
    const edge = new Date(d.getFullYear(), 6, 1);
    return Math.abs(d - edge) < 24 * 3600 * 1000;
  }).length;
}

function report(title, base, head, diff, extra = {}) {
  const yearCount = {};
  Object.values(head.raw).forEach((p) => { const [, kind, year] = p.split('|'); const k = year + ' ' + (kind === 'review' ? 'Beurteilung' : kind === 'goals' ? 'Zielvereinbarung' : kind === 'self' ? 'Selbstreflexion' : 'PDF/sonstige'); yearCount[k] = (yearCount[k] || 0) + 1; });
  console.log(title);
  console.log(`  Unterlagen: ${head.total.docs} · Mitarbeiter-Einträge: ${head.total.members}`);
  console.log('  Verteilung jetzt: ' + Object.keys(yearCount).sort().map((k) => `${k}: ${yearCount[k]}`).join(' · '));
  console.log(`  Ohne passenden Mitarbeiter-Eintrag: ${head.counts.ohneMitarbeiter} (vorher ${base.counts.ohneMitarbeiter})`);
  console.log(`  Ohne erkennbares Jahr: ${head.counts.ohneJahr} (vorher ${base.counts.ohneJahr})`);
  console.log(`  In keiner Spalte der Team-Übersicht gezeigt: ${head.nirgends.length} (vorher ${base.nirgends.length})`);
  if (extra.grenze !== undefined) console.log(`  Angelegt innerhalb von 24 Stunden um den 1. Juli (Zeitzone entscheidet): ${extra.grenze}`);
  console.log(`  Unterlagen mit anderem Platz (Person · Art · Jahr): ${diff.moved.length}`);
  console.log(`  Felder der Team-Übersicht mit anderer Unterlage: ${diff.slots.length}`);
  console.log(`  Neu aus allen Spalten gefallen: ${diff.lost.length}`);
}

// ——— Selbsttest mit erfundenen Daten ———
function selftest() {
  const src = readFileSync(join(root, 'index.html'), 'utf8');
  const data = {
    teamMembers: [{ _id: 'm1', name: 'A' }, { _id: 'm2', name: 'B' }],
    teamAppraisals: [
      { _id: 'd1', employeeId: 'm1', type: 'review', status: 'completed', period: '2026', createdAt: '2026-01-20T09:00:00.000Z' }, // Beurteilung für 2025, im Januar geführt
      { _id: 'd2', employeeId: 'm1', type: 'review', status: 'draft', period: '2026', createdAt: '2026-11-10T09:00:00.000Z' },
      { _id: 'd3', employeeId: 'm1', type: 'goals', status: 'completed', period: '2026', createdAt: '2026-01-20T09:00:00.000Z' }, // Ziele behalten ihr Jahr
      { _id: 'd4', employeeId: 'm2', type: 'self_assessment', status: 'completed', period: '2025', createdAt: '2025-12-01T09:00:00.000Z' },
      { _id: 'd5', employeeId: 'weg', type: 'review', status: 'completed', period: '2024', createdAt: '2024-12-01T09:00:00.000Z' }, // Mitarbeiter fehlt
    ],
  };
  const fail = (msg) => { console.error('Selbsttest FEHLGESCHLAGEN: ' + msg); process.exit(1); };
  const head = places(load(src, 'Arbeitsstand'), data);
  if (head.raw.d1 !== 'm1|review|2025') fail('Januar-Beurteilung gehört ins Vorjahr, ist aber ' + head.raw.d1);
  if (head.raw.d3 !== 'm1|goals|2026') fail('Zielvereinbarung behält ihr Jahr, ist aber ' + head.raw.d3);
  if (head.shown['m1|2025|reviewDigital'] !== 'd1' || head.shown['m1|2026|reviewDigital'] !== 'd2') fail('Team-Übersicht zeigt die falsche Beurteilung');
  if (head.counts.ohneMitarbeiter !== 1) fail('Unterlage ohne Mitarbeiter nicht erkannt');
  const same = compare(head, places(load(src, 'Arbeitsstand'), data));
  if (same.moved.length || same.slots.length || same.lost.length) fail('gleicher Stand meldet Abweichungen');
  // Gegenprobe: eine absichtlich verschobene Jahresgrenze muss auffallen
  const broken = src.replace('String(d.getMonth() < 6 ? d.getFullYear() - 1 : d.getFullYear())', 'String(d.getFullYear())');
  if (broken === src) fail('Gegenprobe konnte die Jahresgrenze nicht verändern (Code hat sich geändert, Selbsttest anpassen)');
  const diff = compare(head, places(load(broken, 'Gegenprobe'), data));
  if (!diff.moved.some((x) => x.id === 'd1') || !diff.slots.length) fail('verschobene Jahresgrenze wurde nicht bemerkt');
  console.log('Selbsttest bestanden: Zuordnung gelesen, gleicher Stand ohne Abweichung, verschobene Jahresgrenze erkannt.');
}

if (opt('selbsttest')) { selftest(); process.exit(0); }

const backupPath = opt('sicherung');
if (!backupPath || backupPath === true) { console.error('Aufruf: node tests/tools/platz-pruefung.mjs --sicherung <firestore_readable.json> [--basis origin/main] [--aus <ordner>]\n        node tests/tools/platz-pruefung.mjs --selbsttest'); process.exit(2); }
const data = JSON.parse(readFileSync(backupPath, 'utf8'));
if (!Array.isArray(data.teamAppraisals) || !Array.isArray(data.teamMembers)) { console.error('Die Sicherung enthält keine Listen teamAppraisals und teamMembers.'); process.exit(2); }

const basis = opt('basis') && opt('basis') !== true ? opt('basis') : 'origin/main';
const headSrc = readFileSync(join(root, 'index.html'), 'utf8');
let baseSrc;
try { baseSrc = execFileSync('git', ['show', `${basis}:index.html`], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); }
catch (e) { console.error(`Git-Stand „${basis}“ nicht lesbar: ${String(e.message).split('\n')[0]}`); process.exit(2); }

const base = places(load(baseSrc, basis), data);
const head = places(load(headSrc, 'Arbeitsstand'), data);
const diff = compare(base, head);
report(`Platz-Prüfung: Arbeitsstand gegen ${basis} (Zeitzone ${process.env.TZ})`, base, head, diff, { grenze: boundary(data) });

const out = opt('aus');
if (out && out !== true) {
  const dir = resolve(out);
  if (!relative(root, dir).startsWith('..')) { console.error('--aus muss außerhalb des Repositories liegen (die Liste enthält Kennungen aus der Sicherung).'); process.exit(2); }
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'platz-abweichungen.json'), JSON.stringify({ basis, erstellt: new Date().toISOString(), ...diff, nirgendsGezeigt: head.nirgends }, null, 1));
  console.log(`  Liste der Abweichungen (nur Kennungen): ${join(dir, 'platz-abweichungen.json')}`);
}

const bad = diff.moved.length + diff.slots.length + diff.lost.length;
console.log(bad === 0 ? 'Ergebnis: Jede Unterlage steht an ihrem Platz.' : 'Ergebnis: ABWEICHUNG. Bitte stoppen und klären, bevor etwas eingespielt wird.');
process.exit(bad === 0 ? 0 : 1);
