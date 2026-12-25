// Übergabe an das Personalsystem vorbereiten (Entwurf: docs/konzept/UEBERGABE.md, 22.12.2026). Reiner Rechenkern ohne
// Datenbank: Welche abgeschlossene Unterlage ist vollständig und einer Person eindeutig zugeordnet, und was genau würde
// übergeben? Er liest nur und ändert keine Unterlage.
//
// SCHUTZ: `entryOf` baut jede Angabe einzeln aus einer festen Liste erlaubter Felder auf. Es wird nie ein ganzes Objekt
// übernommen. Geplanter Bonus, Auszahlung, Sonderaufstockung samt Begründung, Feedback an die Führungskraft, Antworten auf
// die Fragen zur Zusammenarbeit, Notizen, Versionsverlauf und Zugangscodes kommen deshalb nie mit, auch kein Feld, das
// erst später dazukommt. Datei, Tabelle und Vorschau entstehen nur aus `HandoverEntry`, nie aus der Unterlage selbst.
import { reviewScores, type Goal, type Rated } from './documents.ts'
import { CORE_IDS, LEAD_IDS } from './gps.ts'
import { csvCell } from './hrCsv.ts'
import { cycleYear, docYear, selfCycleYear, type AppraisalDoc, type MemberDoc } from './placement.ts'
import { isReleased, reviewChanges } from './reviewChanges.ts'
import { isCompanyEmail } from './roles.ts'

export type HandoverKind = 'goals' | 'review' | 'self'
/** Gründe, aus denen eine Unterlage noch nicht übergeben werden kann. */
export type Gap = 'noPerson' | 'noEmail' | 'foreignEmail' | 'emailTwice' | 'docTwice' | 'noGps' | 'coreMissing' | 'leadMissing' | 'noGoals' | 'weights' | 'achievement' | 'topUpText' | 'notShared' | 'changedSinceShared'
/** Auffälligkeiten, die nicht sperren. */
export type Hint = 'gpsDiffers' | 'moneyText' | 'extraCompetence' | 'weights' | 'noManager'

export interface HandoverEntry {
  documentId: string
  /** Prüfwert über alle übrigen Angaben außer changedAt: gleicher Inhalt, gleiche Version */
  version: string
  kind: HandoverKind; year: string; date: string; changedAt: string
  employee: { email: string; name: string; position: string }
  manager: { email: string; name: string }
  goals: { name: string; target: string; weight: number | null; achievement: number | null; comment: string }[]
  competences: { id: string; name: string; area: 'core' | 'leadership'; level: number; comment: string }[]
  overall: number | null
  strengths: { professional: string; personal: string }
  development: { fields: string[]; goals: { name: string; category: string; target: string; deadline: string }[]; measures: { measure: string; responsible: string; deadline: string }[] }
  career: { choices: string[]; comment: string; wishes: string }
}
export interface HandoverRow {
  id: string; kind: HandoverKind; year: string; name: string; memberId: string; email: string
  state: 'ready' | 'open' | 'pdf'
  gaps: Gap[]; hints: Hint[]
  /** Neu gerechneter Gesamtwert einer Beurteilung, nur zum Vergleich mit dem gespeicherten */
  recalculated: number | null
  /** Was übergeben würde; bei einem hochgeladenen PDF nichts */
  entry: HandoverEntry | null
}
/** Namen der Kompetenzen und der Zielvorstellungen, in fester Sprache, damit die Datei nicht von der Anzeige abhängt. */
export interface HandoverNames { core: readonly string[]; lead: readonly string[]; career: readonly string[] }

type Rec = Record<string, unknown>
const rec = (v: unknown): Rec => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Rec) : {})
const recs = (v: unknown): Rec[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []) as Rec[]
const str = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? String(v) : '').replace(/\r\n?/g, '\n').trim()
const num = (v: unknown): number | null => { const n = parseFloat(str(v).replace(',', '.')); return Number.isFinite(n) ? n : null }
const mail = (v: unknown) => str(v).toLowerCase()

/** Wörter, die eine Übergabe sperren (Sonderaufstockung), und solche, die nur auffallen (Geld im Freitext). */
const TOPUP_TEXT = /(?:sonder|bonus)[-\s]*aufstockung|integrazione\s+straordinaria|special\s+top[-\s]?up/i
const MONEY_TEXT = /\bbonus|prämie|\bgehalt(?:\b|s)|\blohn(?:\b|erh)|vergütung|aufstockung|salary|premio|stipendio|retribuzione/i

