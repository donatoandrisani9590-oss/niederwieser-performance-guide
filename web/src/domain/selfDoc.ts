// Selbstreflexion bauen: dieselbe Form wie in der bisherigen App (index.html: MySelfReflectionComponent).
// Zwei Wege: „member“ hängt direkt am Mitarbeiter-Eintrag (die Führungskraft sieht sie sofort),
// „standalone“ gehört dem Konto und wird über die Adresse der Führungskraft zugeordnet.
import { achievementToLevel, CORE_IDS, LEAD_IDS } from './gps.ts'
import { currentCycleYear, docYear, selfCycleYear, type AppraisalDoc, type MemberDoc } from './placement.ts'
import type { DevMeasure, Goal } from './documents.ts'
import { isCompanyEmail } from './roles.ts'

export interface SelfRated { id: string; name: string; nameIt: string; nameEn: string; weight: number; rating: number; comment: string; [key: string]: unknown }
export interface SelfFormData {
  employee: string; position: string; manager: string; date: string
  strengths1: string; strengths2: string; development1: string; development2: string
  careerComment: string; wishesNextYear: string; feedbackManager: string
  feedbackQ1: string; feedbackQ2: string; feedbackQ3: string; feedbackQ4: string; feedbackQ5: string; feedbackQ6: string; feedbackQ7: number
  plannedBonus: string; managerEmail: string
  [key: string]: unknown
}
export interface SelfState {
  formData: SelfFormData; goals: Goal[]; noGoals: boolean; core: SelfRated[]; lead: SelfRated[]; isLeader: boolean
  careerChecks: boolean[]; devPlan: DevMeasure[]
}
/** Namen der Kompetenzen in der Sprache des Bogens und fest in Italienisch und Englisch (so speichert es die bisherige App). */
export interface CompetencyNames { core: { name: string; nameIt: string; nameEn: string }[]; lead: { name: string; nameIt: string; nameEn: string }[] }

const rows = (ids: readonly string[], names: CompetencyNames['core']): SelfRated[] => ids.map((id, i) => ({ id, ...names[i], weight: 20, rating: 3, comment: '' }))
const validList = (v: unknown): v is SelfRated[] => Array.isArray(v) && v.length > 0 && v.every((c) => c && typeof c === 'object' && (c as SelfRated).id && typeof (c as SelfRated).rating === 'number')

export function selfStateFrom(existing: AppraisalDoc | null, member: MemberDoc | null, names: CompetencyNames, now = new Date()): SelfState {
  const base: SelfFormData = {
    employee: String(member?.name || ''), position: String(member?.position || ''), manager: '', date: now.toISOString().split('T')[0],
    strengths1: '', strengths2: '', development1: '', development2: '', careerComment: '', wishesNextYear: '', feedbackManager: '',
    feedbackQ1: '', feedbackQ2: '', feedbackQ3: '', feedbackQ4: '', feedbackQ5: '', feedbackQ6: '', feedbackQ7: 3, plannedBonus: '', managerEmail: '',
  }
  const s: SelfState = {
    formData: base,
    goals: [{ id: 101, name: '', weight: 60, achievement: 0 }, { id: 102, name: '', weight: 40, achievement: 0 }],
    noGoals: false, core: rows(CORE_IDS, names.core), lead: rows(LEAD_IDS, names.lead), isLeader: false,
    careerChecks: [false, false, false, false, false], devPlan: [{ id: 201, measure: '', responsible: '', deadline: '' }],
  }
  if (!existing) return s
  if (existing.formData && typeof existing.formData === 'object') s.formData = { ...base, ...(existing.formData as Partial<SelfFormData>) }
  if (Array.isArray(existing.goals) && existing.goals.length > 0) { s.goals = existing.goals as Goal[]; s.noGoals = false }
  else if (existing.noGoalsMode) { s.noGoals = true; s.goals = [] }
  // Ältere Unterlagen tragen nur die Stufen je Kennung (selfCoreScores), keine Liste: dann von dort übernehmen,
  // damit beim erneuten Speichern keine Einschätzung auf die Vorbelegung zurückfällt.
  const fromScores = (list: SelfRated[], scores: unknown, comments: unknown): SelfRated[] => {
    if (!scores || typeof scores !== 'object') return list
    const sc = scores as Record<string, unknown>, co = (comments && typeof comments === 'object' ? comments : {}) as Record<string, unknown>
    return list.map((c) => (typeof sc[c.id] === 'number' ? { ...c, rating: sc[c.id] as number, comment: String(co[c.id] || '') } : c))
  }
  s.core = validList(existing.coreList) ? existing.coreList : fromScores(s.core, existing.selfCoreScores, existing.selfCoreComments)
  s.lead = validList(existing.leadList) ? existing.leadList : fromScores(s.lead, existing.selfLeaderScores, existing.selfLeaderComments)
  if (Array.isArray(existing.devPlan)) s.devPlan = existing.devPlan as DevMeasure[]
  if (Array.isArray(existing.careerChecks)) s.careerChecks = existing.careerChecks as boolean[]
  if (existing.isManager !== undefined) s.isLeader = !!existing.isManager
  return s
}

