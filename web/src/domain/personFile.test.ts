process.env.TZ = 'Europe/Rome'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileActor, personFile } from './personFile.ts'
import { currentCycleYear } from './placement.ts'

const cur = currentCycleYear(), prev = String(Number(cur) - 1), next = String(Number(cur) + 1)
const m = { id: 'a', name: 'Clara', userId: 'A' }
const d = (id: string, type: string, status: string, period: string, extra: Record<string, unknown> = {}) => ({ id, type, status, period, employeeId: 'a', userId: 'A', createdAt: `${period}-11-01T10:00:00.000Z`, updatedAt: `${period}-11-02T10:00:00.000Z`, ...extra })

test('Akte: je Jahr der Stand; fremde Unterlagen zählen nicht; laufendes Jahr immer dabei', () => {
  const docs = [
    d('r-prev', 'review', 'completed', prev, { gpsScore: 3.2, sharedWithEmployee: true, employeeAcknowledgedAt: '2026-01-10T08:00:00.000Z', devPlan: [{ id: 1, measure: 'Schulung' }], measureStatus: { '1': { state: 'open', followUp: '2020-01-01' } } }),
    d('s-prev', 'self_assessment', 'completed', prev),
    d('g-cur', 'goals', 'completed', cur, { goals: [{ id: 1, name: 'Umsatz', weight: 100 }], goalCheckins: [{ goalId: '1', at: '2026-06-01T08:00:00.000Z', light: 'amber', note: '' }] }),
    d('r-cur', 'review', 'draft', cur, { gpsScore: 3.9 }),
    d('g-next', 'goals', 'draft', next),
    { ...d('fremd', 'review', 'completed', cur, { gpsScore: 5 }), employeeId: 'b' },
  ]
  const file = personFile(m, docs)
  assert.deepEqual(file.map((y) => [y.year, y.self, y.review, y.goalsThis, y.goalsNext, y.gps, y.shared, y.followUpsDue]), [
    [cur, 'open', 'draft', 'done', 'draft', null, false, 0],
    [prev, 'done', 'done', 'open', 'done', 3.2, true, 1],
  ])
  assert.deepEqual(file[0].goals.map((g) => [g.name, g.last?.light]), [['Umsatz', 'amber']])
  assert.equal(file[1].acknowledgedAt, '2026-01-10T08:00:00.000Z')
  assert.deepEqual(personFile(m, []).map((y) => y.year), [cur])
})

// U21: Aktionen im Kopf der Akte nur für das Konto, das die Person selbst führt (wie in der Team-Liste)
test('Akte-Aktionen: eigenes Team ohne Teilen, geteilt mit Teilen, Eigentum geht vor; HR ohne eigenes Team-Verhältnis bekommt nichts', () => {
  const anna = { uid: 'A', email: 'anna@x.test' }, bernd = { uid: 'B', email: 'Bernd@X.test' }, hr = { uid: 'H', email: 'hr@x.test' }
  const clara = { userId: 'A' }, frieda = { userId: 'B', sharedWith: ['anna@x.test'] }, beide = { userId: 'A', sharedWith: ['anna@x.test'] }
  assert.deepEqual(fileActor(clara, anna), { shared: false })
  assert.deepEqual(fileActor(frieda, anna), { shared: true })
  // Eigentum geht vor: steht die eigene Adresse zusätzlich in sharedWith, bleibt es das eigene Team
  assert.deepEqual(fileActor(beide, anna), { shared: false })
  // Adresse ohne Rücksicht auf Groß- und Kleinschreibung
  assert.deepEqual(fileActor({ userId: 'A', sharedWith: ['bernd@x.test'] }, bernd), { shared: true })
  // HR in einem fremden Team, fremde Führungskraft, ohne Konto: kein Menü
  assert.equal(fileActor(clara, hr), null)
  assert.equal(fileActor(clara, bernd), null)
  assert.equal(fileActor(clara, null), null)
  assert.equal(fileActor({ userId: 'B', sharedWith: [''] }, { uid: 'C', email: '' }), null)
})
