process.env.TZ = 'Europe/Rome'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { AppraisalDoc } from './placement.ts'
import { calibration, peerMatches, sortRows, type CalibrationRow } from './calibration.ts'

const r = (id: string, name: string, gps: number, extra: Record<string, unknown> = {}): AppraisalDoc =>
  ({ id, type: 'review', status: 'completed', period: '2026', createdAt: '2026-11-10T09:00:00.000Z', employeeName: name, gpsScore: gps, wieCoreScore: 3, coreScores: { fach: 3, komm: 3, prob: 3, adapt: 3, orga: 3 }, ...extra })

test('Kennzahlen, Verteilung und Hinweise nach den Regeln der bisherigen App', () => {
  const docs = [
    r('a', 'Anna', 4.6), r('b', 'Bernd', 4.5), r('c', 'Clara', 3.6, { coreScores: { fach: 5, komm: 1, prob: 4, adapt: 4, orga: 4 } }),
    r('d', 'David', 3.0, { wasScore: 3.5 }), r('e', 'Emil', 2.4, { coreScores: { fach: 1, komm: 1 } }),
    r('f', 'Entwurf', 0, { status: 'draft' }), r('g', 'Vorjahr', 5, { createdAt: '2026-01-20T09:00:00.000Z' }),
    { id: 's', type: 'self_assessment', status: 'completed', period: '2026', createdAt: '2026-11-10T09:00:00.000Z', gpsScore: 5 },
  ]
  const c = calibration(docs, '2026')
  assert.deepEqual(c.rows.map((x) => x.name), ['Anna', 'Bernd', 'Clara', 'David', 'Emil'])
  assert.deepEqual([c.stats.reviews, c.stats.completed, c.stats.drafts, c.stats.avgGps.toFixed(2), c.stats.avgWas.toFixed(2), c.stats.avgWie.toFixed(2)], [6, 5, 1, '3.62', '3.50', '3.00'])
  assert.equal(c.stats.stdDev.toFixed(2), '0.85')
  assert.deepEqual(c.distribution, [{ level: 1, count: 0 }, { level: 2, count: 1 }, { level: 3, count: 1 }, { level: 4, count: 2 }, { level: 5, count: 1 }])
  assert.deepEqual(c.warnings, [
    { kind: 'killer', name: 'Clara', gps: 3.6, competency: 'komm' }, // Emil: GPS 2,4 liegt nicht über 2,5
    { kind: 'distribution', percent: 40, top: 2, total: 5 },
    { kind: 'level1', name: 'Clara', gps: 3.6 },
  ])
  // unter fünf Beurteilungen: kein Verteilungs-Hinweis
  assert.deepEqual(calibration(docs.slice(0, 2), '2026').warnings, [])
  assert.deepEqual(calibration([], '2026').stats, { reviews: 0, completed: 0, drafts: 0, avgGps: 0, stdDev: 0, avgWas: 0, avgWie: 0 })
})

test('Peer-Learning: stärkste und schwächste Person je Kompetenz, die drei größten Abstände; Sortierung der Tabelle', () => {
  const row = (id: string, name: string, gps: number, scores: Record<string, number>, leader = false): CalibrationRow => ({ id, employeeId: id, name, gps, was: null, wie: 0, status: 'completed', leader, scores })
  const rows = [row('a', 'Anna', 4.2, { fach: 5, komm: 2, prob: 4, orga: 3 }), row('b', 'Ben', 3.1, { fach: 1, komm: 4, prob: 2, orga: 3 }), row('c', 'Cem', 3.6, { fach: 4, komm: 5, prob: 3, lead: 5 }, true)]
  const m = peerMatches(rows)
  assert.deepEqual(m.map((x) => [x.compId, x.mentor.name, x.mentee.name, x.diff]), [['fach', 'Anna', 'Ben', 4], ['komm', 'Cem', 'Anna', 3], ['prob', 'Anna', 'Ben', 2]])
  assert.deepEqual(peerMatches(rows.slice(0, 1)), [])
  assert.deepEqual(sortRows(rows, { by: 'name', dir: 'desc' }).map((r) => r.id), ['c', 'b', 'a'])
  assert.deepEqual(sortRows(rows, { by: 'gps', dir: 'asc' }).map((r) => r.id), ['b', 'c', 'a'])
  assert.deepEqual(sortRows(rows, { by: 'orga', dir: 'desc' }).map((r) => r.id), ['a', 'b', 'c']) // ohne Stufe ans Ende
})