/** Kurzer, stabiler Prüfwert (53 Bit). Kein Schutz vor Fälschung, nur zum Erkennen von „gleich“ und „geändert“. Das „v“
 *  davor hält Excel davon ab, reine Ziffern als Zahl zu lesen. */
function fingerprint(text: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57
  for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677) }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return 'v' + (4294967296 * (2097151 & b) + (a >>> 0)).toString(16).padStart(14, '0')
}

const isPdf = (d: AppraisalDoc) => d.isPdfUpload === true || d.status === 'pdf_uploaded' || /_pdf$/.test(str(d.type))
/** Art der Unterlage; null bei einer unbekannten Art (sie wird nicht als Beurteilung ausgegeben). */
function kindOf(d: AppraisalDoc): HandoverKind | null {
  const t = str(d.type)
  if (/^goals?(_pdf)?$/.test(t)) return 'goals'
  if (/^self/.test(t)) return 'self'
  if (!t) return isPdf(d) ? 'self' : 'review' // wie memberStatus: ein PDF ohne Art ist eine Selbstreflexion
  return t === 'review' || t === 'review_pdf' ? 'review' : null
}
const yearOf = (d: AppraisalDoc, kind: HandoverKind) => (kind === 'goals' ? docYear(d) : kind === 'self' ? selfCycleYear(d) : cycleYear(d))

// Stufen einer Kompetenzgruppe: feste Reihenfolge der fünf Kennungen (auch die ganz alten c1–c5, l1–l5), dann weitere
// Einträge älterer Unterlagen. Ohne Namen bleiben sie mit ihrer Kennung stehen, damit nichts still wegfällt.
function competences(area: 'core' | 'leadership', ids: readonly string[], names: readonly string[], scores: unknown, comments: unknown, list: unknown): HandoverEntry['competences'] {
  const sc = rec(scores), co = rec(comments), from = new Map(recs(list).map((c) => [str(c.id), c]))
  const old = ids.map((_, i) => (area === 'core' ? 'c' : 'l') + (i + 1))
  const extra = [...new Set([...Object.keys(sc), ...from.keys()])].filter((k) => k && !ids.includes(k) && !old.includes(k)).sort()
  const read = (key: string, alt: string, name: string) => ({
    id: key, name: name || str(from.get(key)?.name), area,
    level: num(sc[key] ?? sc[alt] ?? from.get(key)?.rating) ?? 0, comment: str(co[key] ?? co[alt] ?? from.get(key)?.comment),
  })
  return [...ids.map((id, i) => read(id, old[i], names[i] || id)), ...extra.map((k) => read(k, k, ''))].filter((c) => c.level >= 1 && c.level <= 5)
}

function entryOf(d: AppraisalDoc, kind: HandoverKind, year: string, email: string, manager: HandoverEntry['manager'], names: HandoverNames): HandoverEntry {
  const fd = rec(d.formData), rated = kind !== 'goals', self = kind === 'self'
  const withLead = self ? d.isManager === true : !!(d.includeLeadership || d.isManager)
  const overall = !rated ? null : self ? num(d.finalGPS) || num(d.gpsScore) : num(d.gpsScore)
  const content = {
    documentId: d.id, kind, year, date: str(fd.date),
    employee: { email, name: str(d.employeeName) || str(fd.employee), position: str(d.position) || str(d.employeePosition) || str(fd.position) },
    manager,
    goals: recs(d.goals).filter((g) => str(g.name)).map((g) => ({ name: str(g.name), target: str(g.target), weight: num(g.weight), achievement: rated ? num(g.achievement) : null, comment: str(g.comment) })),
    competences: !rated ? [] : [
      ...competences('core', CORE_IDS, names.core, self ? d.selfCoreScores : d.coreScores, self ? d.selfCoreComments : d.coreComments, d.coreList),
      ...(withLead ? competences('leadership', LEAD_IDS, names.lead, self ? d.selfLeaderScores : d.leaderScores, self ? d.selfLeaderComments : d.leaderComments, d.leadList) : []),
    ],
    overall: overall && overall > 0 ? overall : null,
    strengths: { professional: rated ? str(fd.strengths1) : '', personal: rated ? str(fd.strengths2) : '' },
    development: {
      fields: rated ? [str(fd.development1), str(fd.development2)].filter(Boolean) : [],
      goals: recs(d.devGoals).filter((g) => str(g.name)).map((g) => ({ name: str(g.name), category: str(g.category), target: str(g.target), deadline: str(g.deadline) })),
      measures: recs(d.devPlan).filter((m) => str(m.measure)).map((m) => ({ measure: str(m.measure), responsible: str(m.responsible), deadline: str(m.deadline) })),
    },
    career: {
      choices: rated && Array.isArray(d.careerChecks) ? d.careerChecks.map((on, i) => (on ? names.career[i] || '' : '')).filter(Boolean) : [],
      comment: rated ? str(fd.careerComment) : '', wishes: rated ? str(fd.wishesNextYear) : '',
    },
  }
  const { documentId, kind: k, year: y, date, ...rest } = content
  return { documentId, version: fingerprint(JSON.stringify(content)), kind: k, year: y, date, changedAt: str(d.updatedAt) || str(d.submittedAt) || str(d.createdAt), ...rest }
}

