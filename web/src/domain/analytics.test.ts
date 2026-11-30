// Zwillings-Prüfung der HR-Auswertungen: gleiche Eingaben, gleiche Ergebnisse wie die bisherige App.
// Die Originalstellen (Rechenteil der Reiter „calibration“, „rater-bias“ und „radar“) werden direkt aus
// index.html gelesen und mit vielen erzeugten Datensätzen gegen analytics.ts gerechnet. Dazu Beispiele von Hand.
process.env.TZ = 'Europe/Rome'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import type { AppraisalDoc } from './placement.ts'
import {
  biasType, complementarity, distribution, distributionFindings, gpsToGrade, haloEffect, justificationQuality, quartileEmployees,
  radar, radarCandidates, raterBias, toggleRadarSelection, DISTRIBUTION_BANDS, UNKNOWN_EMPLOYEE, UNKNOWN_MANAGER,
  type DistributionFinding, type DistributionType, type QualityIssue,
} from './analytics.ts'

const src = readFileSync(fileURLToPath(new URL('../../../index.html', import.meta.url)), 'utf8')
const at = (marker: string, from = 0) => { const i = src.indexOf(marker, from); if (i < 0) throw new Error('nicht gefunden: ' + marker); return i }
/** Originaltext ab der ersten Fundstelle von start (nach from) bis vor end. */
const between = (start: string, end: string, from: number) => { const s = at(start, from); return src.slice(s, at(end, s)) }
/** Eine einzelne „const name = …;“-Anweisung nach from (Muster wie in gps.test.ts). */
function cut(name: string, from: number): string {
  const re = new RegExp('\\n[ \\t]*const ' + name + ' = ', 'g')
  re.lastIndex = from
  const m = re.exec(src)
  if (!m) throw new Error('nicht gefunden: ' + name)
  let i = m.index + 1, depth = 0
  const start = i
  while (i < src.length) {
    const c = src[i]
    if (c === '"' || c === "'" || c === '`') { i++; while (i < src.length && src[i] !== c) { if (src[i] === '\\') i++; i++ } i++; continue }
    if (c === '(' || c === '{' || c === '[') depth++
    else if (c === ')' || c === '}' || c === ']') depth--
    else if (c === ';' && depth === 0) return src.slice(start, i + 1)
    i++
  }
  throw new Error('kein Ende: ' + name)
}

// Umgebung der Originalstellen: Texte auf Deutsch, Symbole und React ohne Funktion
const env = `const lang = 'de'; const getText = (l, de) => de; const React = { createElement: () => null };
const Info = 0, AlertTriangle = 0, Scale = 0, CheckCircle2 = 0;`
const run = <T>(code: string): T => vm.runInNewContext(code) as T
/** Ergebnis aus der anderen Laufzeit als schlichte Daten. */
const plain = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T

const CAL = at("hrSubTab === 'calibration' && React.createElement")
const RATER = at("hrSubTab === 'rater-bias' && React.createElement")
const RADAR = at("hrSubTab === 'radar' && React.createElement")

// ── Testdaten: fester Zufall, damit jeder Lauf dieselben Fälle prüft ──
function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const TYPES = ['review', 'review', 'review', undefined, '', 'self', 'self_assessment', 'self-reflection', 'self_assessment_standalone', 'self_pdf', 'goals', 'review_pdf']
const EDGES = [1, 1.5, 1.505, 1.51, 2.5, 2.505, 2.51, 3.5, 3.51, 4, 4.5, 4.505, 4.51, 5]
const MANAGERS = ['Rossi Maria', 'Bauer Franz', 'Ärmel Öko', 'zoe klein', 'Huber Eva', 'Pichler Tom', 'Unbekannt']
const NAMES = ['Anna', 'Bernd', 'Clara', 'Dora', 'Emil', 'Fritz', 'Gina', 'Hugo', 'Ida', 'Jan', 'Österle', 'anton']
const WORDS = ['', '', 'ok', 'Hervorragend gearbeitet', 'schwach im Abschluss', 'sehr gut und zuverlässig, liefert pünktlich', 'Mangelhaft dokumentiert, aber excellent im Team', 'x'.repeat(30), 'y'.repeat(90), 'Solide Leistung über das ganze Jahr mit klaren Ergebnissen in allen Projekten.']

function makeDocs(seed: number, n: number): AppraisalDoc[] {
  const r = rng(seed), pick = <T>(l: T[]): T => l[Math.floor(r() * l.length)]
  const center = 1 + r() * 4, spread = r() * 1.6
  const stage = () => (r() < 0.12 ? 0 : r() < 0.1 ? Math.round((1 + r() * 4) * 10) / 10 : 1 + Math.floor(r() * 5))
  const scores = (ids: string[]) => { const o: Record<string, number> = {}; const same = r() < 0.35 ? stage() : -1; for (const id of ids) if (r() < 0.9) o[id] = same >= 0 && r() < 0.85 ? same : stage(); return o }
  const texts = (ids: string[]) => { const o: Record<string, string> = {}; for (const id of ids) if (r() < 0.5) o[id] = pick(WORDS); return o }
  const core = ['fach', 'komm', 'prob', 'adapt', 'orga'], lead = ['lead', 'strat', 'decide', 'exec', 'stake']
  return Array.from({ length: n }, (_, i) => {
    const d: AppraisalDoc = { id: 'd' + seed + '_' + i, type: pick(TYPES), status: pick(['completed', 'completed', 'draft', undefined]) }
    const g = r()
    if (g < 0.08) d.gpsScore = 0
    else if (g < 0.12) d.gpsScore = null
    else if (g < 0.3) d.gpsScore = pick(EDGES)
    else if (g < 0.95) d.gpsScore = Math.min(5, Math.max(1, Math.round((center + (r() - 0.5) * 2 * spread) * 100) / 100))
    const form: Record<string, unknown> = {}
    if (r() < 0.7) form.manager = pick(MANAGERS)
    if (r() < 0.3) d.managerId = 'uid' + Math.floor(r() * 3)
    if (r() < 0.75) d.employeeName = pick(NAMES)
    if (r() < 0.4) form.employee = pick(NAMES)
    for (const k of ['goalComment', 'coreComment', 'leaderComment', 'overallComment', 'careerComment', 'strengths1', 'strengths2']) {
      if (r() < 0.2) form[k] = pick(WORDS)
      if (r() < 0.1) d[k] = pick(WORDS)
    }
    if (r() < 0.3) form.competencies = { core: core.map((id) => ({ [r() < 0.5 ? 'id' : 'key']: id, comment: pick(WORDS) })), lead: r() < 0.5 ? lead.map((id) => ({ id, comment: pick(WORDS) })) : undefined }
    if (r() < 0.15) d.competencies = { core: core.slice(0, 3).map((id) => ({ id, comment: pick(WORDS) })) }
    if (r() < 0.4) d.coreComments = texts(core)
    if (r() < 0.2) form.coreComments = texts(core)
    if (r() < 0.3) d.leaderComments = texts(lead)
    if (r() < 0.75) d.coreScores = r() < 0.06 ? {} : scores(core)
    if (r() < 0.3) d.selfCoreScores = scores(core)
    if (r() < 0.4) d.leaderScores = scores(lead)
    if (r() < 0.15) d.selfLeaderScores = scores(lead)
    if (r() < 0.85) d.formData = form
    return d
  })
}
const SETS: AppraisalDoc[][] = []
for (let s = 1; s <= 400; s++) SETS.push(makeDocs(s, s % 9 === 0 ? s % 4 : 3 + (s % 28)))

