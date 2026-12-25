// Server-Teil der Glocke (Auftrag des Auftraggebers vom 07.12.2026). Neue Sammlungen, nur der Server liest und schreibt
// sie (keine Firestore-Regel nötig; ohne Regel bleiben sie für den Browser gesperrt):
// - notifications/<auto>: { to, kind, role, memberId, memberName, byEmail, byName, others, othersNames, at } beim Teilen und Beenden
// - notificationState/<Kennung>: { seenAt, email } = wann die Person die Glocke zuletzt geöffnet hat
// GET liefert die eigenen Mitteilungen und dazu Einträge, die aus vorhandenen Unterlagen abgeleitet werden (abgegebene
// Selbstreflexionen im eigenen Team, freigegebene eigene Beurteilung). An Unterlagen wird nichts geschrieben.
// POST { action: 'seen' } merkt den Besuch; POST { action: 'share_ended' | 'share_started', memberId, emails } meldet
// ein Teilen, das die App schon in sharedWith geschrieben hat (der Server prüft das nach, siehe noticeRules.ts).
import { changedReviewNotices, FIRST_VISIT_DAYS, mergeNotices, NOTICE_DAYS, reviewNotices, selfNotices, storedNotice, type Notice } from '@/domain/notices'
import { isHrAdmin } from '@/domain/roles'
import type { AppraisalDoc } from '@/domain/placement'
import { shareNoticeTargets, type ShareKind } from '@/server/noticeRules'
import { accountOf, addEntry, callerOf, mergeFields, queryDocs, readDoc, state } from '@/server/google'

const json = (status: number, body: Record<string, unknown>) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })
const DOC_FIELDS = ['employeeId', 'type', 'status', 'period', 'createdAt', 'updatedAt', 'submittedAt', 'formData.date', 'sharedWithEmployee', 'sharedWithEmployeeAt', 'sharedChangedAt', 'sharedChangedBy', 'sharedChangedByName']
const daysAgo = (n: number) => new Date(Date.now() - n * 864e5).toISOString()

async function docsOf(ids: string[]): Promise<AppraisalDoc[]> {
  const out: AppraisalDoc[] = []
  for (let i = 0; i < ids.length; i += 30) {
    const rows = await queryDocs('teamAppraisals', { field: 'employeeId', op: 'IN', value: ids.slice(i, i + 30) }, { limit: 2000, select: DOC_FIELDS })
    out.push(...rows.map((r) => ({ id: r.id, ...r.data }) as AppraisalDoc))
  }
  return out
}
const uniq = (rows: { id: string; data: Record<string, unknown> }[]) => [...new Map(rows.map((r) => [r.id, { id: r.id, name: r.data.name }])).values()]

export async function GET(request: Request) {
  const caller = await callerOf(request)
  if (!caller) return json(401, { code: 'nw/not-signed-in' })
  if (state() !== 'ready') return json(503, { code: 'nw/' + state() })
  try {
    const since = daysAgo(NOTICE_DAYS)
    const [stored, seen, owned, shared, account] = await Promise.all([
      caller.email ? queryDocs('notifications', { field: 'to', op: 'EQUAL', value: caller.email }, { limit: 300 }) : [],
      readDoc('notificationState/' + caller.uid),
      queryDocs('teamMembers', { field: 'userId', op: 'EQUAL', value: caller.uid }, { limit: 500, select: ['name'] }),
      caller.email ? queryDocs('teamMembers', { field: 'sharedWith', op: 'ARRAY_CONTAINS', value: caller.email }, { limit: 500, select: ['name'] }) : [],
      accountOf(caller.uid),
    ])
    const team = uniq([...owned, ...shared])
    const inTeam = new Set(team.map((m) => m.id))
    // Teilen-Mitteilungen über Personen, die nicht (mehr) im eigenen Team sind, bleiben lesbar, verlinken aber nicht
    const lists: Notice[][] = [stored.map((r) => storedNotice(r.id, r.data)).filter((n): n is Notice => !!n && n.at >= since).map((n) => (inTeam.has(n.memberId) ? n : { ...n, gone: true }))]
    if (team.length) lists.push(selfNotices(team, await docsOf(team.map((m) => m.id)), since))
    // Eigene Beurteilung nur mit bestätigter Adresse (wie „Mein Bereich“)
    if (account?.verified && caller.email) {
      const mine = uniq(await queryDocs('teamMembers', { field: 'email', op: 'EQUAL', value: caller.email }, { limit: 20, select: ['name'] }))
      if (mine.length) lists.push(reviewNotices(mine, await docsOf(mine.map((m) => m.id)), since))
    }
    // HR: nachträglich geänderte, erneut freigegebene Beurteilungen (Entscheidung vom 21.12.2026). Nur lesen; ohne das
    // neue Feld sharedChangedAt (Schalter aus) findet die Abfrage nichts.
    if (isHrAdmin(caller.email)) {
      const changed = await queryDocs('teamAppraisals', { field: 'sharedChangedAt', op: 'GREATER_THAN_OR_EQUAL', value: since }, { limit: 200, select: DOC_FIELDS })
      if (changed.length) {
        const ids = [...new Set(changed.map((r) => String(r.data.employeeId || '')).filter(Boolean))]
        const names = new Map((await Promise.all(ids.map(async (id) => [id, String((await readDoc('teamMembers/' + id))?.name || '')] as const))))
        lists.push(changedReviewNotices(changed.map((r) => ({ id: r.id, ...r.data }) as AppraisalDoc), names, since))
      }
    }
    const seenAt = typeof seen?.seenAt === 'string' && seen.seenAt ? seen.seenAt : daysAgo(FIRST_VISIT_DAYS)
    return json(200, { seenAt, items: mergeNotices(lists) })
  } catch (err) {
    console.error('Mitteilungen lesen fehlgeschlagen:', err)
    return json(502, { code: 'nw/failed' })
  }
}

