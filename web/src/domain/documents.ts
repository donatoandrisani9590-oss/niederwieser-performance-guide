// Unterlagen bauen: Zielvereinbarung und Beurteilung in GENAU der Form, in der die bisherige App sie speichert
// (index.html: Zielvereinbarung.handleSaveTeamAppraisal, AppraisalForm.handleSaveTeamAppraisal, saveTeamAppraisal).
// Reine Funktionen ohne Datenbank. Felder, die die neue App nicht kennt, bleiben beim Speichern erhalten:
// geschrieben wird mit „merge“, und Ziele, Maßnahmen und Formulardaten werden als Ganzes durchgereicht.
import { CORE_IDS, LEAD_IDS, gpsScore, wasScore, wieScore } from './gps.ts'
import { currentCycleYear, docCycle, type AppraisalDoc, type MemberDoc } from './placement.ts'
import { keepTopUp, withTopUpOf } from './bonusTopUp.ts'
import { storedLevels } from './ratedLevels.ts'

export type DocStatus = 'draft' | 'completed'

export interface Goal { id: number; name: string; weight: number | string; target?: string; type?: string; achievement?: number | string; [key: string]: unknown }
export interface DevGoal { id: number; name: string; target: string; deadline: string; category: string; [key: string]: unknown }
export interface DevMeasure { id: number; measure: string; responsible: string; deadline: string; [key: string]: unknown }

/** Wer den Bogen öffnet und für wen. Entspricht dem gemerkten Kontext der bisherigen App. */
export interface FormContext {
  employee: MemberDoc
  period: string | number
  appraisalId: string
  existing: AppraisalDoc | null
  managerId: string | null
  managerName: string
  /** Ziele-Nachtrag Z1: im Namen der Führungskraft angelegt (ownerForNewDoc). Nur zur Laufzeit, wird nie gespeichert. */
  onBehalf?: boolean
  /** Ziele-Nachtrag Z1: Person ohne verknüpfte Führungskraft, Name leer (Hinweis im Bogen). Nur zur Laufzeit. */
  noOwner?: boolean
}

const today = (now: Date) => now.toISOString().split('T')[0]
const str = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : String(v))

/** Anzeigename wie in der bisherigen App: gesetzter Name, sonst aus der Adresse („d.andrisani“ wird „D Andrisani“). */
export function displayNameOf(user: { displayName?: string | null; email?: string | null } | null | undefined): string {
  if (!user) return ''
  if (user.displayName) return user.displayName
  if (user.email) return user.email.split('@')[0].split(/[._-]/).map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()).join(' ')
  return ''
}

// ---------- Zielvereinbarung ----------

export interface GoalsFormData { employee: string; position: string; manager: string; date: string; plannedBonus: string; [key: string]: unknown }
export interface GoalsState { formData: GoalsFormData; goals: Goal[]; devGoals: DevGoal[]; devPlan: DevMeasure[] }

export const emptyGoals = (): Goal[] => [
  { id: 101, name: '', weight: 60, target: '', type: 'performance' },
  { id: 102, name: '', weight: 40, target: '', type: 'performance' },
]
export const emptyDevGoals = (): DevGoal[] => [{ id: 301, name: '', target: '', deadline: '', category: 'skill' }]
export const emptyDevPlan = (): DevMeasure[] => [{ id: 201, measure: '', responsible: '', deadline: '' }]

export function goalsStateFrom(ctx: FormContext, now = new Date()): GoalsState {
  const base: GoalsFormData = { employee: '', position: '', manager: '', date: today(now), plannedBonus: '' }
  const ex = ctx.existing
  if (ex) {
    const fd = (ex.formData || {}) as Record<string, unknown>
    return {
      formData: {
        ...base,
        employee: str(ex.employeeName) || str(ctx.employee.name) || base.employee,
        position: str(ex.position) || str(ctx.employee.position) || base.position,
        manager: str(fd.manager) || str(ex.managerName) || base.manager,
        date: str(fd.date) || (ex.updatedAt ? String(ex.updatedAt).split('T')[0] : base.date),
        plannedBonus: str(fd.plannedBonus),
      },
      goals: Array.isArray(ex.goals) && ex.goals.length > 0 ? (ex.goals as Goal[]) : emptyGoals(),
      devGoals: Array.isArray(ex.devGoals) && ex.devGoals.length > 0 ? (ex.devGoals as DevGoal[]) : emptyDevGoals(),
      devPlan: Array.isArray(ex.devPlan) && ex.devPlan.length > 0 ? (ex.devPlan as DevMeasure[]) : emptyDevPlan(),
    }
  }
  return {
    formData: { ...base, employee: str(ctx.employee.name), position: str(ctx.employee.position), manager: ctx.managerName || '' },
    goals: emptyGoals(), devGoals: emptyDevGoals(), devPlan: emptyDevPlan(),
  }
}