// ───────────────────────────── Normalverteilung ─────────────────────────────

interface OldFinding { type: string; title: string; color: string; severity: number; metric?: string; metricLabel?: string; message: string }
interface OldCalibration {
  candidates: string[]; selected: string[]
  buckets: { shortLabel: string; gpsMin: number; gpsMax: number; count: number; percent: number; idealPercent: number }[]
  analysis: OldFinding[]; avg: string; maxPercent: number
}
const oldCalibration = run<(docs: AppraisalDoc[], type: string, all: boolean, ids: string[]) => OldCalibration>(`(function (allCompanyAppraisals, hrCalibrationTypeFilter, hrCalibrationSelectAll, ids) {
  ${env} const hrCalibrationSelectedIds = new Set(ids);
  const setHrCalibrationSelectedIds = () => {}, setHrCalibrationSelectAll = () => {};
  ${between('const getDistributionAnalysis = ', '// ========== RENDER ==========', CAL)}
  return { candidates: typeFilteredAppraisals.map(a => a.id), selected: selectedAppraisals.map(a => a.id),
    buckets: buckets.map(b => ({ shortLabel: b.shortLabel, gpsMin: b.gpsMin, gpsMax: b.gpsMax, count: b.count, percent: b.percent, idealPercent: b.idealPercent })),
    analysis: analysisResults.map(({ icon, ...rest }) => rest), avg: avgGPSSelected, maxPercent };
})`)
const oldGpsToNote = run<(gps: number) => number>(`(function () { ${cut('gpsToNote', CAL)}\nreturn gpsToNote; })()`)

const TITLE_KEY: Record<string, DistributionFinding['key']> = {
  'Zu wenige Datenpunkte': 'insufficient_data', 'Milde-Tendenz erkannt (Leniency Bias)': 'leniency', 'Strenge-Tendenz erkannt (Severity Bias)': 'strictness',
  'Tendenz zur Mitte erkannt (Central Tendency)': 'central', 'Polarisierung erkannt (Bimodale Verteilung)': 'polarization', 'Ausgewogene Verteilung': 'balanced',
}
/** Kennzahl der Karte, wie die bisherige App sie aus der Abweichung bildet. */
const metricOf = (f: DistributionFinding) => (f.diff === undefined ? undefined : (f.key === 'polarization' ? '-' : '+') + f.diff.toFixed(0) + '%')
/** Die Zahlen im Text der bisherigen App: „{actual}% statt (erwarteter) {expected}%“. */
const numbersOf = (f: DistributionFinding) => (f.actual === undefined || f.expected === undefined ? null : [f.actual.toFixed(0), f.expected.toFixed(0)])

test('Normalverteilung: identisch mit der bisherigen App (Auswahl, Bänder, Befunde, Kennzahlen) für 400 Datensätze × Typ × Auswahl', () => {
  const seen = new Set<string>()
  SETS.forEach((docs, n) => {
    for (const type of ['review', 'self', 'all'] as DistributionType[]) {
      const some = docs.filter((_, i) => (i + n) % 3 !== 0).map((d) => d.id)
      for (const ids of [null, some, [] as string[]]) {
        const old = plain(oldCalibration(docs, type, ids === null, ids || []))
        const neu = distribution(docs, { type, selectedIds: ids })
        const where = `Datensatz ${n}, Typ ${type}, Auswahl ${ids === null ? 'alle' : ids.length}`
        assert.deepEqual(neu.candidates.map((a) => a.id), old.candidates, where)
        assert.deepEqual(neu.selected.map((a) => a.id), old.selected, where)
        assert.deepEqual(neu.buckets.map((b) => ({ shortLabel: String(b.grade), gpsMin: b.gpsMin, gpsMax: b.gpsMax, count: b.count, percent: b.percent, idealPercent: b.expectedPercent })), old.buckets, where)
        assert.deepEqual(neu.findings.map((f) => [f.key, f.kind, f.severity, metricOf(f)]), old.analysis.map((f) => [TITLE_KEY[f.title], f.type, f.severity, f.metric]), where)
        neu.findings.forEach((f, i) => {
          const nums = numbersOf(f)
          if (nums) assert.match(old.analysis[i].message, new RegExp(`${nums[0]}% statt (erwarteter )?${nums[1]}%`), where)
          seen.add(f.key + f.severity)
        })
        assert.equal(neu.avgGps === null ? '-' : neu.avgGps.toFixed(2), old.avg, where)
        assert.equal(neu.maxPercent, old.maxPercent, where)
        assert.equal(neu.summary.topPercent, old.buckets[0].percent + old.buckets[1].percent, where)
        assert.equal(neu.summary.middlePercent, old.buckets[2].percent, where)
        assert.equal(neu.summary.bottomPercent, old.buckets[3].percent + old.buckets[4].percent, where)
      }
    }
  })
  // die erzeugten Daten müssen jeden Befund und jede Stufe des Handlungsbedarfs wirklich auslösen
  for (const k of ['insufficient_data0', 'leniency2', 'leniency3', 'strictness2', 'strictness3', 'central1', 'central2', 'balanced0']) assert.ok(seen.has(k), 'nicht ausgelöst: ' + k)
})

