// HR-Auswertungen: Normalverteilung, Rater-Bias-Index und Kompetenz-Radar. Reine Funktionen ohne Oberfläche.
// Dieselben Regeln und Zahlen wie in der bisherigen App (index.html: renderHRDashboard, Reiter „calibration“,
// „rater-bias“ und „radar“); das prüft analytics.test.ts mit den Originalstellen. Rechnet nichts um: GPS und
// Kompetenz-Stufen kommen so aus der Unterlage, wie sie gespeichert sind. Auffälligkeiten der bisherigen Logik
// sind bewusst mit übernommen und an der jeweiligen Stelle vermerkt.
//
// Jahr: Die drei Reiter der bisherigen App rechnen über ALLE Unterlagen (der Jahresfilter des HR-Dashboards wirkt
// dort nicht). year = 'all' (Vorgabe) liefert deshalb genau die bisherigen Zahlen; ein Jahr schränkt vorab mit
// docCycle ein, der Jahresfunktion des HR-Jahresfilters (nwDocCycle).
//
// Die Ergebnisse sind sprachneutral: Zahlen und feste Kennungen. Texte der bisherigen App je Kennung (wörtlich,
// Platzhalter in {…}; Prozentwerte dort mit toFixed(0), GPS mit toFixed(2)):
//
// Normalverteilung (DistributionFindingKey) – Titel / Text / Kennzahl
//   insufficient_data  „Zu wenige Datenpunkte“
//                      „Für eine aussagekräftige Verteilungsanalyse werden mindestens 3 Bewertungen benötigt.“
//   leniency           „Milde-Tendenz erkannt (Leniency Bias)“
//                      „Es befinden sich überdurchschnittlich viele Mitarbeiter im Top-Bereich (GPS ≥ 4.0): {actual}%
//                      statt erwarteter {expected}% (+{diff} Prozentpunkte). Prüfe: Wurden die Ziele wirklich
//                      ambitioniert genug gesetzt oder vermeidest du unbewusst kritisches Feedback? (Gefahr: "Grade
//                      Inflation")“ – Kennzahl „+{diff}% über SOLL“
//   strictness         „Strenge-Tendenz erkannt (Severity Bias)“
//                      „Der Anteil an niedrigen Bewertungen (GPS < 3.0) ist sehr hoch: {actual}% statt erwarteter
//                      {expected}% (+{diff} Prozentpunkte). Prüfe: Waren die Ziele realistisch erreichbar? Gab es
//                      externe Faktoren (Ressourcenmangel, Marktveränderungen)? (Gefahr: Demotivation)“
//                      – Kennzahl „+{diff}% über SOLL“
//   central            „Tendenz zur Mitte erkannt (Central Tendency)“
//                      „Die Bewertungen konzentrieren sich stark auf den Durchschnitt (Note 3): {actual}% statt
//                      erwarteter {expected}% (+{diff} Prozentpunkte). Trau dich, stärkere Differenzierungen
//                      vorzunehmen, um High-Performer klarer zu identifizieren und Entwicklungsbedarf sichtbar zu
//                      machen.“ – Kennzahl „+{diff}% über SOLL“
//   polarization       „Polarisierung erkannt (Bimodale Verteilung)“
//                      „Es gibt eine Spaltung in sehr gute und schwache Bewertungen, das Mittelfeld fehlt ({actual}%
//                      statt {expected}%). Prüfe auf "In-Group vs. Out-Group" Effekte: Werden manche Mitarbeiter
//                      systematisch bevorzugt (Halo-Effekt) und andere benachteiligt (Horn-Effekt)?“
//                      – Kennzahl „-{diff}% unter SOLL (Mitte)“
//   balanced           „Ausgewogene Verteilung“
//                      „Die Verteilung entspricht weitestgehend der statistischen Erwartung (Normalverteilung). Gute
//                      Differenzierung! Die Führungskräfte scheinen faire und kalibrierte Bewertungen vorzunehmen.“
//   Handlungsbedarf (severity): 1 „Gering“, 2 „Mittel“, 3 „Hoch“ (bei 0 keine Anzeige)
//   Noten (grade): 5 „Note 5 - Outstanding“, 4 „Note 4 - Exceeds Expectations“, 3 „Note 3 - Meets Expectations“,
//                  2 „Note 2 - Needs Improvement“, 1 „Note 1 - Does Not Meet“
//
// Rater-Bias (BiasType)
//   leniency „Milde-Tendenz“ · slight_leniency „Leicht mild“ · neutral „Neutral“ · slight_strictness „Leicht streng“
//   strictness „Strenge-Tendenz“ · lacksDifferentiation: nur ein Warnsymbol, kein Text
//   Zusammenfassung: „Milde-Tendenz“ (leniency + slight_leniency), „Neutral“, „Strenge-Tendenz“ (strictness +
//   slight_strictness) · Legende: „Milde: Δ ≥ +0.5“, „Neutral: Δ ±0.25“, „Streng: Δ ≤ -0.5“
//   Gruppen ohne Namen: UNKNOWN_MANAGER „Unbekannt“, UNKNOWN_EMPLOYEE „N/A“; fehlende Führungskraft in Listen „–“
//
// Kompetenz-Radar
//   HaloKey: halo_positive „Verdacht: Positiver Halo-Effekt“ · halo_negative „Verdacht: Negativer Halo-Effekt“
//            uniform „Sehr einheitliches Profil“ · differentiated „Differenziertes Profil“
//   ComplementarityKey: complementary „Komplementäre Profile: Jeder hat andere Stärken“ (+ „Gut für diverse Teams mit
//            verschiedenen Perspektiven.“) · clone „Ähnliche Profile: Alle haben dieselbe Stärke“ (+ „Überlege, ob
//            mehr Diversität im Team hilfreich wäre.“) · mixed „Gemischte Profile“
//   QualityStatus: green „OK“ (Zusammenfassung „Gut dokumentiert“) · amber „Prüfen“ („Zu prüfen“) · red „Aktion nötig“
//   QualityIssue:
//     extremes_unjustified „{extremes} extreme Bewertung(en) (≠3), aber Begründung fehlt komplett!“
//     extremes_brief       „{extremes} extreme Bewertung(en) (≠3), Begründung zu kurz ({length}/{minChars} Zeichen)“
//     extremes_justified   „{extremes} extreme Bewertung(en) (≠3), ausreichend begründet“
//     top_performer_docs   „Top-Performer (GPS {gps}) - mehr Dokumentation für Beförderung empfohlen“
//     low_performer_docs   „Low-Performer (GPS {gps}) - ausführliche Dokumentation für PIP erforderlich!“
//     tone_negative_high   „Inkonsistenz: Hohe Bewertung, aber kritischer Textton“
//     tone_positive_low    „Inkonsistenz: Niedrige Bewertung, aber positiver Textton“
//     no_extremes          „Keine extremen Bewertungen“
//   Tabelle je Kompetenz: needsJustification und kein Text „Begründung fehlt!“, sonst ohne Text „Keine Begründung“
//   Achsen (Kürzel, Name): fach F Fachkompetenz · komm K Kommunikation · prob P Problemlösung · adapt A Adaptivität
//     orga O Organisation · lead L Führung · strat S Strategie · decide E Entscheidung · exec X Execution
//     stake St Stakeholder
import { CORE_IDS, LEAD_IDS } from './gps.ts'
import { docCycle, type AppraisalDoc } from './placement.ts'