/** Kennzahlen der Selbstreflexion: Es zählen nur benannte Ziele mit Gewicht. */
export function selfScores(s: Pick<SelfState, 'goals' | 'noGoals' | 'core' | 'lead' | 'isLeader'>) {
  const counted = (s.noGoals ? [] : s.goals).filter((g) => String(g.name || '').trim() && (parseFloat(String(g.weight)) || 0) > 0)
  const countedWeight = counted.reduce((sum, g) => sum + (parseFloat(String(g.weight)) || 0), 0)
  const was = countedWeight > 0 ? counted.reduce((sum, g) => sum + achievementToLevel(g.achievement) * ((parseFloat(String(g.weight)) || 0) / 100), 0) / (countedWeight / 100) : 0
  const wie = (list: SelfRated[]) => {
    let sum = 0, weight = 0
    for (const i of list) { const w = parseFloat(String(i.weight)) || 20; sum += (i.rating || 3) * (w / 100); weight += w }
    return weight > 0 ? sum / (weight / 100) : 3
  }
  const wieCore = wie(s.core), wieLead = wie(s.lead)
  const withLead = s.isLeader && wieLead > 0
  const gps = counted.length === 0 || countedWeight === 0
    ? (withLead ? wieCore * 0.5 + wieLead * 0.5 : wieCore)
    : (withLead ? was * 0.5 + wieCore * 0.25 + wieLead * 0.25 : was * 0.5 + wieCore * 0.5)
  return { was, wieCore, wieLead, gps }
}

export interface SelfOwner {
  mode: 'member' | 'standalone'
  member: MemberDoc | null
  user: { uid: string; email?: string | null; displayName?: string | null }
}

/** Die Felder, die geschrieben werden. Ohne createdAt: das setzt nur das erste Speichern. */
export function buildSelfDoc(owner: SelfOwner, s: SelfState, status: 'draft' | 'completed', storedPeriod: unknown, now = new Date()): Record<string, unknown> {
  const sc = selfScores(s)
  const map = (list: SelfRated[], key: 'rating' | 'comment') => Object.fromEntries(list.map((c) => [c.id, key === 'rating' ? c.rating : c.comment || '']))
  const fd = s.formData
  const managerMail = String(fd.managerEmail || '').trim().toLowerCase() || null
  const linked = owner.mode === 'member' && owner.member
  const data: Record<string, unknown> = {
    type: linked ? 'self_assessment' : 'self_assessment_standalone',
    status,
    period: storedPeriod || `${now.getFullYear()}`,
    employeeName: fd.employee || (linked ? String(owner.member?.name || '') : owner.user.displayName) || 'Unbekannt',
    employeeEmail: String(fd.employeeEmail || '').trim().toLowerCase() || owner.user.email || '',
    employeePosition: fd.position || '',
    managerName: fd.manager || '',
    ...(linked ? { employeeId: owner.member!.id, userId: owner.member!.userId, isSelfAssessment: true } : { createdByUid: owner.user.uid || null, isStandalone: true }),
    formData: { ...fd },
    goals: s.noGoals ? [] : s.goals.map((g) => ({ ...g })),
    noGoalsMode: s.noGoals,
    coreList: s.core.map((c) => ({ ...c })),
    leadList: s.isLeader ? s.lead.map((c) => ({ ...c })) : [],
    devPlan: s.devPlan.map((d) => ({ ...d })),
    careerChecks: [...s.careerChecks],
    isManager: s.isLeader,
    selfCoreScores: map(s.core, 'rating'), selfCoreComments: map(s.core, 'comment'),
    selfLeaderScores: s.isLeader ? map(s.lead, 'rating') : null, selfLeaderComments: s.isLeader ? map(s.lead, 'comment') : null,
    wasScore: s.noGoals ? 0 : sc.was, wieCoreScore: sc.wieCore, wieLeadScore: s.isLeader ? sc.wieLead : null, finalGPS: sc.gps,
    pendingForEmail: status === 'completed' && managerMail ? managerMail : null,
    pendingStatus: status === 'completed' && managerMail ? 'pending_claim' : null,
    updatedAt: now.toISOString(),
  }
  if (status === 'completed') data.submittedAt = now.toISOString()
  return data
}