test('Normalverteilung: Befunde identisch mit der bisherigen App für alle Verteilungen von 0 bis 12 Bewertungen', () => {
  const oldAnalysis = run<(buckets: unknown[], total: number) => OldFinding[]>(`(function (buckets, totalCount) { ${env}\n${cut('getDistributionAnalysis', CAL)}\nreturn getDistributionAnalysis(buckets, totalCount).map(({ icon, ...rest }) => rest); })`)
  const seen = new Set<string>()
  for (let total = 0; total <= 12; total++) {
    for (let c5 = 0; c5 <= total; c5++) for (let c4 = 0; c4 + c5 <= total; c4++) for (let c3 = 0; c3 + c4 + c5 <= total; c3++) for (let c2 = 0; c2 + c3 + c4 + c5 <= total; c2++) {
      const counts = [c5, c4, c3, c2, total - c5 - c4 - c3 - c2]
      const buckets = DISTRIBUTION_BANDS.map((b, i) => ({ gpsMin: b.gpsMin, gpsMax: b.gpsMax, percent: (counts[i] / (total || 1)) * 100, expectedPercent: b.expectedPercent, idealPercent: b.expectedPercent }))
      const neu = distributionFindings(buckets, total), old = plain(oldAnalysis(buckets, total))
      assert.deepEqual(neu.map((f) => [f.key, f.kind, f.severity, metricOf(f)]), old.map((f) => [TITLE_KEY[f.title], f.type, f.severity, f.metric]), counts.join('/'))
      for (const f of neu) seen.add(f.key)
    }
  }
  assert.deepEqual([...seen].sort(), ['balanced', 'central', 'insufficient_data', 'leniency', 'polarization', 'strictness'])
})

test('GPS → Note: identisch mit der bisherigen App von 0 bis 5,5 in Tausendstelschritten', () => {
  for (let i = 0; i <= 5500; i++) assert.equal(gpsToGrade(i / 1000), oldGpsToNote(i / 1000), `bei ${i / 1000}`)
})

const rev = (id: string, gps: unknown, extra: Record<string, unknown> = {}): AppraisalDoc => ({ id, type: 'review', status: 'completed', gpsScore: gps, ...extra })

test('Normalverteilung: Beispiele von Hand', () => {
  // leer: keine Auswahl, Anteile 0, einziger Befund „zu wenige Datenpunkte“
  const empty = distribution([])
  assert.deepEqual(empty.buckets.map((b) => [b.grade, b.count, b.percent, b.expectedPercent, b.deviation]), [[5, 0, 0, 5, -5], [4, 0, 0, 20, -20], [3, 0, 0, 50, -50], [2, 0, 0, 20, -20], [1, 0, 0, 5, -5]])
  assert.deepEqual(empty.findings, [{ key: 'insufficient_data', kind: 'info', severity: 0 }])
  assert.equal(empty.avgGps, null)
  assert.equal(empty.maxPercent, 50)

  // Vorgabe: nur Beurteilungen (auch ohne Typ und auch Entwürfe), ohne GPS zählt nichts
  const docs = [
    rev('a', 4.6), rev('b', 4.51), rev('c', 4.5, { status: 'draft' }), rev('d', 3.2, { type: undefined }),
    rev('e', 0), rev('f', undefined), rev('g', null),
    rev('s1', 2.0, { type: 'self' }), rev('s2', 1.2, { type: 'self-reflection' }), rev('s3', 3, { type: 'self_pdf' }), rev('z', 3, { type: 'goals' }),
  ]
  const d = distribution(docs)
  assert.deepEqual(d.selected.map((a) => a.id), ['a', 'b', 'c', 'd'])
  assert.deepEqual(d.buckets.map((b) => b.count), [2, 1, 1, 0, 0])
  assert.deepEqual(d.buckets.map((b) => b.percent), [50, 25, 25, 0, 0])
  // oben = nur Note 5: 50 % gegen 5 % → +45 Punkte → Milde, Handlungsbedarf hoch
  assert.deepEqual(d.findings, [{ key: 'leniency', kind: 'warning', severity: 3, actual: 50, expected: 5, diff: 45 }])
  assert.equal(d.avgGps, (4.6 + 4.51 + 4.5 + 3.2) / 4)
  assert.deepEqual(d.summary, { topPercent: 75, middlePercent: 25, bottomPercent: 0 })

  // Selbstreflexionen: self_pdf gehört nicht dazu; unter drei Bewertungen keine Beurteilung der Verteilung
  const self = distribution(docs, { type: 'self' })
  assert.deepEqual(self.selected.map((a) => a.id), ['s1', 's2'])
  assert.deepEqual(self.findings.map((f) => f.key), ['insufficient_data'])
  // „Alle“: jede Art mit GPS
  assert.deepEqual(distribution(docs, { type: 'all' }).selected.map((a) => a.id), ['a', 'b', 'c', 'd', 's1', 's2', 's3', 'z'])
  // Einzelauswahl; eine leere Auswahl bezieht nichts ein
  assert.deepEqual(distribution(docs, { selectedIds: ['d', 'a', 's1'] }).selected.map((a) => a.id), ['a', 'd'])
  assert.equal(distribution(docs, { selectedIds: [] }).selected.length, 0)
})

