import { test } from 'node:test'
import assert from 'node:assert/strict'
import { acknowledgedCurrent, canReshare, changeReasonOk, reshareUpdate, reviewChanges, sharedHistoryOf } from './reviewChanges.ts'

const base = {
  id: 'r1', type: 'review', status: 'completed', employeeId: 'm1', gpsScore: 3.1,
  goals: [{ name: 'Rüstzeiten senken', weight: 60, achievement: 80 }, { name: 'Ausschuss', weight: 40, achievement: 100 }],
  coreScores: { c1: 3 }, formData: { plannedBonus: '2000', strengths1: 'Zuverlässig', date: '2026-11-02' },
  lastEditedAt: '2026-11-02T10:00:00.000Z',
}

test('Zielerreichung erhöht: alt und neu je Ziel, Verwaltungsfelder zählen nicht', () => {
  const next = { ...base, goals: [{ ...base.goals[0], achievement: 95 }, base.goals[1]], gpsScore: 3.4, lastEditedAt: '2026-12-21T09:00:00.000Z' }
  assert.deepEqual(reviewChanges(base, next), [
    { area: 'goal', key: 'Rüstzeiten senken', field: 'achievement', from: '80 %', to: '95 %' },
    { area: 'gps', key: 'gpsScore', from: '3.10', to: '3.40' },
  ])
  assert.deepEqual(reviewChanges(base, { ...base, lastEditedAt: 'x', updatedAt: 'y', versionHistory: [1] }), [])
})

test('Kompetenzen, Texte, Bonus, Sonderaufstockung, Listen und Sonstiges', () => {
  const next = { ...base, coreScores: { c1: 4 }, formData: { ...base.formData, plannedBonus: '2500', strengths1: 'Sehr zuverlässig', bonusTopUp: 300, bonusTopUpReason: 'Großer Einsatz im Projekt' }, devGoals: [{ name: 'Englisch' }], neu: 1 }
  const c = reviewChanges(base, next)
  assert.deepEqual(c.map((x) => x.area), ['core', 'bonus', 'topUp', 'topUpReason', 'text', 'list', 'other'])
  assert.deepEqual(c[0], { area: 'core', key: 'c1', field: 'rating', from: '3', to: '4' })
  assert.deepEqual(c[4], { area: 'text', key: 'strengths1', from: 'Zuverlässig', to: 'Sehr zuverlässig' })
})

test('Erneut freigeben nur, wenn abgeschlossen, freigegeben und geändert', () => {
  const shared = { ...base, sharedWithEmployee: true, sharedWithEmployeeAt: '2026-11-03T00:00:00.000Z', sharedSnapshot: { ...base } }
  assert.equal(canReshare(shared), false)
  const changed = { ...shared, goals: [{ ...base.goals[0], achievement: 95 }, base.goals[1]] }
  assert.equal(canReshare(changed), true)
  assert.equal(canReshare({ ...changed, status: 'draft' }), false)
  assert.equal(canReshare({ ...changed, sharedWithEmployee: false }), false)
  assert.equal(canReshare({ ...changed, sharedSnapshot: undefined }), false)
})