export function buildGoalsDoc(ctx: FormContext, s: GoalsState, status: DocStatus, now = new Date()): AppraisalDoc {
  const ex = ctx.existing
  const iso = now.toISOString()
  return {
    id: ctx.appraisalId,
    type: 'goals',
    employeeId: ctx.employee.id || str(ex?.employeeId),
    employeeName: str(ctx.employee.name) || str(ex?.employeeName) || s.formData.employee || '',
    position: str(ctx.employee.position) || str(ex?.position) || s.formData.position || '',
    period: ctx.period || now.getFullYear(),
    status,
    createdAt: str(ex?.createdAt) || iso,
    updatedAt: iso,
    goals: s.goals,
    devPlan: s.devPlan,
    devGoals: s.devGoals,
    formData: { ...s.formData, employee: s.formData.employee || '', position: s.formData.position || '', manager: s.formData.manager || '', date: s.formData.date || '', plannedBonus: s.formData.plannedBonus || '' },
    managerId: (ex?.managerId as string | undefined) || ctx.managerId || null,
    managerName: str(ex?.managerName) || ctx.managerName || s.formData.manager || '',
    gpsScore: 0, wasScore: 0, wieCoreScore: 0, wieLeaderScore: 0,
  }
}

// ---------- Beurteilung ----------

export interface ReviewFormData {
  employee: string; position: string; manager: string; date: string
  strengths1: string; strengths2: string; careerComment: string
  feedbackQ1: string; feedbackQ2: string; feedbackQ3: string; feedbackQ4: string; feedbackQ5: string; feedbackQ6: string
  feedbackQ7: number; plannedBonus: string; wishesNextYear?: string
  // Sonderaufstockung (neu, optional, siehe bonusTopUp.ts): nur vorhanden, wenn einmal etwas eingetragen wurde
  bonusTopUp?: string; bonusTopUpReason?: string
  [key: string]: unknown
}
export interface Rated { id: string; rating: number; comment: string }
export interface ReviewState {
  formData: ReviewFormData; goals: Goal[]; core: Rated[]; lead: Rated[]; isLeader: boolean
  careerChecks: boolean[]; devPlan: DevMeasure[]
  /** „Noch nicht bewertet“: gewählte Stufen (ratedLevels). Fehlt bei alten Unterlagen und ohne Schalter, dann gilt alles wie bisher. */
  chosen?: string[]
}

const rated = (ids: readonly string[], scores: unknown, comments: unknown): Rated[] => {
  const sc = scores && typeof scores === 'object' ? (scores as Record<string, unknown>) : null
  const co = (comments && typeof comments === 'object' ? comments : {}) as Record<string, unknown>
  return ids.map((id) => ({ id, rating: sc && sc[id] !== undefined ? (sc[id] as number) : 3, comment: sc ? str(co[id]) : '' }))
}

