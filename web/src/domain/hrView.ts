// HR-Übersicht: Stand je Führungskraft und die Liste aller Unterlagen eines Beurteilungsjahres.
// Baut auf memberStatus auf (dieselbe Zuordnung wie Team-Übersicht und bisherige App).
import { cycleYear, docCycle, docYear, isGoalDoc, memberStatus, type AppraisalDoc, type MemberDoc } from './placement.ts'

export interface RegisteredUser { uid?: string; id?: string; name?: string; fullName?: string; email?: string; [key: string]: unknown }
export interface ManagerRow { uid: string; name: string; n: number; self: number; review: number; goals: number; open: string[] }

const done = (d: AppraisalDoc | undefined) => !!d && (d.status === 'completed' || d.isPdfUpload === true || /_pdf$/.test(String(d.type || '')))

/** Je Führungskraft: Teamgröße, wie viele Selbstreflexionen, Beurteilungen und Zielvereinbarungen vorliegen. Wo am meisten offen ist, steht oben. */
export function managerRows(members: MemberDoc[], appraisals: AppraisalDoc[], users: RegisteredUser[], year: string, unassigned: string): ManagerRow[] {
  const groups = new Map<string, MemberDoc[]>()
  for (const m of members) { const k = String(m.userId || ''); groups.set(k, [...(groups.get(k) || []), m]) }
  // Name: zuerst das Konto, dann der Name aus einer ihrer Unterlagen, zuletzt die Adresse am Mitarbeiter-Eintrag
  const nameOf = (uid: string, ms: MemberDoc[]) => {
    const reg = users.find((u) => (u.uid || u.id) === uid)
    const a = appraisals.find((x) => x.userId === uid && x.managerName)
    return String((reg && (reg.name || reg.fullName)) || (a && a.managerName) || ms[0]?.ownerEmail || unassigned)
  }
  return [...groups.entries()].map(([uid, ms]) => {
    const st = ms.map((m) => ({ m, s: memberStatus(m, year, appraisals) }))
    return {
      uid, name: nameOf(uid, ms), n: ms.length,
      self: st.filter((x) => done(x.s.self)).length, review: st.filter((x) => done(x.s.review)).length, goals: st.filter((x) => done(x.s.goals)).length,
      open: st.filter((x) => !done(x.s.review)).map((x) => String(x.m.name || '')).filter(Boolean).sort((a, b) => a.localeCompare(b, 'de')),
    }
  }).sort((a, b) => a.review / a.n - b.review / b.n || a.name.localeCompare(b.name, 'de'))
}

export type DocKind = 'review' | 'goals' | 'self' | 'pdf'
export const docKind = (d: AppraisalDoc): DocKind => (d.isPdfUpload || /_pdf$/.test(String(d.type || '')) ? 'pdf' : isGoalDoc(d) ? 'goals' : /^self/.test(String(d.type || '')) ? 'self' : 'review')

export interface DocRow { doc: AppraisalDoc; kind: DocKind; employee: string; manager: string; year: string; gps: number | null }

/** Alle Unterlagen eines Beurteilungsjahres (Zielvereinbarungen stehen beim Jahr, in dem sie vereinbart werden). */
export function docRows(members: MemberDoc[], appraisals: AppraisalDoc[], managers: ManagerRow[], year: string): DocRow[] {
  const byId = new Map(members.map((m) => [m.id, m]))
  const managerOf = new Map(managers.map((r) => [r.uid, r.name]))
  return appraisals.filter((d) => docCycle(d) === year).map((d) => {
    const kind = docKind(d)
    const m = byId.get(String(d.employeeId || ''))
    const g = Number(kind === 'self' ? d.finalGPS : d.gpsScore)
    return {
      doc: d, kind, employee: String(d.employeeName || m?.name || ''), manager: String(managerOf.get(String(d.userId || m?.userId || '')) || d.managerName || ''),
      year: isGoalDoc(d) ? docYear(d) : year, gps: kind === 'review' && d.status === 'completed' && Number.isFinite(g) && g > 0 ? g : null,
    }
  }).sort((a, b) => a.employee.localeCompare(b.employee, 'de') || a.kind.localeCompare(b.kind))
}

/** Eine frühere Fassung einer Beurteilung (teamAppraisals.versionHistory, die neueste zuerst). */
export interface DocVersion { savedAt?: string; savedStatus?: string; gpsScore?: number; wasScore?: number; wieCoreScore?: number; wieLeaderScore?: number; goals?: Record<string, unknown>[]; coreScores?: Record<string, unknown>; coreComments?: Record<string, unknown>; leaderScores?: Record<string, unknown>; leaderComments?: Record<string, unknown>; formData?: Record<string, unknown>; changedBy?: string; changeReason?: string; [key: string]: unknown }
export const versionsOf = (d: AppraisalDoc): DocVersion[] => (Array.isArray(d.versionHistory) ? (d.versionHistory as DocVersion[]) : [])
/** Versionen-Übersicht: alle Beurteilungen (zuletzt geänderte zuerst) mit ihren früheren Fassungen; nur lesen. */
export function versionOverview(appraisals: AppraisalDoc[]) {
  const reviews = appraisals.filter((a) => a.type === 'review' || !a.type).sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')))
  return { reviews, withVersions: appraisals.filter((a) => versionsOf(a).length > 0).length, total: appraisals.reduce((sum, a) => sum + versionsOf(a).length, 0) }
}

/**
 * Sammel-Freigabe: abgeschlossene Beurteilungen eines Jahres. Entwürfe, bereits freigegebene und ausdrücklich
 * zurückgenommene Freigaben bleiben unberührt; ohne E-Mail-Adresse am Mitarbeiter ist keine Freigabe möglich.
 */
export function shareCandidates(appraisals: AppraisalDoc[], members: MemberDoc[], year: string) {
  const out = { ready: [] as { a: AppraisalDoc; m: MemberDoc }[], noEmail: 0, revoked: 0, shared: 0 }
  for (const a of appraisals) {
    if (a.type !== 'review' || a.status !== 'completed' || cycleYear(a) !== year) continue
    if (a.sharedWithEmployee === true) { out.shared++; continue }
    if (a.sharedRevokedAt) { out.revoked++; continue }
    const m = members.find((x) => x.id === a.employeeId)
    if (m && String(m.email || '').trim()) out.ready.push({ a, m }); else out.noEmail++
  }
  return out
}