test('Normalverteilung: Schwellen der Befunde', () => {
  const many = (gps: number, n: number, p: string) => Array.from({ length: n }, (_, i) => rev(p + i, gps))
  const keys = (docs: AppraisalDoc[]) => distribution(docs).findings.map((f) => f.key + ':' + f.severity)
  // 20 Bewertungen: 4× Note 5 = 20 % → genau +15 Punkte reicht nicht (es muss über 15 sein); 5× = 25 % → +20 → mittel; 7× = 35 % → +30 → hoch
  assert.deepEqual(keys([...many(4.8, 4, 'a'), ...many(3.8, 4, 'b'), ...many(3, 10, 'c'), ...many(2, 2, 'd')]), ['balanced:0'])
  assert.deepEqual(keys([...many(4.8, 5, 'a'), ...many(3.8, 3, 'b'), ...many(3, 10, 'c'), ...many(2, 2, 'd')]), ['leniency:2'])
  assert.deepEqual(keys([...many(4.8, 7, 'a'), ...many(3.8, 1, 'b'), ...many(3, 10, 'c'), ...many(2, 2, 'd')]), ['leniency:3'])
  // viele Note 4 (GPS 4,0 bis 4,5) lösen KEINE Milde aus: „oben“ ist nur Note 5
  assert.deepEqual(keys([...many(4.4, 9, 'a'), ...many(3, 10, 'c'), ...many(2, 1, 'd')]), ['balanced:0'])
  // unten = Noten 1 und 2 (SOLL 25 %): 8/20 = 40 % → genau +15 nicht; 9/20 = 45 % → mittel; 11/20 = 55 % → hoch
  assert.deepEqual(keys([...many(2, 8, 'a'), ...many(3, 10, 'c'), ...many(4, 2, 'd')]), ['balanced:0'])
  assert.deepEqual(keys([...many(2, 5, 'a'), ...many(1.2, 4, 'b'), ...many(3, 10, 'c'), ...many(4, 1, 'd')]), ['strictness:2'])
  assert.deepEqual(keys([...many(2, 11, 'a'), ...many(3, 9, 'c')]), ['strictness:3'])
  // Mitte (SOLL 50 %): 14/20 = 70 % → genau +20 nicht; 15/20 → gering; 17/20 = 85 % → +35 → mittel
  assert.deepEqual(keys([...many(3, 14, 'a'), ...many(4, 3, 'b'), ...many(2, 3, 'c')]), ['balanced:0'])
  assert.deepEqual(keys([...many(3, 15, 'a'), ...many(4, 3, 'b'), ...many(2, 2, 'c')]), ['central:1'])
  assert.deepEqual(keys([...many(3, 17, 'a'), ...many(4, 2, 'b'), ...many(2, 1, 'c')]), ['central:2'])
  // Polarisierung: oben und unten je über SOLL + 10, Mitte mehr als 15 unter SOLL; Reihenfolge nach Handlungsbedarf
  const polar = distribution([...many(4.8, 6, 'a'), ...many(3, 6, 'b'), ...many(2, 8, 'c')])
  assert.deepEqual(polar.findings.map((f) => [f.key, f.severity, f.actual, f.expected, f.diff]), [['leniency', 2, 30, 5, 25], ['polarization', 2, 30, 50, 20]])
  // Lücke der Bänder: 1,505 zählt in keinem Band, aber in Anzahl und Durchschnitt
  const gap = distribution([rev('a', 1.505), rev('b', 1.5), rev('c', 1.51)])
  assert.deepEqual(gap.buckets.map((b) => b.count), [0, 0, 0, 1, 1])
  assert.equal(gap.selected.length, 3)
})

test('Normalverteilung: Jahr schränkt mit docCycle ein, „all“ ist der bisherige Stand', () => {
  const docs = [rev('a', 3, { createdAt: '2026-11-10T09:00:00.000Z' }), rev('b', 4, { createdAt: '2026-03-10T09:00:00.000Z' }), rev('c', 2, { createdAt: '2025-09-01T09:00:00.000Z' })]
  assert.deepEqual(distribution(docs, { year: 'all' }).selected.map((a) => a.id), ['a', 'b', 'c'])
  assert.deepEqual(distribution(docs, { year: '2026' }).selected.map((a) => a.id), ['a'])
  assert.deepEqual(distribution(docs, { year: '2025' }).selected.map((a) => a.id), ['b', 'c'])
  assert.deepEqual(raterBias(docs, { year: '2025' }).reviews.map((a) => a.id), ['b', 'c'])
  assert.deepEqual(radarCandidates(docs.map((d) => ({ ...d, coreScores: { fach: 3 } })), '2026').map((c) => c.id), ['a'])
})

// ───────────────────────────── Rater-Bias-Index ─────────────────────────────

interface OldManagerStat { manager: string; ids: string[]; count: number; avgGPS: number; stdDev: number; biasIndex: number; biasType: string; biasLabel: string; lacksDifferentiation: boolean }
interface OldRater { reviews: string[]; managers: string[]; employees: string[]; selected: string[]; companyAvg: number; selectionAvg: number; companyStdDev: number; stats: OldManagerStat[] }
const oldRater = run<(docs: AppraisalDoc[], manager: string, all: boolean, names: string[]) => OldRater>(`(function (allCompanyAppraisals, hrManagerFilter, hrRaterBiasSelectAllEmployees, names) {
  ${env} const hrRaterBiasSelectedEmployees = new Set(names);
  ${between('const allReviewsWithGPS = ', '// Toggle Mitarbeiter-Auswahl', RATER)}
  return { reviews: allReviewsWithGPS.map(a => a.id), managers: uniqueManagers, employees: uniqueEmployees, selected: selectedAppraisals.map(a => a.id),
    companyAvg: companyAvgGPS, selectionAvg: selectionAvgGPS, companyStdDev,
    stats: managerStats.map(({ appraisals, biasColor, ...rest }) => ({ ...rest, ids: appraisals.map(a => a.id) })) };
})`)
const BIAS_LABEL: Record<string, string> = { leniency: 'Milde-Tendenz', slight_leniency: 'Leicht mild', neutral: 'Neutral', slight_strictness: 'Leicht streng', strictness: 'Strenge-Tendenz' }

test('Rater-Bias: identisch mit der bisherigen App (Gruppen, Durchschnitte, Index, Einordnung) für 400 Datensätze × Filter', () => {
  const seen = new Set<string>()
  SETS.forEach((docs, n) => {
    const base = raterBias(docs)
    const names = base.employees.filter((_, i) => (i + n) % 2 === 0)
    const filters: [string, string[] | null][] = [['all', null], ['all', names], ['all', []], [base.managers[n % (base.managers.length || 1)] || 'all', null], [base.managers[0] || 'all', names], ['Niemand', null]]
    for (const [manager, employees] of filters) {
      const old = plain(oldRater(docs, manager, employees === null, employees || []))
      const neu = raterBias(docs, { manager, employees })
      const where = `Datensatz ${n}, Führungskraft ${manager}, Mitarbeiter ${employees === null ? 'alle' : employees.length}`
      assert.deepEqual(neu.reviews.map((a) => a.id), old.reviews, where)
      assert.deepEqual(neu.managers, old.managers, where)
      assert.deepEqual(neu.employees, old.employees, where)
      assert.deepEqual(neu.selected.map((a) => a.id), old.selected, where)
      assert.equal(neu.companyAvg, old.companyAvg, where)
      assert.equal(neu.selectionAvg, old.selectionAvg, where)
      assert.equal(neu.companyStdDev, old.companyStdDev, where)
      assert.deepEqual(neu.managerStats.map((m) => ({ manager: m.manager, count: m.count, avgGPS: m.avgGps, stdDev: m.stdDev, biasIndex: m.biasIndex, biasType: m.biasType, biasLabel: BIAS_LABEL[m.biasType], lacksDifferentiation: m.lacksDifferentiation, ids: m.appraisals.map((a) => a.id) })), old.stats, where)
      for (const m of neu.managerStats) { seen.add(m.biasType); if (m.lacksDifferentiation) seen.add('flat') }
      assert.equal(neu.summary.lenient + neu.summary.neutral + neu.summary.strict, old.stats.length, where)
    }
  })
  for (const k of ['leniency', 'slight_leniency', 'neutral', 'slight_strictness', 'strictness', 'flat']) assert.ok(seen.has(k), 'nicht ausgelöst: ' + k)
})