export async function POST(request: Request) {
  const caller = await callerOf(request)
  if (!caller) return json(401, { code: 'nw/not-signed-in' })
  const body = await request.json().catch(() => null)
  const action = String(body?.action || '')
  if (state() !== 'ready') return json(503, { code: 'nw/' + state() })
  try {
    const now = new Date().toISOString()
    if (action === 'seen') {
      await mergeFields('notificationState/' + caller.uid, { seenAt: now, email: caller.email })
      return json(200, { ok: true, seenAt: now })
    }
    if (action !== 'share_ended' && action !== 'share_started') return json(400, { code: 'nw/bad-request' })
    const memberId = String(body?.memberId || '')
    if (!/^[\w-]{1,200}$/.test(memberId)) return json(400, { code: 'nw/bad-request' })
    const m = await readDoc('teamMembers/' + memberId)
    const member = m ? { userId: String(m.userId || ''), sharedWith: Array.isArray(m.sharedWith) ? m.sharedWith.map(String) : [] } : null
    let ownerEmail = m ? String(m.ownerEmail || '') : ''
    if (m && !ownerEmail && member?.userId) ownerEmail = (await accountOf(member.userId))?.email || ''
    const verdict = shareNoticeTargets(caller, member, ownerEmail, action as ShareKind, body?.emails)
    if (!verdict.ok) return json(verdict.status, { code: verdict.code })
    const me = await readDoc('registeredUsers/' + caller.uid)
    const byName = String(me?.fullName || '').trim().slice(0, 120)
    const emails = [...new Set((body.emails as unknown[]).map((e) => String(e).trim().toLowerCase()))]
    const memberName = String(m?.name || '').slice(0, 200)
    // Namen der Betroffenen aus den registrierten Konten (für „… mit Vorname Nachname“); ohne Konto bleibt die Adresse
    const names = await Promise.all(emails.map(async (e) => {
      const r = await queryDocs('registeredUsers', { field: 'email', op: 'EQUAL', value: e }, { limit: 1, select: ['fullName'] }).catch(() => [])
      return String(r[0]?.data.fullName || '').trim().slice(0, 120) || e
    }))
    for (const t of verdict.targets) await addEntry('notifications', { to: t.to, kind: action, role: t.role, memberId, memberName, byEmail: caller.email, byName, others: emails.join(', '), othersNames: names.join(', '), at: now })
    // Protokoll: HR schreibt seine Einträge schon in der App (member_shared_by_hr, member_unshared_by_hr)
    if (!isHrAdmin(caller.email)) {
      try { await addEntry('auditLog', { at: now, by: caller.email, byUid: caller.uid, action: action === 'share_ended' ? 'member_unshared' : 'member_shared', target: 'teamMembers/' + memberId, employeeId: memberId, memberName, emails: emails.join(', ') }) } catch (err) { console.warn('Protokoll nicht geschrieben:', err) }
    }
    return json(200, { ok: true, sent: verdict.targets.length })
  } catch (err) {
    console.error('Mitteilung fehlgeschlagen:', err)
    return json(502, { code: 'nw/failed' })
  }
}