type Rec = Record<string, unknown>
const rec = (v: unknown): Rec => (v && typeof v === 'object' ? (v as Rec) : {})
/** Zahl über 0, sonst 0 (bisher: „v > 0“). */
const pos = (v: unknown): number => (typeof v === 'number' && v > 0 ? v : 0)
/** Zahl, sonst 0 (bisher: „v || 0“). */
const raw = (v: unknown): number => (typeof v === 'number' && !Number.isNaN(v) ? v : 0)
/** Erster gefüllte Wert, sonst '' (bisher: „a || b || ''“). */
const first = (...vals: unknown[]): unknown => vals.find(Boolean) ?? ''
/** Text, wie ihn Array.join einsetzt. */
const text = (v: unknown): string => (v === null || v === undefined ? '' : String(v))
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const sum = (values: number[]) => values.reduce((s, v) => s + v, 0)
const mean = (values: number[]) => (values.length ? sum(values) / values.length : 0)
/** Standardabweichung der Grundgesamtheit (geteilt durch n), wie überall in der bisherigen App. */
const deviation = (values: number[], around: number) => Math.sqrt(sum(values.map((v) => Math.pow(v - around, 2))) / values.length)
/** Reihenfolge wie Array.sort() ohne Vergleichsfunktion. */
const byCode = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

export type YearFilter = string | 'all'
const inYear = (docs: AppraisalDoc[], year: YearFilter) => (year === 'all' ? docs : docs.filter((a) => docCycle(a) === year))

const gpsOf = (a: AppraisalDoc) => pos(a.gpsScore)
const isReview = (a: AppraisalDoc) => a.type === 'review' || !a.type
const isSelfReflection = (a: AppraisalDoc) => a.type === 'self' || a.type === 'self_assessment' || a.type === 'self-reflection' || a.type === 'self_assessment_standalone'

/** Gruppenname, wenn in der Unterlage keine Führungskraft bzw. kein Mitarbeitername steht (wie bisher). */
export const UNKNOWN_MANAGER = 'Unbekannt'
export const UNKNOWN_EMPLOYEE = 'N/A'
const managerKey = (a: AppraisalDoc) => String(rec(a.formData).manager || a.managerId || UNKNOWN_MANAGER)
const employeeKey = (a: AppraisalDoc) => String(a.employeeName || rec(a.formData).employee || UNKNOWN_EMPLOYEE)
/** Führungskraft, wie Listen sie zeigen: nur der Name aus dem Bogen; fehlt er, zeigt die bisherige App „–“. */
const managerLabel = (a: AppraisalDoc): string | null => { const m = rec(a.formData).manager; return m ? String(m) : null }