/** Alle Texte einer Übergabe, die jemand frei geschrieben hat (keine Namen, Adressen und Kennungen). */
const freeTexts = (e: HandoverEntry): string => [
  ...e.goals.flatMap((g) => [g.name, g.target, g.comment]), ...e.competences.map((c) => c.comment), e.strengths.professional, e.strengths.personal, ...e.development.fields,
  ...e.development.goals.flatMap((g) => [g.name, g.target, g.deadline]), ...e.development.measures.flatMap((m) => [m.measure, m.responsible, m.deadline]), e.career.comment, e.career.wishes,
].join('\n')

/** Abgeschlossene Unterlagen mit Bereitschaft, Hinweisen und Übergabe-Inhalt; neueste Jahre zuerst, darin nach Namen. */
export function handoverRows({ docs, members, users, names }: { docs: AppraisalDoc[]; members: MemberDoc[]; users: Rec[]; names: HandoverNames }): HandoverRow[] {
  const byId = new Map(members.map((m) => [m.id, m]))
  const count = (keys: string[]) => keys.reduce((n, k) => n.set(k, (n.get(k) || 0) + 1), new Map<string, number>())
  const mails = count(members.map((m) => mail(m.email)).filter(Boolean))
  const list = docs.flatMap((d) => { const kind = kindOf(d), pdf = isPdf(d); return kind && (pdf || d.status === 'completed') ? [{ d, kind, pdf, year: yearOf(d, kind) }] : [] })
  const place = (x: { d: AppraisalDoc; kind: string; year: string }) => [str(x.d.employeeId), x.kind, x.year].join('|')
  const places = count(list.filter((x) => !x.pdf && str(x.d.employeeId)).map(place))

  return list.map((x): HandoverRow => {
    const { d, kind, year } = x, m = byId.get(str(d.employeeId)), email = mail(m?.email)
    const base = { id: d.id, kind, year, name: str(m?.name) || str(d.employeeName) || str(rec(d.formData).employee), memberId: m?.id || '', email }
    if (x.pdf) return { ...base, state: 'pdf', gaps: [], hints: [], recalculated: null, entry: null }

    const uid = str(d.managerId) || str(d.userId), boss = uid ? users.find((u) => str(u.uid) === uid || str(u.id) === uid) : undefined
    const manager = { email: mail(boss?.email), name: str(rec(d.formData).manager) || str(d.managerName) || str(boss?.fullName) || str(boss?.name) }
    const e = entryOf(d, kind, year, email, manager, names), text = freeTexts(e)
    const levels = (area: string, ids: readonly string[]) => ids.every((id) => e.competences.some((c) => c.area === area && c.id === id))
    const withLead = kind === 'self' ? d.isManager === true : !!(d.includeLeadership || d.isManager)
    const rated = kind !== 'goals', off = e.goals.length > 0 && Math.abs(e.goals.reduce((s, g) => s + (g.weight || 0), 0) - 100) > 0.05

    const gaps: Gap[] = []
    if (!m) gaps.push('noPerson')
    else if (!email) gaps.push('noEmail')
    else if (!isCompanyEmail(email)) gaps.push('foreignEmail')
    else if ((mails.get(email) || 0) > 1) gaps.push('emailTwice')
    if ((places.get(place(x)) || 0) > 1) gaps.push('docTwice')
    if (rated && !e.overall) gaps.push('noGps')
    if (rated && !levels('core', CORE_IDS)) gaps.push('coreMissing')
    if (rated && withLead && !levels('leadership', LEAD_IDS)) gaps.push('leadMissing')
    if (!rated && e.goals.length === 0) gaps.push('noGoals')
    if (off && kind !== 'self') gaps.push('weights')
    if (rated && e.goals.some((g) => g.achievement === null)) gaps.push('achievement')
    if (TOPUP_TEXT.test(text)) gaps.push('topUpText')
    // Übergeben wird nur, was die beurteilte Person selbst lesen kann: freigegeben und seitdem nicht geändert
    if (kind === 'review' && !isReleased(d)) gaps.push('notShared')
    else if (kind === 'review' && reviewChanges(rec(d.sharedSnapshot), d).length > 0) gaps.push('changedSinceShared')

    // Vergleichswert wie im Bogen (reviewScores), nur wenn alle Stufen da sind
    const rate = (area: string, ids: readonly string[]): Rated[] => ids.map((id) => ({ id, rating: e.competences.find((c) => c.area === area && c.id === id)?.level || 0, comment: '' }))
    const recalculated = kind === 'review' && !gaps.includes('coreMissing') && !gaps.includes('leadMissing')
      ? reviewScores({ goals: recs(d.goals) as unknown as Goal[], core: rate('core', CORE_IDS), lead: rate('leadership', LEAD_IDS), isLeader: withLead }).gps : null
    const hints: Hint[] = []
    if (recalculated !== null && e.overall && Math.abs(recalculated - e.overall) > 0.01) hints.push('gpsDiffers')
    if (MONEY_TEXT.test(text)) hints.push('moneyText')
    if (e.competences.some((c) => !c.name)) hints.push('extraCompetence')
    if (off && kind === 'self') hints.push('weights')
    if (!manager.email) hints.push('noManager')
    return { ...base, state: gaps.length ? 'open' : 'ready', gaps, hints, recalculated, entry: e }
  }).sort((a, b) => b.year.localeCompare(a.year) || a.name.localeCompare(b.name, 'de') || a.kind.localeCompare(b.kind) || a.id.localeCompare(b.id))
}

