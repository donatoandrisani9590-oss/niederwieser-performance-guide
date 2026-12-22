import { test } from 'node:test'
import assert from 'node:assert/strict'
import { completedBase, mergedDoc, pendingReason, recompletion, releaseUpdate } from './recompletion.ts'
import { reviewChanges, sharedHistoryOf } from './reviewChanges.ts'
import { buildReviewDoc, nextVersionHistory, reviewStateFrom, type FormContext } from './documents.ts'
import type { AppraisalDoc } from './placement.ts'

const NOW = new Date('2026-12-22T10:00:00.000Z')
const goals = [{ id: 1, name: 'Rüstzeiten senken', weight: 60, achievement: 80 }, { id: 2, name: 'Ausschuss', weight: 40, achievement: 100 }]
const member = { id: 'm1', name: 'Clara Beispiel', position: 'Einkauf', userId: 'uidA', email: 'clara@test.local' }
const ctxOf = (existing: AppraisalDoc | null): FormContext => ({ employee: member, period: 2026, appraisalId: 'r1', existing, managerId: 'uidA', managerName: 'Anna Leitung' })
// So, wie die App sie schreibt: einmal durch den Bogen
const first = ctxOf(null)
const done: AppraisalDoc = { ...buildReviewDoc(first, { ...reviewStateFrom(first, NOW), goals }, 'completed', NOW), userId: 'uidA' }
const raise = (doc: AppraisalDoc, status: 'completed' | 'draft' = 'completed') => { const c = ctxOf(doc), s = reviewStateFrom(c, NOW); return buildReviewDoc(c, { ...s, goals: s.goals.map((g, i) => (i === 0 ? { ...g, achievement: 95 } : g)) }, status, NOW) }
const same = (doc: AppraisalDoc) => { const c = ctxOf(doc); return buildReviewDoc(c, reviewStateFrom(c, NOW), 'completed', NOW) }
const lead = { supervisor: true, email: true }
const released = (doc: AppraisalDoc): AppraisalDoc => ({ ...doc, sharedWithEmployee: true, sharedWithEmployeeAt: '2026-12-01T10:00:00.000Z', sharedSnapshot: { ...doc } })

test('Noch nie abgeschlossen: keine Frage', () => {
  const draft: AppraisalDoc = { ...done, status: 'draft' }
  assert.equal(completedBase(draft), null)
  assert.equal(recompletion(draft, raise(draft), lead), null)
})

test('Abgeschlossen und nicht freigegeben: Führungskraft entscheidet, Liste nennt nur die echte Änderung', () => {
  const r = recompletion(done, raise(done), lead)!
  assert.equal(r.mode, 'choose')
  assert.deepEqual(r.changes.map((c) => [c.area, c.field ?? '']), [['goal', 'achievement'], ['gps', '']])
  assert.deepEqual([r.changes[0].from, r.changes[0].to], ['80 %', '95 %'])
})

test('Freigegeben: informieren; ohne E-Mail oder als Mitbeurteilende nur vermerken', () => {
  assert.equal(recompletion(released(done), raise(done), lead)!.mode, 'inform')
  assert.equal(recompletion(done, raise(done), { supervisor: true, email: false })!.mode, 'note')
  const co = recompletion(released(done), raise(done), { supervisor: false, email: true })!
  assert.deepEqual([co.mode, co.shared], ['note', true])
  // „freigegeben“ ohne Lese-Fassung sieht der Mitarbeiter nicht: wie nicht freigegeben
  assert.equal(recompletion({ ...done, sharedWithEmployee: true }, raise(done), lead)!.mode, 'choose')
})

test('Nichts geändert: keine Frage, auch bei alten Unterlagen ohne neuere Felder', () => {
  assert.equal(recompletion(done, same(done), lead), null)
  const old = JSON.parse(JSON.stringify(done)) as Record<string, unknown>
  for (const k of ['includeLeadership', 'careerChecks', 'devPlan', 'leaderScores', 'leaderComments', 'coreComments', 'managerName']) delete old[k]
  const fd = old.formData as Record<string, unknown>
  for (const k of ['manager', 'date', 'feedbackQ7', 'feedbackQ6', 'careerComment', 'wishesNextYear', 'plannedBonus']) delete fd[k]
  fd.development1 = 'Englisch' // kennt der neue Bogen nicht, bleibt beim Speichern stehen
  old.period = '2026'
  assert.deepEqual(reviewChanges(old, mergedDoc(old, same(old as AppraisalDoc))), [])
  assert.equal(recompletion(old as AppraisalDoc, same(old as AppraisalDoc), lead), null)
})