// Frühere Fassungen der Selbstreflexion (neues, optionales Feld versionHistory an der Selbstreflexion; die neueste zuerst,
// höchstens 15). Weil Entwürfe automatisch gespeichert werden, hält der Verlauf Stände fest, die ausdrücklich
// gespeichert oder abgeschickt wurden, nicht jeden Zwischenstand.
// selfCoreScores usw. gehören dazu: Ältere Unterlagen tragen nur diese Stufen, keine Liste
const SNAP_KEYS = ['formData', 'goals', 'noGoalsMode', 'coreList', 'leadList', 'devPlan', 'careerChecks', 'isManager', 'selfCoreScores', 'selfCoreComments', 'selfLeaderScores', 'selfLeaderComments'] as const
export interface SelfVersion { savedAt: string; savedStatus: string; finalGPS: number; [key: string]: unknown }
const snapshot = (data: Record<string, unknown>, at: string): SelfVersion => {
  const v: SelfVersion = { savedAt: at, savedStatus: String(data.status || 'draft'), finalGPS: Number(data.finalGPS) || 0 }
  for (const k of SNAP_KEYS) if (data[k] !== undefined) v[k] = JSON.parse(JSON.stringify(data[k]))
  return v
}
const sameContent = (a: Record<string, unknown>, b: Record<string, unknown>) => SNAP_KEYS.every((k) => JSON.stringify(a[k] ?? null) === JSON.stringify(b[k] ?? null))
export const selfVersions = (history: unknown): SelfVersion[] => (Array.isArray(history) ? (history as SelfVersion[]).filter((v) => v && typeof v === 'object' && v.savedAt) : [])

/**
 * Verlauf nach einem ausdrücklichen Speichern. Der neue Stand kommt vorn dazu, wenn er sich vom letzten Eintrag
 * unterscheidet. Hat die Unterlage noch keinen Verlauf, wird zuerst der Stand festgehalten, der beim Öffnen
 * gespeichert war, damit auch er zurückgeholt werden kann.
 */
export function nextSelfHistory(history: unknown, opened: AppraisalDoc | null, data: Record<string, unknown>, now = new Date()): SelfVersion[] {
  let list = selfVersions(history)
  if (list.length === 0 && opened && (opened.formData || Array.isArray(opened.coreList))) list = [snapshot(opened, String(opened.updatedAt || opened.createdAt || now.toISOString()))]
  const next = snapshot(data, now.toISOString())
  if (list[0] && sameContent(list[0], next)) return list[0].savedStatus === next.savedStatus ? list : [{ ...list[0], savedStatus: next.savedStatus, savedAt: next.savedAt }, ...list.slice(1)]
  return [next, ...list].slice(0, 15)
}

/** Eine frühere Fassung in den Bogen holen. Gespeichert wird erst mit dem nächsten Speichern oder Abschicken. */
export function selfStateFromVersion(v: SelfVersion, member: MemberDoc | null, names: CompetencyNames): SelfState {
  return selfStateFrom(JSON.parse(JSON.stringify({ ...v, id: '' })) as AppraisalDoc, member, names)
}

/** Frühere Fassungen, die sich vom Stand im Bogen unterscheiden (nur diese lohnen das Zurückholen). */
export function otherSelfVersions(history: unknown, current: Record<string, unknown>): SelfVersion[] {
  return selfVersions(history).filter((v) => !sameContent(v, current))
}

export const isSelfSubmitted = (doc: AppraisalDoc | null | undefined) => !!doc && (doc.status === 'completed' || doc.status === 'submitted_self')