// ───────────────────────────── Normalverteilung (Reiter „calibration“) ─────────────────────────────

export type DistributionType = 'review' | 'self' | 'all'
export type Grade = 1 | 2 | 3 | 4 | 5

/** Noten-Bänder und erwarteter Anteil (SOLL) in Prozent. */
export const DISTRIBUTION_BANDS = [
  { grade: 5, gpsMin: 4.51, gpsMax: 5.0, expectedPercent: 5 },
  { grade: 4, gpsMin: 3.51, gpsMax: 4.5, expectedPercent: 20 },
  { grade: 3, gpsMin: 2.51, gpsMax: 3.5, expectedPercent: 50 },
  { grade: 2, gpsMin: 1.51, gpsMax: 2.5, expectedPercent: 20 },
  { grade: 1, gpsMin: 1.0, gpsMax: 1.5, expectedPercent: 5 },
] as const

/** Ab so vielen Bewertungen wird die Verteilung beurteilt. */
export const DISTRIBUTION_MIN_COUNT = 3

/** GPS → Note in der Einzelauswahl-Liste (bisher: gpsToNote). Lückenlos, anders als die Zählung der Bänder. */
export function gpsToGrade(gps: number): Grade {
  if (gps >= 4.51) return 5
  if (gps >= 3.51) return 4
  if (gps >= 2.51) return 3
  if (gps >= 1.51) return 2
  return 1
}

/** Zählung je Band wie bisher. Ein GPS zwischen 1,50 und 1,51 (z. B. 1,505) fällt in kein Band. */
function inBand(grade: Grade, gps: number): boolean {
  if (grade === 5) return gps >= 4.51
  if (grade === 4) return gps >= 3.51 && gps < 4.51
  if (grade === 3) return gps >= 2.51 && gps < 3.51
  if (grade === 2) return gps >= 1.51 && gps < 2.51
  return gps <= 1.5
}

export interface DistributionBucket {
  grade: Grade; gpsMin: number; gpsMax: number
  count: number
  /** IST in Prozent der ausgewählten Bewertungen (ohne Auswahl 0). */
  percent: number
  /** SOLL in Prozent. */
  expectedPercent: number
  /** IST minus SOLL in Prozentpunkten. */
  deviation: number
}

export type DistributionFindingKey = 'insufficient_data' | 'leniency' | 'strictness' | 'central' | 'polarization' | 'balanced'
export interface DistributionFinding {
  key: DistributionFindingKey
  kind: 'info' | 'warning' | 'success'
  /** Handlungsbedarf 0–3. */
  severity: 0 | 1 | 2 | 3
  /** IST- und SOLL-Anteil des betroffenen Bereichs in Prozent; bei polarization der Bereich Mitte. */
  actual?: number
  expected?: number
  /** Abweichung in Prozentpunkten, immer positiv gemeint: bei polarization der Fehlbetrag der Mitte. */
  diff?: number
}

/**
 * Erkennung von Verzerrungen (bisher: getDistributionAnalysis). Bereiche wie bisher aus den Band-Grenzen:
 * „oben“ = Bänder mit gpsMin ≥ 4,0 (das ist nur Note 5, SOLL 5 %), „unten“ = Bänder mit gpsMax < 3,0 (Noten 1 und 2,
 * SOLL 25 %), „Mitte“ = Note 3 (SOLL 50 %). Stärkster Handlungsbedarf zuerst.
 */
export function distributionFindings(buckets: Pick<DistributionBucket, 'gpsMin' | 'gpsMax' | 'percent' | 'expectedPercent'>[], totalCount: number): DistributionFinding[] {
  const top = buckets.filter((b) => b.gpsMin >= 4.0)
  const bottom = buckets.filter((b) => b.gpsMax < 3.0)
  const middle = buckets.find((b) => b.gpsMin >= 2.5 && b.gpsMax <= 3.5)
  const topActual = sum(top.map((b) => b.percent)), topExpected = sum(top.map((b) => b.expectedPercent))
  const bottomActual = sum(bottom.map((b) => b.percent)), bottomExpected = sum(bottom.map((b) => b.expectedPercent))
  const middleActual = middle ? middle.percent : 0, middleExpected = middle ? middle.expectedPercent : 0

  if (totalCount < DISTRIBUTION_MIN_COUNT) return [{ key: 'insufficient_data', kind: 'info', severity: 0 }]

  const found: DistributionFinding[] = []
  const leniency = topActual - topExpected
  if (leniency > 15) found.push({ key: 'leniency', kind: 'warning', severity: leniency > 25 ? 3 : 2, actual: topActual, expected: topExpected, diff: leniency })
  const strictness = bottomActual - bottomExpected
  if (strictness > 15) found.push({ key: 'strictness', kind: 'warning', severity: strictness > 25 ? 3 : 2, actual: bottomActual, expected: bottomExpected, diff: strictness })
  const central = middleActual - middleExpected
  if (central > 20) found.push({ key: 'central', kind: 'info', severity: central > 30 ? 2 : 1, actual: middleActual, expected: middleExpected, diff: central })
  const middleDeficit = middleExpected - middleActual
  if (topActual > topExpected + 10 && bottomActual > bottomExpected + 10 && middleDeficit > 15) {
    found.push({ key: 'polarization', kind: 'warning', severity: 2, actual: middleActual, expected: middleExpected, diff: middleDeficit })
  }
  if (found.length === 0) found.push({ key: 'balanced', kind: 'success', severity: 0 })
  return found.sort((a, b) => b.severity - a.severity)
}