/** trackLevels: „Noch nicht bewertet“ ist eingeschaltet (data/januaryFlags). Neue Beurteilungen beginnen dann mit leerer Liste. */
export function reviewStateFrom(ctx: FormContext, now = new Date(), trackLevels = false): ReviewState {
  const base: ReviewFormData = {
    employee: '', position: '', manager: '', date: today(now), strengths1: '', strengths2: '', careerComment: '',
    feedbackQ1: '', feedbackQ2: '', feedbackQ3: '', feedbackQ4: '', feedbackQ5: '', feedbackQ6: '', feedbackQ7: 0, plannedBonus: '',
  }
  const ex = ctx.existing
  let formData: ReviewFormData
  if (ex) {
    const fd = (ex.formData || {}) as Record<string, unknown>
    const pick = <K extends keyof ReviewFormData>(k: K): ReviewFormData[K] => (fd[k as string] !== undefined ? (fd[k as string] as ReviewFormData[K]) : base[k])
    formData = {
      employee: str(ex.employeeName) || str(fd.employee) || str(ctx.employee.name) || base.employee,
      position: str(ex.position) || str(fd.position) || str(ctx.employee.position) || base.position,
      manager: str(fd.manager) || str(ex.managerName) || base.manager,
      date: str(fd.date) || (ex.updatedAt ? String(ex.updatedAt).split('T')[0] : base.date),
      strengths1: pick('strengths1'), strengths2: pick('strengths2'), careerComment: pick('careerComment'),
      feedbackQ1: pick('feedbackQ1'), feedbackQ2: pick('feedbackQ2'), feedbackQ3: pick('feedbackQ3'),
      feedbackQ4: pick('feedbackQ4'), feedbackQ5: pick('feedbackQ5'), feedbackQ6: pick('feedbackQ6'),
      feedbackQ7: pick('feedbackQ7'), plannedBonus: pick('plannedBonus'),
      wishesNextYear: fd.wishesNextYear !== undefined ? str(fd.wishesNextYear) : '',
      // Sonderaufstockung: nur übernehmen, was gespeichert ist. Keine Leerwerte vorbelegen, damit alte Unterlagen beim
      // erneuten Speichern keine neuen Schlüssel bekommen. Fehlte die Übernahme, zeigte der Bogen einen gespeicherten
      // Betrag leer an, während er in der Datenbank stehen bliebe (gespeichert wird mit merge).
      ...(fd.bonusTopUp !== undefined ? { bonusTopUp: str(fd.bonusTopUp) } : {}),
      ...(fd.bonusTopUpReason !== undefined ? { bonusTopUpReason: str(fd.bonusTopUpReason) } : {}),
    }
  } else {
    formData = { ...base, employee: str(ctx.employee.name), position: str(ctx.employee.position), manager: ctx.managerName || '' }
  }
  const chosen = !trackLevels ? undefined : ex ? storedLevels(ex.ratedLevels) : []
  return {
    ...(chosen ? { chosen } : {}),
    formData,
    goals: ex && Array.isArray(ex.goals) ? (ex.goals as Goal[]) : [],
    core: rated(CORE_IDS, ex?.coreScores, ex?.coreComments),
    lead: rated(LEAD_IDS, ex?.leaderScores, ex?.leaderComments),
    isLeader: !!ex?.includeLeadership,
    careerChecks: Array.isArray(ex?.careerChecks) ? (ex.careerChecks as boolean[]) : [false, false, false, false, false],
    devPlan: ex && Array.isArray(ex.devPlan) && ex.devPlan.length > 0 ? (ex.devPlan as DevMeasure[]) : emptyDevPlan(),
  }
}

export function reviewScores(s: Pick<ReviewState, 'goals' | 'core' | 'lead' | 'isLeader'>) {
  const weigh = (list: Rated[]) => list.map((c) => ({ weight: 20, rating: c.rating }))
  const was = wasScore(s.goals as { weight: unknown; achievement: unknown }[])
  const wieCore = wieScore(weigh(s.core)), wieLead = wieScore(weigh(s.lead))
  const g = gpsScore({ goals: s.goals as { weight: unknown; achievement: unknown }[], core: weigh(s.core), lead: weigh(s.lead), isLeader: s.isLeader })
  return { was, wieCore, wieLead, gps: g.gps }
}

/** Begründung einer Änderung. role 'manager' (22.12.2026): Führungskraft oder Mitbeurteilende; ohne Angabe HR wie bisher. */
export interface ChangeInfo { reason: string; by: string; byName?: string; role?: 'hr' | 'manager' }

/**
 * Versionsverlauf: Der bisherige Stand wird vor dem Überschreiben vorn angefügt, höchstens 15 Einträge.
 * keep (22.12.2026): den bisherigen Stand immer festhalten, auch wenn er dem letzten Eintrag gleicht. So bleibt die
 * abgeschlossene Fassung erkennbar, wenn eine Beurteilung wieder Entwurf wird.
 */