test('reshareUpdate: neue Lese-Fassung, bisherige Fassung angehängt, erste Freigabe und Kenntnisnahme bleiben erhalten', () => {
  const doc = { ...base, goals: [{ ...base.goals[0], achievement: 95 }, base.goals[1]], sharedWithEmployee: true, sharedWithEmployeeAt: '2026-11-03T00:00:00.000Z', employeeAcknowledgedAt: '2026-11-05T00:00:00.000Z', sharedSnapshot: { ...base }, versionHistory: [{ old: 1 }] }
  const now = new Date('2026-12-21T10:00:00.000Z')
  const u = reshareUpdate(doc, 'fk@test.local', 'Anna Leitung', '  Nachweis kam nachträglich  ', now)
  assert.equal(u.sharedChangedAt, now.toISOString())
  assert.equal('sharedWithEmployeeAt' in u, false)
  assert.equal('employeeAcknowledgedAt' in u, false)
  const snap = u.sharedSnapshot as Record<string, unknown>
  assert.equal('versionHistory' in snap || 'sharedSnapshot' in snap || 'id' in snap, false)
  const h = sharedHistoryOf({ sharedHistory: u.sharedHistory })
  assert.equal(h.length, 1)
  assert.equal(h[0].reason, 'Nachweis kam nachträglich')
  assert.equal(h[0].prevAt, '2026-11-03T00:00:00.000Z')
  assert.equal(h[0].prevAcknowledgedAt, '2026-11-05T00:00:00.000Z')
  assert.deepEqual(h[0].changes, [{ area: 'goal', key: 'Rüstzeiten senken', field: 'achievement', from: '80 %', to: '95 %' }])
  // zweite Änderung: wird angehängt, die erste bleibt
  const again = reshareUpdate({ ...doc, ...u, goals: [{ ...base.goals[0], achievement: 100 }, base.goals[1]] }, 'fk@test.local', 'Anna Leitung', 'Noch ein Nachweis dazu', new Date('2026-12-22T10:00:00.000Z'))
  const h2 = sharedHistoryOf({ sharedHistory: again.sharedHistory })
  assert.equal(h2.length, 2)
  assert.equal(h2[1].prevAt, now.toISOString())
  assert.equal(h2[1].prevAcknowledgedAt, undefined)
})

test('Begründung und Kenntnisnahme der aktuellen Fassung', () => {
  assert.equal(changeReasonOk('zu kurz'), false)
  assert.equal(changeReasonOk('lang genug, passt'), true)
  assert.equal(acknowledgedCurrent({ sharedWithEmployeeAt: '2026-11-03', employeeAcknowledgedAt: '2026-11-05' }), true)
  assert.equal(acknowledgedCurrent({ sharedWithEmployeeAt: '2026-11-03', sharedChangedAt: '2026-12-21', employeeAcknowledgedAt: '2026-11-05' }), false)
})

test('Berechnete Teilwerte und Vorgabewerte des Bogens sind keine Änderung', () => {
  assert.deepEqual(reviewChanges({ ...base, wasScore: 88, wieCoreScore: 3, wieLeaderScore: 0 }, { ...base, wasScore: 97, wieCoreScore: 3.2, wieLeaderScore: 3 }), [])
  const filled = { ...base, coreScores: { c1: 3, c2: 3 }, leaderScores: { l1: 3 }, includeLeadership: false, careerChecks: [false, false], devPlan: [{ id: 201, measure: '', responsible: '', deadline: '' }],
    managerName: 'Anna Leitung', formData: { ...base.formData, manager: 'Anna Leitung', feedbackQ7: 0 } }
  assert.deepEqual(reviewChanges(base, filled), [])
  // Neue Position oder neuer Name in den Stammdaten: keine Änderung der Beurteilung
  assert.deepEqual(reviewChanges({ ...filled, position: 'Einkauf', employeeName: 'C. Beispiel' }, { ...filled, position: 'Leitung Einkauf', employeeName: 'Clara Beispiel', formData: { ...filled.formData, position: 'Leitung Einkauf' } }), [])
  // Ein geänderter Name, eine echte Bewertung und eine eingetragene Maßnahme zählen weiter
  assert.deepEqual(reviewChanges(filled, { ...filled, managerName: 'Bernd' }).map((c) => c.area), ['other'])
  assert.deepEqual(reviewChanges(base, { ...filled, coreScores: { c1: 3, c2: 4 }, devPlan: [{ id: 201, measure: 'Kurs', responsible: '', deadline: '' }] }).map((c) => c.area), ['core', 'list'])
  // Führungskompetenzen zählen, sobald die Führungsverantwortung eingeschaltet ist
  assert.deepEqual(reviewChanges({ ...filled, includeLeadership: true }, { ...filled, includeLeadership: true, leaderScores: { l1: 5 } }).map((c) => c.area), ['lead'])
})