export interface DistributionOptions {
  /** Beurteilungstyp; Vorgabe 'review' wie in der bisherigen App. */
  type?: DistributionType
  year?: YearFilter
  /** Einzelauswahl (Kennungen der Unterlagen). Ohne Angabe oder null: „Alle einbeziehen“. */
  selectedIds?: Iterable<string> | null
}

export interface DistributionResult {
  /** Alle Unterlagen des Typs mit GPS: die Liste der Einzelauswahl. */
  candidates: AppraisalDoc[]
  /** Die einbezogenen Unterlagen. */
  selected: AppraisalDoc[]
  /** Fünf Bänder, Note 5 zuerst. */
  buckets: DistributionBucket[]
  findings: DistributionFinding[]
  /** Ø GPS der Auswahl; ohne Auswahl null (bisher „-“). */
  avgGps: number | null
  /** Größter IST- oder SOLL-Anteil: Bezugsgröße für die Balkenbreite. */
  maxPercent: number
  /** Zusammenfassung in Prozent: Noten 4–5, Note 3, Noten 1–2. */
  summary: { topPercent: number; middlePercent: number; bottomPercent: number }
}

/**
 * IST- gegen SOLL-Verteilung der GPS-Ergebnisse. Einbezogen wird jede Unterlage mit GPS über 0, unabhängig vom
 * Status (auch Entwürfe). 'review': Typ „review“ oder ohne Typ. 'self': self, self_assessment, self-reflection,
 * self_assessment_standalone (nicht self_pdf), maßgeblich ist auch dort das Feld gpsScore. 'all': jede Art.
 */
export function distribution(appraisals: AppraisalDoc[], options: DistributionOptions = {}): DistributionResult {
  const type = options.type ?? 'review'
  const withGps = inYear(appraisals, options.year ?? 'all').filter((a) => gpsOf(a) > 0)
  const candidates = type === 'review' ? withGps.filter(isReview) : type === 'self' ? withGps.filter(isSelfReflection) : withGps
  const ids = options.selectedIds === null || options.selectedIds === undefined ? null : new Set(options.selectedIds)
  const selected = ids ? candidates.filter((a) => ids.has(a.id)) : candidates

  const total = selected.length || 1
  const buckets: DistributionBucket[] = DISTRIBUTION_BANDS.map((b) => {
    const count = selected.filter((a) => inBand(b.grade, gpsOf(a))).length
    const percent = (count / total) * 100
    return { grade: b.grade, gpsMin: b.gpsMin, gpsMax: b.gpsMax, count, percent, expectedPercent: b.expectedPercent, deviation: percent - b.expectedPercent }
  })
  return {
    candidates, selected, buckets,
    findings: distributionFindings(buckets, selected.length),
    avgGps: selected.length > 0 ? sum(selected.map(gpsOf)) / selected.length : null,
    maxPercent: Math.max(...buckets.map((b) => b.percent), ...buckets.map((b) => b.expectedPercent)),
    summary: { topPercent: buckets[0].percent + buckets[1].percent, middlePercent: buckets[2].percent, bottomPercent: buckets[3].percent + buckets[4].percent },
  }
}

// ───────────────────────────── Rater-Bias-Index (Reiter „rater-bias“) ─────────────────────────────

export type BiasType = 'leniency' | 'slight_leniency' | 'neutral' | 'slight_strictness' | 'strictness'

/** Einordnung der Abweichung vom Unternehmens-Durchschnitt: ab ±0,5 Tendenz, ab ±0,25 leicht, sonst neutral. */
export function biasType(biasIndex: number): BiasType {
  if (biasIndex >= 0.5) return 'leniency'
  if (biasIndex >= 0.25) return 'slight_leniency'
  if (biasIndex <= -0.5) return 'strictness'
  if (biasIndex <= -0.25) return 'slight_strictness'
  return 'neutral'
}

export interface ManagerBias {
  /** Gruppenschlüssel: Führungskraft aus dem Bogen (formData.manager), sonst managerId, sonst UNKNOWN_MANAGER. */
  manager: string
  appraisals: AppraisalDoc[]
  count: number
  avgGps: number
  /** Streuung der eigenen Bewertungen; bei einer einzigen 0. */
  stdDev: number
  /** Rater-Bias-Index: Ø der Führungskraft minus Unternehmens-Durchschnitt. */
  biasIndex: number
  biasType: BiasType
  /** Kaum Unterschiede: Streuung unter 0,3 bei mindestens drei Bewertungen. */
  lacksDifferentiation: boolean
}