export function nextVersionHistory(ex: AppraisalDoc | null, now = new Date(), change?: ChangeInfo, restoredFrom?: string, keep = false): unknown[] {
  let history = (Array.isArray(ex?.versionHistory) ? ex.versionHistory : []) as Record<string, unknown>[]
  if (!ex) return history
  const hasContent = Number(ex.gpsScore) > 0 || (Array.isArray(ex.goals) && ex.goals.length > 0) || !!ex.coreScores
  if (!hasContent) return history
  const obj = (v: unknown) => ({ ...((v && typeof v === 'object' ? v : {}) as Record<string, unknown>) })
  const previous: Record<string, unknown> = {
    savedAt: now.toISOString(),
    savedStatus: ex.status || 'unknown',
    gpsScore: ex.gpsScore || 0, wasScore: ex.wasScore || 0, wieCoreScore: ex.wieCoreScore || 0, wieLeaderScore: ex.wieLeaderScore || 0,
    goals: JSON.parse(JSON.stringify(ex.goals || [])),
    coreScores: obj(ex.coreScores), coreComments: obj(ex.coreComments), leaderScores: obj(ex.leaderScores), leaderComments: obj(ex.leaderComments),
    formData: obj(ex.formData),
    careerChecks: ex.careerChecks || null, devPlan: ex.devPlan || null,
  }
  const last = history[0]
  const changed = !last || Math.abs((Number(last.gpsScore) || 0) - (Number(previous.gpsScore) || 0)) > 0.01 ||
    JSON.stringify(last.goals) !== JSON.stringify(previous.goals) || JSON.stringify(last.coreScores) !== JSON.stringify(previous.coreScores)
  // Mit Begründung (HR ändert eine abgeschlossene Beurteilung) wird der bisherige Stand immer gesichert
  // Begründung der Führungskraft: eigenes Feld changeNote, denn die bisherige App zeigt changeReason als „von HR geändert“
  if (change?.reason && change.role === 'manager') previous.changeNote = { reason: change.reason, by: change.by, byName: change.byName || '' }
  else if (change?.reason) { previous.changeReason = change.reason; previous.changedBy = change.by; previous.changedByRole = 'hr' }
  // Wird eine frühere Fassung zurückgeholt, bleibt der Stand davor immer erhalten (auch wenn sich nur Texte unterscheiden)
  if (restoredFrom) previous.replacedByVersionOf = restoredFrom
  if (changed || change?.reason || restoredFrom || keep) history = [previous, ...history].slice(0, 15)
  return history
}

export function buildReviewDoc(ctx: FormContext, s: ReviewState, status: DocStatus, now = new Date(), change?: ChangeInfo, restoredFrom?: string, keep = false): AppraisalDoc {
  const ex = ctx.existing
  const iso = now.toISOString()
  const sc = reviewScores(s)
  const map = (list: Rated[], key: 'rating' | 'comment') => Object.fromEntries(list.map((c) => [c.id, key === 'rating' ? c.rating : c.comment || '']))
  return {
    id: ctx.appraisalId || str(ex?.id),
    type: 'review',
    employeeId: ctx.employee.id || str(ex?.employeeId),
    employeeName: str(ctx.employee.name) || str(ex?.employeeName) || s.formData.employee || '',
    position: str(ctx.employee.position) || str(ex?.position) || s.formData.position || '',
    period: ctx.period || now.getFullYear(),
    status,
    createdAt: str(ex?.createdAt) || iso,
    updatedAt: iso,
    goals: s.goals,
    coreScores: map(s.core, 'rating'), coreComments: map(s.core, 'comment'),
    leaderScores: map(s.lead, 'rating'), leaderComments: map(s.lead, 'comment'),
    includeLeadership: s.isLeader,
    ...(s.chosen ? { ratedLevels: s.chosen } : {}),
    wasScore: sc.was, wieCoreScore: sc.wieCore, wieLeaderScore: sc.wieLead, gpsScore: sc.gps,
    formData: s.formData,
    careerChecks: s.careerChecks,
    devPlan: s.devPlan,
    versionHistory: nextVersionHistory(ex, now, change, restoredFrom, keep),
    managerId: (ex?.managerId as string | undefined) || ctx.managerId || null,
    managerName: str(ex?.managerName) || ctx.managerName || s.formData.manager || '',
  }
}