export interface HandoverFile { format: 'performance-handover'; formatVersion: 1; createdAt: string; documents: HandoverEntry[] }
/** Was in die Datei kommt: nur bereite Unterlagen. */
export const readyEntries = (rows: HandoverRow[]): HandoverEntry[] => rows.flatMap((r) => (r.state === 'ready' && r.entry ? [r.entry] : []))
export const handoverFile = (rows: HandoverRow[], now = new Date()): HandoverFile => ({ format: 'performance-handover', formatVersion: 1, createdAt: now.toISOString(), documents: readyEntries(rows) })

export interface HandoverCsvLabels {
  headers: readonly string[]; kinds: Record<HandoverKind, string>
  sections: Record<'goal' | 'core' | 'leadership' | 'overall' | 'strengthPro' | 'strengthPersonal' | 'devField' | 'devGoal' | 'measure' | 'career' | 'wishes' | 'about', string>
  fields: Record<'position' | 'manager' | 'managerEmail' | 'date' | 'changed', string>
}
/** Dieselben Angaben als Tabelle, eine Zeile je Angabe: Kennung, Version, Art, Jahr, E-Mail, Name, Bereich, Bezeichnung,
 *  Gewicht, Messgröße oder Frist, Wert, Text. Zellen sind wie im HR-Export gegen Formeln gesichert (csvCell). */
export function handoverCsv(rows: HandoverRow[], l: HandoverCsvLabels, english: boolean): string {
  const s = l.sections, f = l.fields, lines: unknown[][] = [[...l.headers]]
  for (const e of readyEntries(rows)) {
    const add = (section: string, name: string, weight: number | null, target: string, value: number | null, text: string) => lines.push([e.documentId, e.version, l.kinds[e.kind], e.year, e.employee.email, e.employee.name, section, name, weight, target, value, text])
    const note = (section: string, text: string) => { if (text) add(section, '', null, '', null, text) }
    for (const [name, text] of [[f.position, e.employee.position], [f.manager, e.manager.name], [f.managerEmail, e.manager.email], [f.date, e.date], [f.changed, e.changedAt]]) if (text) add(s.about, name, null, '', null, text)
    for (const g of e.goals) add(s.goal, g.name, g.weight, g.target, g.achievement, g.comment)
    for (const c of e.competences) add(s[c.area], c.name || c.id, null, '', c.level, c.comment)
    if (e.overall !== null) add(s.overall, '', null, '', e.overall, '')
    note(s.strengthPro, e.strengths.professional); note(s.strengthPersonal, e.strengths.personal)
    for (const x of e.development.fields) note(s.devField, x)
    for (const g of e.development.goals) add(s.devGoal, g.name, null, g.deadline, null, g.target)
    for (const m of e.development.measures) add(s.measure, m.measure, null, m.deadline, null, m.responsible)
    for (const c of e.career.choices) add(s.career, c, null, '', null, '')
    note(s.career, e.career.comment); note(s.wishes, e.career.wishes)
  }
  return '\ufeff' + lines.map((r) => r.map((c) => csvCell(c, english)).join(';')).join('\r\n')
}