export interface RaterBiasOptions {
  year?: YearFilter
  /** Gruppenschlüssel einer Führungskraft oder 'all'. */
  manager?: string | 'all'
  /** Mehrfachauswahl nach Mitarbeitername. Ohne Angabe, null oder LEER: alle (eine leere Auswahl filtert wie bisher nicht). */
  employees?: Iterable<string> | null
}

export interface RaterBiasResult {
  /** Grundlage und Benchmark: alle Beurteilungen mit GPS. */
  reviews: AppraisalDoc[]
  /** Führungskräfte (Gruppenschlüssel) und Mitarbeiternamen, sortiert wie bisher (Zeichencode). */
  managers: string[]
  employees: string[]
  /** Auswahlliste der Mitarbeiter: Ø GPS über alle ihre Beurteilungen, Führungskraft aus der ersten. */
  employeeOptions: { name: string; avgGps: number; manager: string | null; count: number }[]
  /** Beurteilungen nach Führungskraft- und Mitarbeiter-Filter. */
  selected: AppraisalDoc[]
  /** Unternehmens-Benchmark: immer aus allen Beurteilungen, unabhängig von den Filtern. */
  companyAvg: number
  companyStdDev: number
  selectionAvg: number
  /** Ø der Auswahl minus Benchmark. */
  selectionDelta: number
  /** Je Führungskraft, größter Bias-Index zuerst. */
  managerStats: ManagerBias[]
  /** Zeilen der Detail-Tabelle (die bisherige App zeigt sie nur bei aktiver Mitarbeiter-Auswahl). */
  details: { id: string; employee: string; manager: string | null; gps: number; diff: number; tendency: 'high' | 'low' | 'avg' }[]
  summary: { lenient: number; neutral: number; strict: number }
}

/**
 * Härte-Milde-Analyse je Führungskraft. Einbezogen: Beurteilungen (Typ „review“ oder ohne Typ) mit GPS über 0,
 * unabhängig vom Status (auch Entwürfe); keine Selbstreflexionen, Zielvereinbarungen oder PDF-Unterlagen.
 * Eine Mindestzahl an Bewertungen gibt es nicht: auch eine Führungskraft mit einer Bewertung wird eingeordnet.
 */
export function raterBias(appraisals: AppraisalDoc[], options: RaterBiasOptions = {}): RaterBiasResult {
  const reviews = inYear(appraisals, options.year ?? 'all').filter((a) => isReview(a) && gpsOf(a) > 0)
  const managers = [...new Set(reviews.map(managerKey))].sort(byCode)
  const employees = [...new Set(reviews.map(employeeKey))].sort(byCode)
  const employeeOptions = employees.map((name) => {
    const own = reviews.filter((a) => employeeKey(a) === name)
    return { name, avgGps: mean(own.map(gpsOf)), manager: own[0] ? managerLabel(own[0]) : null, count: own.length }
  })

  const manager = options.manager ?? 'all'
  const chosen = options.employees === null || options.employees === undefined ? null : new Set(options.employees)
  let selected = reviews
  if (manager !== 'all') selected = selected.filter((a) => managerKey(a) === manager)
  if (chosen && chosen.size > 0) selected = selected.filter((a) => chosen.has(employeeKey(a)))

  const companyAvg = mean(reviews.map(gpsOf))
  const companyStdDev = reviews.length < 2 ? 0 : deviation(reviews.map(gpsOf), companyAvg)
  const selectionAvg = mean(selected.map(gpsOf))

  const groups = new Map<string, AppraisalDoc[]>()
  for (const a of selected) { const k = managerKey(a); groups.set(k, [...(groups.get(k) || []), a]) }
  const managerStats: ManagerBias[] = [...groups.entries()].map(([name, own]) => {
    const values = own.map(gpsOf)
    const count = own.length
    const avgGps = sum(values) / count
    const stdDev = count > 1 ? deviation(values, avgGps) : 0
    const biasIndex = avgGps - companyAvg
    return { manager: name, appraisals: own, count, avgGps, stdDev, biasIndex, biasType: biasType(biasIndex), lacksDifferentiation: stdDev < 0.3 && count >= 3 }
  }).sort((a, b) => b.biasIndex - a.biasIndex)

  return {
    reviews, managers, employees, employeeOptions, selected, companyAvg, companyStdDev, selectionAvg,
    selectionDelta: selectionAvg - companyAvg,
    managerStats,
    details: selected.map((a) => {
      const diff = gpsOf(a) - companyAvg
      return { id: a.id, employee: employeeKey(a), manager: managerLabel(a), gps: gpsOf(a), diff, tendency: diff >= 0.5 ? 'high' as const : diff <= -0.5 ? 'low' as const : 'avg' as const }
    }),
    summary: {
      lenient: managerStats.filter((m) => m.biasType === 'leniency' || m.biasType === 'slight_leniency').length,
      neutral: managerStats.filter((m) => m.biasType === 'neutral').length,
      strict: managerStats.filter((m) => m.biasType === 'strictness' || m.biasType === 'slight_strictness').length,
    },
  }
}