/**
 * Eine frühere Fassung in den Bogen holen (teamAppraisals.versionHistory). Es wird nichts gespeichert: Erst das
 * nächste Speichern übernimmt sie, und der Stand davor wandert dabei selbst in den Verlauf. Was die Fassung nicht
 * trägt (ältere Einträge ohne Karriere oder Maßnahmen), bleibt, wie es im Bogen steht.
 */
export function reviewStateFromVersion(ctx: FormContext, current: ReviewState, v: Record<string, unknown>): ReviewState {
  const has = (k: string) => v[k] !== undefined && v[k] !== null
  const copy = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T
  const ex: AppraisalDoc = { ...(ctx.existing || { id: ctx.appraisalId || '' }) }
  for (const k of ['goals', 'coreScores', 'coreComments', 'leaderScores', 'leaderComments', 'formData', 'careerChecks', 'devPlan']) if (has(k)) ex[k] = copy(v[k])
  const next = reviewStateFrom({ ...ctx, existing: ex })
  return {
    ...next,
    ...(current.chosen ? { chosen: current.chosen } : {}),
    isLeader: current.isLeader,
    goals: has('goals') ? next.goals : current.goals,
    core: has('coreScores') ? next.core : current.core,
    lead: has('leaderScores') ? next.lead : current.lead,
    // Die Sonderaufstockung hängt nicht an den Zielen: Trägt die Fassung sie nicht, bleibt der Stand im Bogen
    formData: has('formData') ? { ...next.formData, ...keepTopUp(v.formData as Record<string, unknown>, current.formData) } : current.formData,
    careerChecks: has('careerChecks') ? next.careerChecks : current.careerChecks,
    devPlan: has('devPlan') ? next.devPlan : current.devPlan,
  }
}

/** Ziele einer Zielvereinbarung als Zeilen der Beurteilung. Gleichnamige, schon bewertete Ziele behalten Erreichung und Anmerkung. */
export function agreementGoalsAsRows(agreement: AppraisalDoc | null | undefined, current: Goal[], now = Date.now()): Goal[] {
  const byName = new Map(current.filter((g) => str(g.name).trim()).map((g) => [str(g.name).trim().toLowerCase(), g]))
  const list = (Array.isArray(agreement?.goals) ? agreement.goals : []) as Goal[]
  return list.filter((g) => g && str(g.name).trim()).map((g, idx) => {
    const prev = byName.get(str(g.name).trim().toLowerCase())
    return { id: now + idx, name: g.name, weight: Number(g.weight) || 0, achievement: prev ? prev.achievement || 0 : 0, comment: prev ? prev.comment || '' : '' }
  })
}

// ---------- Abschluss-Prüfung ----------

export interface CompletionCheck {
  /** Zielgewichte ergeben nicht 100 %: Abschließen ist gesperrt (Entwurf geht immer) */
  blockedTotal: number | null
  noGoals: boolean
  unnamedWeighted: number
  /** nur Beurteilung: benannte Ziele ohne Zielerreichung, und wie viele benannte Ziele es gibt */
  noAchievement: number
  named: number
  noDevelopment: boolean
  /** nur Beurteilung mit gemerkter Wahl (ratedLevels): Kompetenzen ohne gewählte Stufe. Nur ein Hinweis, sperrt nichts. */
  unrated?: number
}

export function completionCheck(kind: 'review' | 'goals', goals: Goal[], devItems: { measure?: unknown; name?: unknown }[] | null): CompletionCheck {
  const named = goals.filter((g) => str(g.name).trim())
  const weighted = goals.filter((g) => (parseFloat(String(g.weight)) || 0) > 0)
  const total = weighted.reduce((sum, g) => sum + (parseFloat(String(g.weight)) || 0), 0)
  return {
    blockedTotal: named.length > 0 && Math.abs(total - 100) > 0.5 ? total : null,
    noGoals: named.length === 0,
    unnamedWeighted: named.length > 0 ? weighted.filter((g) => !str(g.name).trim()).length : 0,
    noAchievement: kind === 'review' ? named.filter((g) => !(parseFloat(String(g.achievement)) > 0)).length : 0,
    named: named.length,
    noDevelopment: Array.isArray(devItems) && !devItems.some((d) => str(d.measure || d.name).trim()),
  }
}

