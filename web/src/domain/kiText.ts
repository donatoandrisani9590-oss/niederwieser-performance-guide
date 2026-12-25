// KI-Assistent: Unterlagen als schlichten Text, damit die KI Fragen wie „Was habe ich letztes Jahr eingetragen?“
// aus den echten Eingaben beantworten kann. Reine Funktionen, NUR LESEN. Es geht nur hinaus, was fachlich im Bogen
// steht: keine Kennungen, keine Adressen, kein Bonus, kein Gehalt. Namen ersetzt der Server durch Platzhalter.
import { CORE_IDS, LEAD_IDS } from './gps.ts'
import { cycleYear, docYear, isGoalDoc, selfCycleYear, type AppraisalDoc } from './placement.ts'

export interface KiTextLabels {
  kinds: { self: string; goals: string; review: string }
  draft: string; done: string; pdf: string; year: string; none: string; cut: string
  goals: string; target: string; weight: string; achievement: string; selfAchievement: string; comment: string
  comps: string; level: string; measures: string; result: string
  fields: Record<string, string>; core: string[]; lead: string[]
}

const isSelf = (a: AppraisalDoc) => /^self/.test(String(a.type || ''))
/** Das Jahr, unter dem die Unterlage in der App steht (dieselbe Zuordnung wie in „Mein Bereich“). */
export const kiDocYear = (a: AppraisalDoc) => (isSelf(a) ? selfCycleYear(a) : isGoalDoc(a) ? docYear(a) : cycleYear(a))
const text = (v: unknown) => (typeof v === 'string' ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : '')
const rec = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {})
/** Felder der Formulardaten, die nie hinausgehen: Personen, Adressen, Geld, Kennungen, Datum der Unterschrift. */
const HIDDEN = /bonus|salary|gehalt|lohn|mail|employee|manager|position|uid|code|token|password|^date$|^id$/i
const COMP_NAME = (L: KiTextLabels, id: string) => { const c = (CORE_IDS as readonly string[]).indexOf(id), l = (LEAD_IDS as readonly string[]).indexOf(id); return c >= 0 ? L.core[c] || id : l >= 0 ? L.lead[l] || id : id }

/** Eine Unterlage als Text. Leere Felder fallen weg. */
export function docText(a: AppraisalDoc, L: KiTextLabels): string {
  const kind = isSelf(a) ? L.kinds.self : isGoalDoc(a) ? L.kinds.goals : L.kinds.review
  const done = a.status === 'completed' || a.status === 'submitted_self'
  const out: string[] = [`## ${kind} ${kiDocYear(a)} (${done ? L.done : L.draft})`]
  if (a.isPdfUpload || /_pdf$/.test(String(a.type || ''))) return [...out, L.pdf].join('\n')
  const goals = (Array.isArray(a.goals) ? a.goals : []).map(rec).filter((g) => text(g.name))
  if (goals.length > 0) {
    out.push(`${L.goals}:`)
    goals.forEach((g, i) => out.push(`${i + 1}. ${text(g.name)}` + [[L.target, g.target], [L.weight, text(g.weight) && `${text(g.weight)} %`], [L.achievement, text(g.achievement) && `${text(g.achievement)} %`], [L.selfAchievement, text(g.selfAchievement) && `${text(g.selfAchievement)} %`], [L.comment, g.comment], [L.comment, g.selfComment]]
      .filter(([, v]) => text(v)).map(([k, v]) => ` | ${k}: ${text(v)}`).join('')))
  }
  const rated: string[] = []
  for (const [scores, comments] of [['coreScores', 'coreComments'], ['leaderScores', 'leaderComments'], ['selfCoreScores', 'selfCoreComments'], ['selfLeaderScores', 'selfLeaderComments']] as const) {
    const s = rec(a[scores]), c = rec(a[comments])
    for (const id of new Set([...Object.keys(s), ...Object.keys(c)])) {
      const level = Number(s[id]) || 0, note = text(c[id])
      if (level > 0 || note) rated.push(`- ${COMP_NAME(L, id)}:${level > 0 ? ` ${L.level} ${level}` : ''}${note ? `${level > 0 ? '.' : ''} ${L.comment}: ${note}` : ''}`)
    }
  }
  if (rated.length > 0) out.push(`${L.comps}:`, ...rated)
  for (const [key, value] of Object.entries(rec(a.formData))) {
    if (HIDDEN.test(key) || !text(value)) continue
    out.push(`${L.fields[key] || key}: ${text(value)}`)
  }
  const measures = (Array.isArray(a.devPlan) ? a.devPlan : []).map(rec).map((d) => text(d.measure)).filter(Boolean)
  if (measures.length > 0) out.push(`${L.measures}:`, ...measures.map((m) => `- ${m}`))
  if (!isSelf(a) && !isGoalDoc(a) && Number(a.gpsScore) > 0) out.push(`${L.result}: ${Number(a.gpsScore).toFixed(2)}`)
  return out.join('\n')
}