/** U30: Zeigt der Leser (TeamSelfReader) den Inhalt? Abgeschickt, oder HR sieht auch den Zwischenstand. Nur dann führen
 *  Team-Liste, Akte und Suche in den Leser; sonst endete der Link in der Sperre. N4: die eine Regel für Leser,
 *  Beurteilungsbogen (hideDraft), Team-Liste, Akte und Suche. */
export const selfReadable = (doc: AppraisalDoc | null | undefined, isHr: boolean) => !!doc && (isHr || isSelfSubmitted(doc))

/** Die Selbstreflexion des laufenden Jahres, an der weitergearbeitet wird: die zuletzt bearbeitete. */
export function currentSelfDoc(docs: AppraisalDoc[], types: string[]): AppraisalDoc | null {
  const year = currentCycleYear()
  return docs.filter((d) => types.includes(String(d.type || '')) && selfCycleYear(d) === year)
    .sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')))[0] || null
}

/** Vereinbarte Ziele des laufenden Jahres (abgeschlossene Zielvereinbarung), als Vorlage für die Selbsteinschätzung. */
export function agreedGoals(docs: AppraisalDoc[]): { name: string; weight: number; target: string }[] {
  const year = currentCycleYear()
  const hit = docs.filter((d) => d.type === 'goals' && d.status === 'completed' && docYear(d) === year)
    .sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')))[0]
  const list = (hit && Array.isArray(hit.goals) ? hit.goals : []) as Goal[]
  return list.filter((g) => g && String(g.name || '').trim()).map((g) => ({ name: String(g.name).trim(), weight: Math.round((Number(g.weight) || 0) * 100) / 100, target: String(g.target || '').trim() }))
}

const goalKey = (name: unknown) => String(name || '').trim().toLowerCase().replace(/\s+/g, ' ')

/** Eigene Einträge, die nicht in der Vereinbarung stehen (über sie entscheidet die Person: ersetzen oder dazunehmen). */
export const foreignGoals = (own: Goal[], agreed: { name: string }[]) => own.filter((g) => String(g.name || '').trim() && !agreed.some((a) => goalKey(a.name) === goalKey(g.name)))

/** Vereinbarte Ziele übernehmen. Schon eingetragene Erreichungen gleichnamiger Ziele bleiben. */
export function takeAgreedGoals(own: Goal[], agreed: { name: string; weight: number; target: string }[], keepOwn: boolean, now = Date.now()): Goal[] {
  const named = own.filter((g) => String(g.name || '').trim())
  const rowsNew = agreed.map((a, i) => {
    const old = named.find((g) => goalKey(g.name) === goalKey(a.name))
    return { id: now + i, name: a.name, weight: a.weight, achievement: old ? Number(old.achievement) || 0 : 0, target: a.target, fromAgreement: true }
  })
  return keepOwn ? [...rowsNew, ...foreignGoals(named, agreed)] : rowsNew
}

/**
 * Pflichtangaben beim Abschicken der Selbstreflexion, in der Reihenfolge der Prüfung (N2b: eine Quelle für das Abschicken
 * und die Markierung „noch offen“ am Abschnitt Angaben). 'name': der Name fehlt. 'manager': ohne Mitarbeiter-Eintrag
 * (standalone) steht keine Firmen-Adresse der Führungskraft darin. null: beides vorhanden.
 */
export function selfMissingRequired(formData: { employee?: unknown; managerEmail?: unknown }, standalone: boolean): 'name' | 'manager' | null {
  if (!String(formData.employee || '').trim()) return 'name'
  if (standalone && !isCompanyEmail(String(formData.managerEmail || '').trim())) return 'manager'
  return null
}

/** Was vor dem Abschicken noch leer ist (alles freiwillig). */
export function selfOpenPoints(s: SelfState): { goals: boolean; noComment: number; strengths: boolean; development: boolean; measures: boolean; wishes: boolean; feedback: boolean } {
  const empty = (v: unknown) => !String(v == null ? '' : v).trim()
  return {
    goals: !s.noGoals && !s.goals.some((g) => !empty(g.name)),
    noComment: s.core.filter((c) => empty(c.comment)).length,
    strengths: empty(s.formData.strengths1) && empty(s.formData.strengths2),
    development: empty(s.formData.development1) && empty(s.formData.development2),
    measures: !s.devPlan.some((d) => !empty(d.measure)),
    wishes: empty(s.formData.wishesNextYear),
    feedback: empty(s.formData.feedbackManager),
  }
}