test('Rater-Bias: Schnellauswahl Top/Bottom 25 % identisch mit der bisherigen App', () => {
  const quick = (marker: string, result: string) => run<(docs: AppraisalDoc[]) => string[]>(`(function (allCompanyAppraisals) { ${env}
    ${cut('allReviewsWithGPS', RATER)}\n${cut('uniqueEmployees', RATER)}
    ${cut('sorted', at(marker, RATER))}\n${cut(result, at(marker, RATER))}\nreturn ${result}; })`)
  const oldTop = quick('// Top 25% auswählen', 'top25'), oldBottom = quick('// Bottom 25% auswählen', 'bottom25')
  SETS.forEach((docs, n) => {
    assert.deepEqual(quartileEmployees(docs, 'top'), plain(oldTop(docs)), 'Top, Datensatz ' + n)
    assert.deepEqual(quartileEmployees(docs, 'bottom'), plain(oldBottom(docs)), 'Bottom, Datensatz ' + n)
  })
})

const mrev = (id: string, manager: string | undefined, employee: string | undefined, gps: unknown, extra: Record<string, unknown> = {}): AppraisalDoc =>
  ({ id, type: 'review', status: 'completed', gpsScore: gps, employeeName: employee, formData: manager ? { manager } : {}, ...extra })

test('Rater-Bias: Beispiele von Hand', () => {
  // leer
  const empty = raterBias([])
  assert.deepEqual([empty.reviews.length, empty.companyAvg, empty.companyStdDev, empty.selectionAvg, empty.managerStats.length], [0, 0, 0, 0, 0])
  assert.deepEqual(empty.summary, { lenient: 0, neutral: 0, strict: 0 })

  const docs = [
    mrev('a1', 'Alt', 'Anna', 4.5), mrev('a2', 'Alt', 'Bernd', 4.5), mrev('a3', 'Alt', 'Clara', 4.5, { status: 'draft' }),
    mrev('b1', 'Berg', 'Dora', 2), mrev('b2', 'Berg', 'Emil', 3, { type: undefined }),
    mrev('c1', undefined, 'Fritz', 3.5, { managerId: 'uid7' }), mrev('c2', undefined, undefined, 3),
    // zählt alles nicht: ohne GPS, Selbstreflexion, Zielvereinbarung, PDF
    mrev('x1', 'Alt', 'Gina', 0), mrev('x2', 'Alt', 'Hugo', undefined), mrev('x3', 'Alt', 'Ida', 5, { type: 'self' }), mrev('x4', 'Alt', 'Jan', 5, { type: 'goals' }), mrev('x5', 'Alt', 'Kai', 5, { type: 'review_pdf' }),
  ]
  const r = raterBias(docs)
  assert.deepEqual(r.reviews.map((a) => a.id), ['a1', 'a2', 'a3', 'b1', 'b2', 'c1', 'c2'])
  // Gruppenschlüssel: Name aus dem Bogen, sonst managerId, sonst „Unbekannt“
  assert.deepEqual(r.managers, ['Alt', 'Berg', UNKNOWN_MANAGER, 'uid7'])
  assert.deepEqual(r.employees, ['Anna', 'Bernd', 'Clara', 'Dora', 'Emil', 'Fritz', UNKNOWN_EMPLOYEE])
  const avg = 25 / 7
  assert.equal(r.companyAvg, avg)
  assert.equal(r.companyStdDev, Math.sqrt((3 * (4.5 - avg) ** 2 + (2 - avg) ** 2 + (3 - avg) ** 2 + (3.5 - avg) ** 2 + (3 - avg) ** 2) / 7))
  assert.equal(r.selectionDelta, 0)
  // größter Index zuerst; Alt: drei gleiche Werte → Streuung 0 → kaum Unterschiede
  assert.deepEqual(r.managerStats.map((m) => [m.manager, m.count, m.avgGps, m.stdDev, m.biasType, m.lacksDifferentiation]), [
    ['Alt', 3, 4.5, 0, 'leniency', true],
    ['uid7', 1, 3.5, 0, 'neutral', false],
    [UNKNOWN_MANAGER, 1, 3, 0, 'strictness', false],
    ['Berg', 2, 2.5, 0.5, 'strictness', false],
  ])
  assert.equal(r.managerStats[0].biasIndex, 4.5 - avg)
  assert.deepEqual(r.summary, { lenient: 1, neutral: 1, strict: 2 })
  assert.deepEqual(r.employeeOptions[0], { name: 'Anna', avgGps: 4.5, manager: 'Alt', count: 1 })
  assert.deepEqual(r.employeeOptions[5], { name: 'Fritz', avgGps: 3.5, manager: null, count: 1 })
  assert.deepEqual(r.details.map((d) => d.tendency), ['high', 'high', 'high', 'low', 'low', 'avg', 'low'])

  // Filter: der Benchmark bleibt der aller Beurteilungen
  const berg = raterBias(docs, { manager: 'Berg' })
  assert.deepEqual(berg.selected.map((a) => a.id), ['b1', 'b2'])
  assert.equal(berg.companyAvg, avg)
  assert.equal(berg.selectionDelta, 2.5 - avg)
  const two = raterBias(docs, { employees: ['Anna', 'Dora'] })
  assert.deepEqual(two.managerStats.map((m) => [m.manager, m.count, m.biasType]), [['Alt', 1, 'leniency'], ['Berg', 1, 'strictness']])
  // leere Mitarbeiter-Auswahl filtert nicht (wie bisher); Filter ohne Treffer → nichts
  assert.equal(raterBias(docs, { employees: [] }).selected.length, 7)
  assert.equal(raterBias(docs, { manager: 'Berg', employees: ['Anna'] }).selected.length, 0)
})