/** Mehrere Unterlagen, das neueste Jahr zuerst. Passt nicht alles in die Grenze, fallen die ältesten weg (mit Hinweis). */
export function recordsText(docs: AppraisalDoc[], L: KiTextLabels, max = 40000): string {
  if (docs.length === 0) return L.none
  const sorted = [...docs].sort((x, y) => Number(kiDocYear(y)) - Number(kiDocYear(x)) || String(y.updatedAt || '').localeCompare(String(x.updatedAt || '')))
  const parts: string[] = []
  let size = 0
  for (const d of sorted) {
    const t = docText(d, L)
    if (size + t.length > max) { parts.push(L.cut); break }
    parts.push(t); size += t.length + 2
  }
  return parts.join('\n\n')
}

/** Namen, die in den Unterlagen stehen (Person, Führungskraft): Der Server ersetzt sie vor dem Aufruf. */
export function recordNames(docs: AppraisalDoc[]): string[] {
  const names = new Set<string>()
  for (const d of docs) for (const v of [d.employeeName, d.managerName, rec(d.formData).employee, rec(d.formData).manager]) { const n = text(v); if (n.length >= 3 && n.length <= 80) names.add(n) }
  return [...names].slice(0, 40)
}

/** Mitarbeiter, die zur angemeldeten Führungskraft gehören (eigene und mit ihr geteilte; für HR alle). */
export interface KiMember { id: string; name: string; position: string }
const fold = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
// „Müller“, „Muller“ und „Mueller“, „Groß“ und „Gross“ gelten als dieselbe Schreibweise
const spellings = (w: string) => [w, w.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u'), w.replace(/ß/g, 'ss')]
const tokens = (v: string) => fold(v).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 3)
/**
 * Wen meint die Frage? Verglichen werden ganze Wörter mit den Namensteilen der Team-Mitglieder (ohne Akzente, Groß- und
 * Kleinschreibung egal). Wer mit vollem Namen genannt ist, steht vorn. Höchstens `max` Personen.
 */
export function mentionedMembers(question: string, members: KiMember[], max = 3): KiMember[] {
  const words = new Set(tokens(question).flatMap((w) => [w, w.replace(/s$/, '')]).flatMap(spellings)) // auch „Claras Ziele“
  return members
    .map((m) => { const parts = tokens(m.name); const hit = parts.filter((w) => spellings(w).some((x) => words.has(x))).length; return { m, hit, full: parts.length > 0 && hit === parts.length } })
    .filter((x) => x.hit > 0)
    .sort((a, b) => Number(b.full) - Number(a.full) || b.hit - a.hit)
    .slice(0, max).map((x) => x.m)
}
/**
 * Welche der bekannten Namen (Team, Unterlagen, eigener Name) stehen im Text, ganz oder als Vor- oder Nachname? Nur diese
 * gehen zum Ersetzen mit. Wer mit vollem Namen vorkommt, steht vorn; ein Namensteil zählt einmal, auch wenn ihn viele tragen.
 */
export function namesIn(text: string, known: (string | undefined | null)[]): string[] {
  const words = new Set(tokens(text).flatMap((w) => [w, w.replace(/s$/, '')]).flatMap(spellings))
  const people = [...new Set(known.map((n) => String(n || '').trim().slice(0, 80)).filter((n) => n.length >= 3))]
    .map((name) => { const parts = tokens(name), hits = parts.filter((p) => spellings(p).some((s) => words.has(s))); return { name, hits, full: parts.length > 0 && hits.length === parts.length } })
    .filter((x) => x.hits.length > 0).sort((a, b) => Number(b.full) - Number(a.full))
  const covered = new Set<string>(), out: string[] = []
  for (const x of people) {
    if (!x.full && x.hits.every((h) => covered.has(h))) continue
    x.hits.forEach((h) => covered.add(h)); out.push(x.name)
  }
  return out
}
/** Liste des Teams für die Anfrage: Name und Position, höchstens `max` Zeilen; der Rest wird nur gezählt. */
export function rosterText(members: KiMember[], more: (n: number) => string, max = 30): { text: string; names: string[] } {
  const shown = members.slice(0, max)
  const lines = shown.map((m) => `- ${m.name}${m.position ? ` (${m.position})` : ''}`)
  if (members.length > shown.length) lines.push(more(members.length - shown.length))
  return { text: lines.join('\n'), names: shown.map((m) => m.name).filter((n) => n.length >= 3 && n.length <= 80) }
}

/** Vorname für den Gruß des Assistenten: aus „Anna Muster“ oder „Muster, Anna“. Leer, wenn der Name eine Adresse ist. */
export function firstName(displayName: string): string {
  const raw = String(displayName || '').trim()
  if (!raw || raw.includes('@')) return ''
  const part = raw.includes(',') ? raw.split(',')[1] : raw
  return (part || '').trim().split(/\s+/)[0] || ''
}
/** Zeile im Kontext, an der der Assistent erkennt, dass er grüßen soll (nur vor der ersten Antwort eines Gesprächs). */
export const greetingLine = (displayName: string, answered: boolean): string => {
  const name = answered ? '' : firstName(displayName)
  return name ? `Begrüßung: erste Nachricht des Gesprächs, Vorname ${name}` : ''
}