/**
 * Schnellauswahl „Top 25%“ / „Bottom 25%“: Mitarbeiter nach dem GPS ihrer ERSTEN Beurteilung geordnet, davon das
 * aufgerundete Viertel. Wie bisher zählt ein Mitarbeiter ohne Namen (UNKNOWN_EMPLOYEE) dabei mit GPS 0.
 */
export function quartileEmployees(appraisals: AppraisalDoc[], which: 'top' | 'bottom', year: YearFilter = 'all'): string[] {
  const reviews = inYear(appraisals, year).filter((a) => isReview(a) && gpsOf(a) > 0)
  const names = [...new Set(reviews.map(employeeKey))].sort(byCode)
  const firstGps = (name: string) => { const r = reviews.find((a) => (a.employeeName || rec(a.formData).employee) === name); return r ? gpsOf(r) : 0 }
  const sorted = names.slice().sort((a, b) => (which === 'top' ? firstGps(b) - firstGps(a) : firstGps(a) - firstGps(b)))
  return sorted.slice(0, Math.ceil(sorted.length * 0.25))
}

// ───────────────────────────── Kompetenz-Radar (Reiter „radar“) ─────────────────────────────

/** Vergleich ab zwei, höchstens fünf Unterlagen. */
export const RADAR_MIN = 2
export const RADAR_MAX = 5

export type HaloKey = 'halo_positive' | 'halo_negative' | 'uniform' | 'differentiated'
export type ComplementarityKey = 'complementary' | 'clone' | 'mixed'
export type QualityStatus = 'green' | 'amber' | 'red'
export type QualityIssue =
  | { key: 'extremes_unjustified'; extremes: number }
  | { key: 'extremes_brief'; extremes: number; length: number; minChars: number }
  | { key: 'extremes_justified'; extremes: number }
  | { key: 'top_performer_docs'; gps: number }
  | { key: 'low_performer_docs'; gps: number }
  | { key: 'tone_negative_high' }
  | { key: 'tone_positive_low' }
  | { key: 'no_extremes' }

/** Kernkompetenzen einer Unterlage: coreScores, sonst selfCoreScores (ein leeres coreScores-Objekt gewinnt wie bisher). */
const coreOf = (a: AppraisalDoc): Rec => rec(a.coreScores || a.selfCoreScores)
const leadOf = (a: AppraisalDoc): Rec => rec(a.leaderScores || a.selfLeaderScores)
const positives = (scores: Rec) => Object.values(scores).map(pos).filter((v) => v > 0)
const hasScores = (v: unknown) => !!v && Object.values(rec(v)).some((x) => pos(x) > 0)

/** Achsen des Radars: fünf Kernkompetenzen, auf Wunsch dazu die fünf Führungskompetenzen. */
export const radarAxes = (showLeadership: boolean): string[] => (showLeadership ? [...CORE_IDS, ...LEAD_IDS] : [...CORE_IDS])

export interface RadarCandidate {
  doc: AppraisalDoc
  id: string
  /** Name aus der Unterlage; fehlt er, null (Auswahl zeigt bisher „N/A“). */
  employee: string | null
  manager: string | null
  /** Ø der Kernkompetenzen über 0 (alle Einträge des Objekts). */
  avgScore: number
}

const candidate = (a: AppraisalDoc): RadarCandidate => {
  const name = a.employeeName || rec(a.formData).employee
  // Rechenweg wie bisher (jeder Wert einzeln durch die Anzahl geteilt), damit auch die letzte Nachkommastelle stimmt
  const avgScore = positives(coreOf(a)).reduce((s, v, _, all) => s + v / all.length, 0)
  return { doc: a, id: a.id, employee: name ? String(name) : null, manager: managerLabel(a), avgScore }
}

/**
 * Auswählbare Unterlagen: jede mit mindestens einer Stufe über 0 in coreScores oder selfCoreScores. Art und Status
 * spielen keine Rolle (Beurteilungen, Selbstreflexionen, Entwürfe).
 */
export function radarCandidates(appraisals: AppraisalDoc[], year: YearFilter = 'all'): RadarCandidate[] {
  return inYear(appraisals, year).filter((a) => hasScores(a.coreScores) || hasScores(a.selfCoreScores)).map(candidate)
}

/** Auswahl umschalten: abwählen immer, dazuwählen nur bis RADAR_MAX. */
export function toggleRadarSelection(selectedIds: string[], id: string): string[] {
  if (selectedIds.includes(id)) return selectedIds.filter((i) => i !== id)
  return selectedIds.length < RADAR_MAX ? [...selectedIds, id] : selectedIds
}

/** Halo-Prüfung über die Kernkompetenzen: Variationskoeffizient (Streuung / Mittelwert) der Stufen über 0. */
export function haloEffect(a: AppraisalDoc): HaloKey {
  const values = positives(coreOf(a))
  if (values.length < 3) return 'differentiated'
  const avg = mean(values)
  const cv = deviation(values, avg) / avg
  if (cv < 0.1 && avg > 3.5) return 'halo_positive'
  if (cv < 0.1 && avg < 2.5) return 'halo_negative'
  if (cv < 0.15) return 'uniform'
  return 'differentiated'
}