test('Rater-Bias: eine einzige Führungskraft, wenige Bewertungen, Grenzen der Einordnung', () => {
  // eine Führungskraft: ihr Durchschnitt IST der Benchmark → Index 0, neutral
  const one = raterBias([mrev('a', 'Alt', 'Anna', 4.9), mrev('b', 'Alt', 'Bernd', 4.7)])
  assert.deepEqual(one.managerStats.map((m) => [m.manager, m.biasIndex, m.biasType, m.lacksDifferentiation]), [['Alt', 0, 'neutral', false]])
  // eine einzige Bewertung wird eingeordnet (keine Mindestzahl); „kaum Unterschiede“ erst ab drei
  const few = raterBias([mrev('a', 'Alt', 'Anna', 5), mrev('b', 'Berg', 'Bernd', 3), mrev('c', 'Berg', 'Clara', 3)])
  assert.deepEqual(few.managerStats.map((m) => [m.manager, m.count, m.biasType, m.stdDev, m.lacksDifferentiation]), [['Alt', 1, 'leniency', 0, false], ['Berg', 2, 'strictness', 0, false]])
  // Streuung knapp unter und über 0,3 bei drei Bewertungen
  assert.equal(raterBias([mrev('a', 'Alt', 'A', 3), mrev('b', 'Alt', 'B', 3.3), mrev('c', 'Alt', 'C', 3.6)]).managerStats[0].lacksDifferentiation, true)
  assert.equal(raterBias([mrev('a', 'Alt', 'A', 3), mrev('b', 'Alt', 'B', 3.4), mrev('c', 'Alt', 'C', 3.8)]).managerStats[0].lacksDifferentiation, false)
  assert.deepEqual([0.5, 0.49, 0.25, 0.24, 0, -0.24, -0.25, -0.49, -0.5, 2, -2].map(biasType),
    ['leniency', 'slight_leniency', 'slight_leniency', 'neutral', 'neutral', 'neutral', 'slight_strictness', 'slight_strictness', 'strictness', 'leniency', 'strictness'])
})

// ───────────────────────────── Kompetenz-Radar ─────────────────────────────

interface OldQuality { status: string; issues: string[]; totalCommentLength: number; totalExtremes: number }
interface OldRadar {
  candidates: { id: string; avg: number }[]; axes: string[]; selected: string[]
  halo: (string | null)[]; complementarity: string | null
  quality: OldQuality[]; comments: Record<string, string>[]; summary: string[]; table: { values: number[]; avg: number; stdDev: number }[]
}
const QUALITY = at('QUALITÄTS-CHECK DER BEGRÜNDUNGEN', RADAR), TABLE = at('// === DETAIL-TABELLE ===', RADAR)
const oldRadar = run<(docs: AppraisalDoc[], ids: string[], lead: boolean) => OldRadar>(`(function (allCompanyAppraisals, hrRadarSelectedEmployees, hrRadarShowLeadership) {
  ${env}
  ${between('const reviewsWithCompetencies = ', '// Toggle Mitarbeiter-Auswahl (max 5)', RADAR)}
  ${between('const analyzeHaloEffect = ', 'return React.createElement', RADAR)}
  const ids = ['fach', 'komm', 'prob', 'adapt', 'orga', 'lead', 'strat', 'decide', 'exec', 'stake'];
  const comments = [];
  const quality = selectedEmployees.map((emp, idx) => {
    ${between('const name = emp.employeeName', 'const statusColors = ', QUALITY)}
    ${cut('getComment', QUALITY)}
    comments.push(Object.fromEntries(ids.map(k => [k, String(getComment(k))])));
    return quality;
  });
  ${cut('qualityStats', QUALITY)}
  const table = selectedEmployees.map((emp, idx) => {
    ${between('const scores = emp.coreScores', 'return React.createElement', TABLE)}
    return { values: activeCompetencies.map(c => allScores[c.key] || 0), avg, stdDev };
  });
  return {
    candidates: reviewsWithCompetencies.map(a => { ${cut('scores', at('// Mitarbeiter-Grid', RADAR))} ${cut('avgScore', at('// Mitarbeiter-Grid', RADAR))} return { id: a.id, avg: avgScore }; }),
    axes: activeCompetencies.map(c => c.key), selected: selectedEmployees.map(a => a.id),
    halo: selectedEmployees.map(e => { const h = analyzeHaloEffect(e); return h ? h.type : null; }),
    complementarity: (analyzeComplementarity() || { type: null }).type,
    quality, comments, summary: qualityStats, table,
  };
})`)

/** Text der bisherigen App zu einer Kennung (wie im Kopf von analytics.ts aufgeführt). */
function issueText(i: QualityIssue): string {
  switch (i.key) {
    case 'extremes_unjustified': return `${i.extremes} extreme Bewertung(en) (≠3), aber Begründung fehlt komplett!`
    case 'extremes_brief': return `${i.extremes} extreme Bewertung(en) (≠3), Begründung zu kurz (${i.length}/${i.minChars} Zeichen)`
    case 'extremes_justified': return `${i.extremes} extreme Bewertung(en) (≠3), ausreichend begründet`
    case 'top_performer_docs': return `Top-Performer (GPS ${i.gps.toFixed(2)}) - mehr Dokumentation für Beförderung empfohlen`
    case 'low_performer_docs': return `Low-Performer (GPS ${i.gps.toFixed(2)}) - ausführliche Dokumentation für PIP erforderlich!`
    case 'tone_negative_high': return 'Inkonsistenz: Hohe Bewertung, aber kritischer Textton'
    case 'tone_positive_low': return 'Inkonsistenz: Niedrige Bewertung, aber positiver Textton'
    case 'no_extremes': return 'Keine extremen Bewertungen'
  }
}