// ---------- Speichern: Zusatzfelder und Termin-Abgleich ----------

/** Wem die Unterlage gehört, bleibt beim Überschreiben erhalten; sonst die Führungskraft aus dem Bogen, sonst wer speichert. */
export function withSaveMeta(doc: AppraisalDoc, stored: AppraisalDoc | null, user: { uid: string; email?: string | null }, now = new Date()): AppraisalDoc {
  const owner = str(stored?.userId) || str(doc.managerId) || user.uid
  return { ...doc, type: doc.type || 'review', userId: owner, managerId: doc.managerId || owner, lastEditedBy: user.email || user.uid, lastEditedAt: now.toISOString() }
}

/**
 * Sonderaufstockung P2: Speichert ein Konto, das nicht Führungskraft ist (HR, Mitbeurteilende), kommt das
 * Aufstockungs-Paar einer Beurteilung immer aus dem gespeicherten Stand (withTopUpOf). So schreiben weder „Fassung
 * zurückholen“ noch „Trotzdem speichern“ einen anderen Betrag, und das Protokoll meldet nichts. Fehlt das Paar dort, fehlt
 * es auch hier (merge lässt dann alles, wie es ist). Andere Unterlagen und eine Beurteilung ohne formData bleiben, wie sie sind.
 */
export function withStoredTopUp(doc: AppraisalDoc, stored: AppraisalDoc | null): AppraisalDoc {
  if ((doc.type || 'review') !== 'review' || !doc.formData || typeof doc.formData !== 'object') return doc
  return { ...doc, formData: withTopUpOf(doc.formData as Record<string, unknown>, stored?.formData as Record<string, unknown> | undefined) }
}

/**
 * Sonderaufstockung (Gesamtprüfung): Woher das Aufstockungs-Paar beim Speichern kommt. Speichert ein Konto ohne
 * Eingaberecht (fromStored), ist es der gespeicherte Stand. Ist die Unterlage inzwischen gelöscht (stored null), legt das
 * Speichern sie wie bisher neu an; das Paar kommt dann aus dem Stand beim Öffnen, so wie der Bogen es gezeigt hat (sonst
 * fehlte die Aufstockung in der neu angelegten Unterlage, und der Papierkorb überspringt sie, weil sie wieder existiert).
 * Bei einer neuen Unterlage (opened leer) gibt es keins. Für die Führungskraft mit Eingaberecht bleibt es der gespeicherte
 * Stand (nur für den Vergleich im Protokoll).
 * Inzwischen gelöscht G1: Der Rückfall auf `opened` greift nur noch ohne Schalter NEXT_PUBLIC_NW_GELOESCHT. Mit Schalter
 * legt saveDocument eine geöffnete, inzwischen gelöschte Unterlage nicht mehr an; für eine geöffnete Unterlage ist stored
 * dort beim Speichern nie null.
 */
export function topUpSource(stored: AppraisalDoc | null, opened: AppraisalDoc | null | undefined, fromStored: boolean): AppraisalDoc | null {
  return fromStored ? (stored ?? opened ?? null) : stored
}

/**
 * Gesprächsdatum des Bogens als Termin am Mitarbeiter-Eintrag: nur im laufenden Beurteilungsjahr, und nur wenn dort
 * kein von Hand gesetzter Termin steht oder das Datum im Bogen geändert wurde. Gibt den Termin zurück oder null.
 */
export function scheduleFromForm(doc: AppraisalDoc, stored: AppraisalDoc | null, member: MemberDoc | undefined, now = new Date()): string | null {
  const date = str((doc.formData as Record<string, unknown> | undefined)?.date)
  if (!date || !doc.employeeId) return null
  const before = stored ? str((stored.formData as Record<string, unknown> | undefined)?.date) : null
  const changed = stored ? (before || undefined) !== date : date !== today(now)
  const allowed = docCycle(doc) === currentCycleYear() && (!member || !member.scheduledAt || member.scheduledSource === 'form' || changed)
  if (!allowed) return null
  const d = new Date(date.includes('T') || date.includes(' ') ? date : date + 'T10:00:00')
  return isNaN(d.getTime()) ? null : d.toISOString()
}