/**
 * Team-Komplementarität: je Unterlage die stärkste Kernkompetenz (bei Gleichstand die erste in der Reihenfolge
 * fach, komm, prob, adapt, orga). Alle verschieden → complementary, alle gleich → clone, sonst mixed.
 * Unter zwei Unterlagen null.
 */
export function complementarity(selected: AppraisalDoc[]): ComplementarityKey | null {
  if (selected.length < RADAR_MIN) return null
  const strongest = selected.map((a) => { const profile = CORE_IDS.map((id) => raw(coreOf(a)[id])); return profile.indexOf(Math.max(...profile)) })
  const unique = new Set(strongest).size
  return unique === selected.length ? 'complementary' : unique === 1 ? 'clone' : 'mixed'
}

const POSITIVE_WORDS = ['excellent', 'outstanding', 'great', 'fantastic', 'hervorragend', 'ausgezeichnet', 'sehr gut', 'excellent', 'eccellente', 'ottimo']
const NEGATIVE_WORDS = ['poor', 'weak', 'lacking', 'insufficient', 'schwach', 'mangelhaft', 'unzureichend', 'problematisch', 'scarso', 'insufficiente']

/** Alle Stellen, an denen eine Unterlage Begründungen trägt. */
function commentsOf(a: AppraisalDoc) {
  const form = rec(a.formData)
  const field = (key: string) => first(form[key], a[key])
  const coreList = list(first(rec(form.competencies).core, rec(a.competencies).core)).map(rec)
  const leadList = list(first(rec(form.competencies).lead, rec(a.competencies).lead)).map(rec)
  const coreObj = rec(a.coreComments || form.coreComments)
  const leadObj = rec(a.leaderComments || form.leaderComments)
  const joined = (parts: unknown[]) => parts.map(text).join(' ')
  const all = joined([
    field('goalComment'), field('coreComment'), field('leaderComment'), field('overallComment'), field('careerComment'),
    field('strengths1'), field('strengths2'),
    joined(coreList.map((c) => c.comment || '')), joined(leadList.map((c) => c.comment || '')),
    joined(Object.values(coreObj)), joined(Object.values(leadObj)),
  ])
  const forCompetency = (id: string): string => {
    const inList = (items: Rec[]) => items.find((c) => c.id === id || c.key === id)?.comment
    return text(first(coreObj[id], leadObj[id], inList(coreList), inList(leadList)))
  }
  return { all, length: all.trim().length, forCompetency, strengths1: text(field('strengths1')), strengths2: text(field('strengths2')), careerComment: text(field('careerComment')) }
}

const isExtreme = (v: number) => v > 0 && (Math.round(v) <= 2 || Math.round(v) >= 4)

export interface JustificationQuality {
  status: QualityStatus
  issues: QualityIssue[]
  /** Länge aller Begründungen zusammen. Die Felder werden mit Leerzeichen verbunden; Leerzeichen zwischen dem ersten und dem letzten gefüllten Feld zählen wie bisher mit. */
  commentLength: number
  /** Stufen ungleich 3 (gerundet 1, 2, 4 oder 5) über Kern- und Führungskompetenzen, plus 1 für einen solchen GPS. */
  extremes: number
  /** Ampel in der Zusammenfassung unter den Karten: Dort gelten wie bisher nur die beiden Längen-Regeln und nur coreScores/leaderScores; sie kann von status abweichen. */
  summaryStatus: QualityStatus
  /** Tabelle „Kompetenzen & Begründungen“: jede Kompetenz mit Stufe (immer auch Führung), Kern vor Führung. */
  rows: { id: string; leadership: boolean; score: number; comment: string; extreme: boolean; needsJustification: boolean }[]
  /** „Weitere Kommentare“ */
  strengths1: string
  strengths2: string
  careerComment: string
}

/**
 * Qualitäts-Check der Begründungen. Nur Stufe 3 gilt als Norm; jede andere Stufe verlangt Text.
 * Mindestlänge bei n extremen Werten: 50 + 20·n Zeichen; unter 20 Zeichen gilt die Begründung als fehlend.
 */