test('Kompetenz-Radar: identisch mit der bisherigen App (Auswahl, Achsen, Halo, Komplementarität, Qualitäts-Check, Tabelle) für 400 Datensätze', () => {
  const seen = new Set<string>()
  SETS.forEach((docs, n) => {
    const all = radarCandidates(docs).map((c) => c.id)
    for (const lead of [false, true]) for (const size of [0, 1, 2, 3, 5]) {
      const ids = all.filter((_, i) => (i * 7 + n + size) % 3 !== 1).slice(0, size).reverse()
      if (size === 3) ids.push('gibt-es-nicht')
      const old = plain(oldRadar(docs, ids, lead))
      const neu = radar(docs, ids, { showLeadership: lead })
      const where = `Datensatz ${n}, Führung ${lead}, Auswahl ${size}`
      assert.deepEqual(neu.candidates.map((c) => ({ id: c.id, avg: c.avgScore })), old.candidates, where)
      assert.deepEqual(neu.axes, old.axes, where)
      assert.deepEqual(neu.selected.map((p) => p.id), old.selected, where)
      assert.equal(neu.ready, old.selected.length >= 2, where)
      assert.deepEqual(neu.selected.map((p) => (p.halo === 'differentiated' ? null : p.halo)), old.halo, where)
      assert.equal(neu.complementarity, old.complementarity, where)
      assert.deepEqual(neu.selected.map((p) => ({ status: p.quality.status, issues: p.quality.issues.map(issueText), totalCommentLength: p.quality.commentLength, totalExtremes: p.quality.extremes })), old.quality, where)
      assert.deepEqual(neu.selected.map((p) => p.quality.summaryStatus), old.summary, where)
      assert.deepEqual(neu.qualitySummary, { green: old.summary.filter((s) => s === 'green').length, amber: old.summary.filter((s) => s === 'amber').length, red: old.summary.filter((s) => s === 'red').length }, where)
      assert.deepEqual(neu.selected.map((p) => ({ values: p.values, avg: p.axisAvg, stdDev: p.axisStdDev })), old.table, where)
      neu.selected.forEach((p, i) => {
        for (const row of p.quality.rows) assert.equal(row.comment, old.comments[i][row.id], where + ', Begründung ' + row.id)
        seen.add(p.halo); seen.add(p.quality.status); seen.add('summe-' + p.quality.summaryStatus)
        for (const issue of p.quality.issues) seen.add(issue.key)
        if (p.quality.status !== p.quality.summaryStatus) seen.add('ampel-weicht-ab')
      })
      if (neu.complementarity) seen.add(neu.complementarity)
    }
  })
  for (const k of ['halo_positive', 'halo_negative', 'uniform', 'differentiated', 'complementary', 'clone', 'mixed', 'green', 'amber', 'red', 'summe-green', 'summe-amber', 'summe-red',
    'extremes_unjustified', 'extremes_brief', 'extremes_justified', 'top_performer_docs', 'low_performer_docs', 'tone_negative_high', 'tone_positive_low', 'no_extremes', 'ampel-weicht-ab']) assert.ok(seen.has(k), 'nicht ausgelöst: ' + k)
})

const comp = (id: string, core: Record<string, number> | undefined, extra: Record<string, unknown> = {}): AppraisalDoc => ({ id, type: 'review', status: 'completed', employeeName: id.toUpperCase(), coreScores: core, ...extra })
const five = (a: number, b: number, c: number, d: number, e: number) => ({ fach: a, komm: b, prob: c, adapt: d, orga: e })

test('Kompetenz-Radar: wer auswählbar ist und woher die Stufen kommen', () => {
  assert.deepEqual(radar([], []).candidates, [])
  assert.equal(radar([], ['a']).ready, false)
  const docs = [
    comp('a', five(4, 3, 5, 3, 4), { gpsScore: 3.9, leaderScores: { lead: 4, strat: 2 }, formData: { manager: 'Alt' } }),
    comp('b', undefined, { type: 'self_assessment', employeeName: undefined, formData: { employee: 'Berta' }, selfCoreScores: five(3, 3, 0, 3, 3), selfLeaderScores: { lead: 5 } }),
    comp('c', five(2, 2, 2, 2, 2), { status: 'draft' }),
    comp('d', five(0, 0, 0, 0, 0)), comp('e', undefined), comp('f', {}, { selfCoreScores: { fach: 4, komm: 2 } }),
  ]
  // dabei: jede Art und jeder Status mit mindestens einer Stufe; nicht dabei: nur Nullen oder gar keine Stufen
  const c = radarCandidates(docs)
  assert.deepEqual(c.map((x) => [x.id, x.employee, x.manager, x.avgScore]), [['a', 'A', 'Alt', 3.8], ['b', 'Berta', null, 3], ['c', 'C', null, 2], ['f', 'F', null, 0]])

  const r = radar(docs, ['b', 'a', 'f', 'e'], { showLeadership: false })
  assert.deepEqual(r.axes, ['fach', 'komm', 'prob', 'adapt', 'orga'])
  assert.deepEqual(r.selected.map((p) => [p.id, p.gps, p.values]), [['b', 0, [3, 3, 0, 3, 3]], ['a', 3.9, [4, 3, 5, 3, 4]], ['f', 0, [0, 0, 0, 0, 0]]])
  // Ø und Streuung über die Achsen mit Stufe; f: das leere coreScores-Objekt verdeckt selfCoreScores
  assert.deepEqual(r.selected.map((p) => [p.axisAvg, p.axisStdDev]), [[3, 0], [3.8, Math.sqrt([4, 3, 5, 3, 4].reduce((s, v) => s + (v - 3.8) ** 2, 0) / 5)], [0, 0]])
  const lead = radar(docs, ['b', 'a'], { showLeadership: true })
  assert.deepEqual(lead.axes, ['fach', 'komm', 'prob', 'adapt', 'orga', 'lead', 'strat', 'decide', 'exec', 'stake'])
  assert.deepEqual(lead.selected.map((p) => p.values), [[3, 3, 0, 3, 3, 5, 0, 0, 0, 0], [4, 3, 5, 3, 4, 4, 2, 0, 0, 0]])
  assert.equal(lead.selected[1].axisAvg, 25 / 7)
})

test('Kompetenz-Radar: Auswahl höchstens fünf', () => {
  let ids: string[] = []
  for (const id of ['a', 'b', 'c', 'd', 'e', 'f']) ids = toggleRadarSelection(ids, id)
  assert.deepEqual(ids, ['a', 'b', 'c', 'd', 'e'])
  assert.deepEqual(toggleRadarSelection(ids, 'c'), ['a', 'b', 'd', 'e'])
})