/** Die letzte Beurteilung eines Mitarbeiters (Typ „review“, zuletzt angelegt), wie die bisherige Zielvereinbarung sie sucht. */
export function latestReview(docs: AppraisalDoc[]): AppraisalDoc | null {
  return docs.filter((a) => a.type === 'review').sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))[0] || null
}
export const measuresOf = (review: AppraisalDoc | null): DevMeasure[] => (Array.isArray(review?.devPlan) ? (review.devPlan as DevMeasure[]) : []).filter((d) => d && d.measure)
/** Maßnahmen als Entwicklungsziele übernehmen: leere Zeilen fallen weg, die neuen kommen dahinter. */
/** „Alle übernehmen“ (Entscheidung vom 20.12.2026): nur Maßnahmen, die noch nicht als Entwicklungsziel dastehen
 *  (gleicher Name, ohne Leerzeichen am Rand, ohne Groß/klein). Leere Maßnahmen fallen weg. */
export function missingMeasures(current: DevGoal[], measures: DevMeasure[]): DevMeasure[] {
  const key = (v: unknown) => String(v ?? '').trim().toLowerCase()
  const have = new Set(current.map((g) => key(g.name)).filter(Boolean))
  return measures.filter((d) => key(d.measure) && !have.has(key(d.measure)))
}
export function devGoalsFromMeasures(current: DevGoal[], measures: DevMeasure[], now = Date.now()): DevGoal[] {
  return [...current.filter((g) => g.name), ...measures.map((d, idx) => ({ id: now + idx, name: d.measure, target: '', deadline: d.deadline || '', category: 'skill' }))]
}

// Vergleich ohne Leerwerte (wie in der bisherigen App): Der Bogen ergänzt beim Öffnen leere Felder und Zeilen
// (''/false/0, leere Maßnahmen-Zeile, Zeilen-Nummern). Das ist keine inhaltliche Änderung.
function norm(v: unknown): unknown {
  if (v == null || v === '' || v === false || v === 0) return undefined
  if (typeof v === 'string') { const t = v.trim(); return t === '' ? undefined : /^-?\d+(\.\d+)?$/.test(t) ? Number(t) || undefined : t }
  if (Array.isArray(v)) {
    const arr = v.map(norm)
    if (arr.every((x) => x === undefined)) return undefined
    return v.some((x) => x && typeof x === 'object') ? arr.filter((x) => x !== undefined) : arr.map((x) => (x === undefined ? null : x)) // Reihenfolge von Häkchen zählt
  }
  if (typeof v === 'object') { const o: Record<string, unknown> = {}; Object.keys(v as object).sort().forEach((k) => { if (k === 'id') return; const n = norm((v as Record<string, unknown>)[k]); if (n !== undefined) o[k] = n }); return Object.keys(o).length ? o : undefined }
  return v
}
const same = (a: unknown, b: unknown) => JSON.stringify(norm(a) === undefined ? null : norm(a)) === JSON.stringify(norm(b) === undefined ? null : norm(b))
/** Hat sich der Inhalt einer Beurteilung geändert? (Ziele, Stufen, Begründungen, Texte, Karriere, Maßnahmen) */
export function reviewContentChanged(ex: AppraisalDoc, next: AppraisalDoc): boolean {
  return !same(ex.goals || [], next.goals) || !same(ex.coreScores || {}, next.coreScores) || !same(ex.coreComments || {}, next.coreComments) || !same(ex.leaderScores || {}, next.leaderScores)
    || !same(ex.leaderComments || {}, next.leaderComments) || !same(ex.formData || {}, next.formData) || !same(ex.careerChecks || null, next.careerChecks || null) || !same(ex.devPlan || null, next.devPlan || null)
}
/** Begründung: Leerzeichen bereinigt, mindestens 10 Zeichen; sonst null. */
export function cleanReason(input: string): string | null { const r = input.trim().replace(/\s+/g, ' '); return r.length < 10 ? null : r }