export function justificationQuality(a: AppraisalDoc): JustificationQuality {
  const comments = commentsOf(a)
  const length = comments.length
  const scores: Rec = { ...coreOf(a), ...leadOf(a) }
  const gps = raw(a.gpsScore)
  const gpsExtreme = isExtreme(gps)
  const extremes = Object.values(scores).map(raw).filter(isExtreme).length + (gpsExtreme ? 1 : 0)
  const minChars = extremes > 0 ? 50 + extremes * 20 : 20

  const issues: QualityIssue[] = []
  let status: QualityStatus = 'green'
  if (extremes > 0 && length < 20) { status = 'red'; issues.push({ key: 'extremes_unjustified', extremes }) }
  else if (extremes > 0 && length < minChars) { status = 'amber'; issues.push({ key: 'extremes_brief', extremes, length, minChars }) }
  else if (extremes > 0) issues.push({ key: 'extremes_justified', extremes })

  if (Math.round(gps) >= 4 && length < 80) { if (status === 'green') status = 'amber'; issues.push({ key: 'top_performer_docs', gps }) }
  if (gps > 0 && Math.round(gps) <= 2 && length < 100) { status = 'red'; issues.push({ key: 'low_performer_docs', gps }) }

  // Textton: einfache Wortsuche. Wie bisher setzt ein Treffer die Ampel auf Gelb, auch wenn sie vorher Rot war.
  const lower = comments.all.toLowerCase()
  const positive = POSITIVE_WORDS.some((w) => lower.includes(w)), negative = NEGATIVE_WORDS.some((w) => lower.includes(w))
  if (gps >= 4.0 && negative && !positive) { status = 'amber'; issues.push({ key: 'tone_negative_high' }) }
  if (gps > 0 && gps <= 2.5 && positive && !negative) { status = 'amber'; issues.push({ key: 'tone_positive_low' }) }
  if (issues.length === 0) issues.push({ key: 'no_extremes' })

  const stored: Rec = { ...rec(a.coreScores), ...rec(a.leaderScores) }
  const storedExtremes = Object.values(stored).map(raw).filter(isExtreme).length + (gpsExtreme ? 1 : 0)
  const summaryStatus: QualityStatus = storedExtremes > 0 && length < 20 ? 'red' : storedExtremes > 0 && length < 50 + storedExtremes * 20 ? 'amber' : 'green'

  const rows = [...CORE_IDS.map((id) => ({ id: id as string, leadership: false })), ...LEAD_IDS.map((id) => ({ id: id as string, leadership: true }))]
    .map((c) => ({ ...c, score: raw(scores[c.id]) }))
    .filter((c) => c.score !== 0)
    .map((c) => {
      const comment = comments.forCompetency(c.id)
      const extreme = Math.round(c.score) !== 3
      return { ...c, comment, extreme, needsJustification: extreme && comment.length < 20 }
    })

  return { status, issues, commentLength: length, extremes, summaryStatus, rows, strengths1: comments.strengths1, strengths2: comments.strengths2, careerComment: comments.careerComment }
}

export interface RadarProfile extends RadarCandidate {
  /** GPS der Unterlage, ohne GPS 0. */
  gps: number
  /** Stufe je Achse in der Reihenfolge von axes; ohne Wert 0 (Punkt in der Mitte des Radars). */
  values: number[]
  /** Detail-Tabelle: Ø und Streuung über die Achsen mit Stufe über 0 (Streuung bei einem Wert 0). */
  axisAvg: number
  axisStdDev: number
  halo: HaloKey
  quality: JustificationQuality
}

export interface RadarOptions { showLeadership?: boolean; year?: YearFilter }

export interface RadarResult {
  candidates: RadarCandidate[]
  /** Kennungen der Achsen (CORE_IDS, mit Führung dazu LEAD_IDS). */
  axes: string[]
  /** Die gewählten Unterlagen in der Reihenfolge der Auswahl (bestimmt die Linienfarbe); unbekannte Kennungen entfallen. */
  selected: RadarProfile[]
  /** Radar, Analysen und Tabellen erscheinen erst ab RADAR_MIN gewählten Unterlagen. */
  ready: boolean
  complementarity: ComplementarityKey | null
  /** Zusammenfassung des Qualitäts-Checks: Anzahl je Ampel nach summaryStatus. */
  qualitySummary: { green: number; amber: number; red: number }
}

/**
 * Daten des Kompetenz-Radars. Stufen: coreScores, sonst selfCoreScores; mit Führung dazu leaderScores, sonst
 * selfLeaderScores. Die Führungs-Achsen hängen nur am Schalter, nicht an der Unterlage.
 */
export function radar(appraisals: AppraisalDoc[], selectedIds: string[], options: RadarOptions = {}): RadarResult {
  const showLeadership = options.showLeadership ?? false
  const candidates = radarCandidates(appraisals, options.year ?? 'all')
  const axes = radarAxes(showLeadership)
  const selected: RadarProfile[] = selectedIds.map((id) => candidates.find((c) => c.id === id)).filter((c): c is RadarCandidate => !!c).map((c) => {
    const scores: Rec = showLeadership ? { ...coreOf(c.doc), ...leadOf(c.doc) } : coreOf(c.doc)
    const values = axes.map((id) => raw(scores[id]))
    const rated = values.filter((v) => v > 0)
    const axisAvg = mean(rated)
    return { ...c, gps: raw(c.doc.gpsScore), values, axisAvg, axisStdDev: rated.length > 1 ? deviation(rated, axisAvg) : 0, halo: haloEffect(c.doc), quality: justificationQuality(c.doc) }
  })
  const count = (s: QualityStatus) => selected.filter((p) => p.quality.summaryStatus === s).length
  return {
    candidates, axes, selected,
    ready: selected.length >= RADAR_MIN,
    complementarity: complementarity(selected.map((p) => p.doc)),
    qualitySummary: { green: count('green'), amber: count('amber'), red: count('red') },
  }
}