test('Kompetenz-Radar: Halo-Prüfung und Komplementarität von Hand', () => {
  assert.equal(haloEffect(comp('a', five(4, 4, 4, 4, 4))), 'halo_positive')
  assert.equal(haloEffect(comp('a', five(2, 2, 2, 2, 2))), 'halo_negative')
  assert.equal(haloEffect(comp('a', five(3, 3, 3, 3, 3))), 'uniform')
  // 3,5 im Mittel ist noch kein positiver Halo (über 3,5 nötig), aber einheitlich
  assert.equal(haloEffect(comp('a', { fach: 3.5, komm: 3.5, prob: 3.5 })), 'uniform')
  // 4,4,4,4,3: Streuung 0,4 / Mittel 3,8 = 0,105 → einheitlich, kein Halo; 4,4,4,3,3: 0,136 → einheitlich; 5,4,4,3,3: 0,197 → differenziert
  assert.equal(haloEffect(comp('a', five(4, 4, 4, 4, 3))), 'uniform')
  assert.equal(haloEffect(comp('a', five(4, 4, 4, 3, 3))), 'uniform')
  assert.equal(haloEffect(comp('a', five(5, 4, 4, 3, 3))), 'differentiated')
  // unter drei Stufen keine Aussage; Selbstreflexion über selfCoreScores
  assert.equal(haloEffect(comp('a', { fach: 5, komm: 5 })), 'differentiated')
  assert.equal(haloEffect(comp('a', undefined, { selfCoreScores: five(5, 5, 5, 5, 5) })), 'halo_positive')

  const a = comp('a', five(5, 3, 3, 3, 3)), b = comp('b', five(3, 5, 3, 3, 3)), c = comp('c', five(5, 4, 3, 3, 3)), tie = comp('t', five(4, 4, 3, 3, 3))
  assert.equal(complementarity([a]), null)
  assert.equal(complementarity([a, b]), 'complementary')
  assert.equal(complementarity([a, c]), 'clone')
  assert.equal(complementarity([a, b, c]), 'mixed')
  // Gleichstand: die erste Kompetenz zählt als Stärke
  assert.equal(complementarity([a, tie]), 'clone')
  assert.equal(radar([a, b], ['a', 'b']).complementarity, 'complementary')
})

test('Kompetenz-Radar: Qualitäts-Check der Begründungen von Hand', () => {
  // nur Stufe 3, GPS 3 → nichts Extremes
  const calm = justificationQuality(comp('a', five(3, 3, 3, 3, 3), { gpsScore: 3 }))
  assert.deepEqual([calm.status, calm.issues, calm.extremes, calm.commentLength, calm.summaryStatus], ['green', [{ key: 'no_extremes' }], 0, 0, 'green'])

  // zwei extreme Stufen + extremer GPS = 3 → Mindestlänge 110; ohne Text rot, dazu der Hinweis für Top-Performer
  const base = { gpsScore: 4.2 }
  const none = justificationQuality(comp('a', five(5, 4, 3, 3, 3), base))
  assert.deepEqual([none.status, none.extremes, none.issues], ['red', 3, [{ key: 'extremes_unjustified', extremes: 3 }, { key: 'top_performer_docs', gps: 4.2 }]])
  const brief = justificationQuality(comp('a', five(5, 4, 3, 3, 3), { ...base, formData: { overallComment: 'a'.repeat(60) } }))
  assert.deepEqual([brief.status, brief.issues], ['amber', [{ key: 'extremes_brief', extremes: 3, length: 60, minChars: 110 }, { key: 'top_performer_docs', gps: 4.2 }]])
  const full = justificationQuality(comp('a', five(5, 4, 3, 3, 3), { ...base, overallComment: 'a'.repeat(110) }))
  assert.deepEqual([full.status, full.issues], ['green', [{ key: 'extremes_justified', extremes: 3 }]])

  // Low-Performer: unter 100 Zeichen rot, auch wenn die Mindestlänge (70) erreicht ist
  const low = justificationQuality(comp('a', five(3, 3, 3, 3, 3), { gpsScore: 2.2, formData: { goalComment: 'b'.repeat(80) } }))
  assert.deepEqual([low.status, low.issues, low.summaryStatus], ['red', [{ key: 'extremes_justified', extremes: 1 }, { key: 'low_performer_docs', gps: 2.2 }], 'green'])
  // Auffälligkeit der bisherigen Logik: der Textton setzt eine rote Ampel auf Gelb zurück
  const tone = justificationQuality(comp('a', five(3, 3, 3, 3, 3), { gpsScore: 2.2, formData: { goalComment: 'Hervorragend!' } }))
  assert.deepEqual([tone.status, tone.issues.map((i) => i.key), tone.summaryStatus], ['amber', ['extremes_unjustified', 'low_performer_docs', 'tone_positive_low'], 'red'])
  const sour = justificationQuality(comp('a', five(3, 3, 3, 3, 3), { gpsScore: 4.0, formData: { goalComment: 'c'.repeat(100) + ' leider schwach' } }))
  assert.deepEqual([sour.status, sour.issues.map((i) => i.key)], ['amber', ['extremes_justified', 'tone_negative_high']])

  // Länge: Felder werden mit Leerzeichen verbunden; zwischen erstem und letztem gefülltem Feld zählen sie mit
  const spaced = justificationQuality(comp('a', five(3, 3, 3, 3, 3), { formData: { goalComment: 'x' }, leaderComments: { lead: 'y' } }))
  assert.equal(spaced.commentLength, 12)

  // Tabelle: nur Kompetenzen mit Stufe, Kern vor Führung, Führung immer; Begründung aus Objekt oder Liste
  const table = justificationQuality(comp('a', { fach: 5, komm: 3, prob: 2.4, adapt: 0 }, {
    leaderScores: { lead: 4 }, coreComments: { fach: 'Liefert seit Jahren verlässlich ab.' },
    formData: { competencies: { core: [{ id: 'prob', comment: 'zu kurz' }], lead: [{ key: 'lead', comment: 'Führt das Team ruhig und klar.' }] } },
  }))
  assert.deepEqual(table.rows, [
    { id: 'fach', leadership: false, score: 5, comment: 'Liefert seit Jahren verlässlich ab.', extreme: true, needsJustification: false },
    { id: 'komm', leadership: false, score: 3, comment: '', extreme: false, needsJustification: false },
    { id: 'prob', leadership: false, score: 2.4, comment: 'zu kurz', extreme: true, needsJustification: true },
    { id: 'lead', leadership: true, score: 4, comment: 'Führt das Team ruhig und klar.', extreme: true, needsJustification: false },
  ])

  // Zusammenfassung zählt nur coreScores/leaderScores: bei einer Selbstreflexion ohne diese Felder bleibt sie grün
  const self = justificationQuality(comp('a', undefined, { type: 'self', selfCoreScores: five(5, 5, 5, 5, 5) }))
  assert.deepEqual([self.status, self.extremes, self.summaryStatus], ['red', 5, 'green'])
})