test('Zwischendurch Entwurf: verglichen wird mit der letzten abgeschlossenen Fassung, auch wenn sich nur Texte unterschieden', () => {
  // Der letzte Eintrag im Verlauf hat dieselben Werte; ohne „keep“ entstünde kein Eintrag für den abgeschlossenen Stand
  const before: AppraisalDoc = { ...done, versionHistory: [{ savedAt: 'a', savedStatus: 'draft', gpsScore: done.gpsScore, goals: done.goals, coreScores: done.coreScores }] }
  assert.equal(nextVersionHistory(before, NOW).length, 1)
  const c = ctxOf(before), s = reviewStateFrom(c, NOW)
  const draft = buildReviewDoc(c, { ...s, formData: { ...s.formData, strengths1: 'Neu' } }, 'draft', NOW, undefined, undefined, true)
  assert.deepEqual((draft.versionHistory as Record<string, unknown>[]).map((v) => v.savedStatus), ['completed', 'draft'])
  const r = recompletion({ ...before, ...draft }, same({ ...before, ...draft }), lead)!
  assert.deepEqual(r.changes.map((x) => [x.area, x.key, x.from, x.to]), [['text', 'strengths1', '', 'Neu']])
})

test('changeNote: Begründung der Führungskraft steht beim bisherigen Stand, nicht als HR-Änderung', () => {
  const c = ctxOf(done)
  const next = buildReviewDoc(c, reviewStateFrom(c, NOW), 'completed', NOW, { reason: 'Nachweis kam später', by: 'anna@test.local', byName: 'Anna Leitung', role: 'manager' })
  const [v] = next.versionHistory as Record<string, unknown>[]
  assert.deepEqual(v.changeNote, { reason: 'Nachweis kam später', by: 'anna@test.local', byName: 'Anna Leitung' })
  assert.deepEqual([v.savedStatus, 'changeReason' in v, 'changedByRole' in v], ['completed', false, false])
  const [hr] = nextVersionHistory(done, NOW, { reason: 'Korrektur durch HR', by: 'hr@test.local' }) as Record<string, unknown>[]
  assert.deepEqual([hr.changeReason, hr.changedBy, hr.changedByRole, 'changeNote' in hr], ['Korrektur durch HR', 'hr@test.local', 'hr', false])
})

const by = { email: 'anna@test.local', name: 'Anna Leitung' }
test('Erste Freigabe mit Änderung: ganze Beurteilung, Liste und Begründung, aber nicht die nie freigegebene alte Fassung', () => {
  const u = releaseUpdate(done, raise(done), 'first', member, by, ' Nachweis kam später ', NOW)!
  assert.deepEqual([u.sharedWithEmployee, u.sharedWithEmployeeAt, u.sharedWithEmployeeBy, u.sharedEmployeeEmail], [true, NOW.toISOString(), by.email, 'clara@test.local'])
  assert.equal('sharedChangedAt' in u, false)
  const snap = u.sharedSnapshot as AppraisalDoc
  assert.deepEqual([(snap.goals as { achievement: number }[])[0].achievement, snap.status, 'versionHistory' in snap, 'sharedHistory' in snap], [95, 'completed', false, false])
  const [e] = sharedHistoryOf(u)
  assert.deepEqual([e.reason, e.byName, e.prevAt, Object.keys(e.prev).length, e.changes.length], ['Nachweis kam später', 'Anna Leitung', '', 0, 2])
})

test('Erneute Freigabe: wie „Änderung freigeben“; inzwischen zurückgenommen wird nicht heimlich wieder freigegeben', () => {
  const u = releaseUpdate(released(done), raise(done), 'inform', member, by, 'Nachweis kam später', NOW)!
  assert.equal(u.sharedChangedAt, NOW.toISOString())
  assert.equal('sharedWithEmployeeAt' in u, false)
  assert.equal(sharedHistoryOf(u)[0].prevAt, '2026-12-01T10:00:00.000Z')
  assert.equal(releaseUpdate({ ...released(done), sharedWithEmployee: false }, raise(done), 'inform', member, by, 'Nachweis kam später', NOW), null)
  // inzwischen schon freigegeben: aus der ersten Freigabe wird eine erneute, die bisherige Fassung bleibt lesbar
  const late = releaseUpdate(released(done), raise(done), 'first', member, by, 'Nachweis kam später', NOW)!
  assert.equal(Object.keys(sharedHistoryOf(late)[0].prev).length > 0, true)
  assert.equal(releaseUpdate(done, raise(done), 'first', { ...member, email: '' }, by, 'Nachweis kam später', NOW), null)
})

test('pendingReason: Begründung einer Änderung seit der letzten Freigabe', () => {
  const doc = { ...released(done), versionHistory: [{ savedAt: '2026-12-20T10:00:00.000Z', savedStatus: 'completed', changeNote: { reason: 'Grund von Bernd', by: 'b@test.local' } }] }
  assert.equal(pendingReason(doc), 'Grund von Bernd')
  assert.equal(pendingReason({ ...doc, sharedChangedAt: '2026-12-21T10:00:00.000Z' }), '')
  // Was HR schreibt, ist nicht für den Mitarbeiter bestimmt (steht so im Fenster der HR-Änderung)
  assert.equal(pendingReason({ ...doc, versionHistory: [{ savedAt: '2026-12-20T10:00:00.000Z', changeReason: 'intern', changedByRole: 'hr' }] }), '')
})

test('mergedDoc: wie merge in der Datenbank, Listen ersetzt, unbekannte Felder bleiben', () => {
  assert.deepEqual(mergedDoc({ a: 1, m: { x: 1, y: 2 }, l: [1, 2] }, { m: { y: 3 }, l: [9] }), { a: 1, m: { x: 1, y: 3 }, l: [9] })
})
