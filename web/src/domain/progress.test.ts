import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dueFollowUps, checkinUpdate, checkinsOf, goalMeasuresOf, goalRows, measureRows, measureStatusUpdate, measureUpdate, parseNumber, progressPct, suggestedAchievement } from './progress.ts'

const NOW = new Date('2026-06-15T10:00:00.000Z')
const who = { uid: 'u1', email: 'fk@x' }
const goals = { id: 'g', type: 'goals', status: 'completed', updatedAt: '2026-02-01', goals: [{ id: 101, name: 'Umsatz', weight: 60, target: '2 Mio' }, { id: 102, name: 'Ausschuss senken', weight: 40 }, { id: 103, name: '', weight: 0 }] }

test('Zahl aus Eingabe: Komma und Punkt, sonst null', () => {
  assert.deepEqual(['12,5', ' 12.5 ', '-3', '1 000', '', 'abc', '1,2,3', '1e5'].map(parseNumber), [12.5, 12.5, -3, 1000, null, null, null, null])
})
test('Fortschritt: steigende und sinkende Ziele, begrenzt auf 0 bis 200 %', () => {
  assert.equal(progressPct({ unit: '', start: 0, target: 200 }, 150), 75)
  assert.equal(progressPct({ unit: '%', start: 8, target: 4 }, 5), 75) // soll sinken
  assert.equal(progressPct({ unit: '', start: 100, target: 200 }, 50), 0)
  assert.equal(progressPct({ unit: '', start: 0, target: 10 }, 99), 200)
})
test('Ohne die neuen Felder: Ziele ohne Messgröße und ohne Stand, nichts erfunden', () => {
  const rows = goalRows(goals)
  assert.deepEqual(rows.map((r) => [r.id, r.name, r.weight, r.measure, r.last, r.pct]), [['101', 'Umsatz', 60, null, null, null], ['102', 'Ausschuss senken', 40, null, null, null]])
  assert.deepEqual(goalRows(null), [])
  assert.equal(suggestedAchievement(goals, 101), null)
})
test('Messgröße setzen und entfernen schreibt nur goalMeasures; die Unterlage selbst bleibt unberührt', () => {
  const before = JSON.stringify(goals)
  const a = measureUpdate(goals, '101', { unit: ' Mio ', start: 1, target: 2 })
  assert.deepEqual(a, { goalMeasures: { '101': { unit: 'Mio', start: 1, target: 2 } } })
  const b = measureUpdate({ ...goals, ...a }, '102', { unit: '%', start: 8, target: 4 })
  assert.deepEqual(Object.keys(b.goalMeasures), ['101', '102'])
  assert.deepEqual(measureUpdate({ ...goals, ...b }, '101', null), { goalMeasures: { '102': { unit: '%', start: 8, target: 4 } } })
  assert.equal(JSON.stringify(goals), before)
  // unbrauchbare Messgrößen (Start = Ziel, keine Zahl) gelten als nicht gesetzt
  assert.deepEqual(goalMeasuresOf({ id: 'x', goalMeasures: { a: { start: 1, target: 1 }, b: { start: 'x', target: 2 }, c: { start: 0, target: 5, unit: 'Stk' } } }), { c: { unit: 'Stk', start: 0, target: 5 } })
})
test('Zwischenstand: wird angehängt, frühere bleiben; neuester zuerst; Vorschlag aus dem letzten gemessenen Wert', () => {
  let doc: { id: string; [k: string]: unknown } = { ...goals, ...measureUpdate(goals, '101', { unit: 'Mio', start: 1, target: 2 }) }
  const first = checkinUpdate(doc, { goalId: '101', light: 'amber', value: 1.4, note: ' läuft an ' }, who, new Date('2026-04-01T08:00:00.000Z'))
  doc = { ...doc, ...first }
  const second = checkinUpdate(doc, { goalId: '101', light: 'green', value: 1.8, note: '' }, who, NOW)
  assert.deepEqual((second.goalCheckins as unknown[])[0], (first.goalCheckins as unknown[])[0]) // unverändert
  doc = { ...doc, ...second }
  doc = { ...doc, ...checkinUpdate(doc, { goalId: '102', light: 'red', value: null, note: 'Maschine steht' }, who, new Date('2026-06-20T08:00:00.000Z')) }
  assert.deepEqual(checkinsOf(doc).map((c) => [c.goalId, c.light, c.value, c.note]), [['102', 'red', undefined, 'Maschine steht'], ['101', 'green', 1.8, ''], ['101', 'amber', 1.4, 'läuft an']])
  const rows = goalRows(doc)
  assert.deepEqual([rows[0].last?.light, rows[0].pct, rows[0].history.length, rows[1].last?.light, rows[1].pct], ['green', 80, 2, 'red', null])
  assert.deepEqual(suggestedAchievement(doc, 101), { pct: 80, at: NOW.toISOString(), value: 1.8 })
  assert.equal(suggestedAchievement(doc, 102), null) // nicht messbar
  // kaputte Einträge werden übergangen
  assert.equal(checkinsOf({ id: 'x', goalCheckins: ['x', null, { goalId: 1, at: 'a', light: 'blau' }, { at: 'a', light: 'red' }] }).length, 0)
})
test('Entwicklungsmaßnahmen: ohne Eintrag offen; Status schreibt nur measureStatus; Wiedervorlage fällig ab dem Tag', () => {
  const review = { id: 'r', type: 'review', status: 'completed', devPlan: [{ id: 201, measure: 'Schulung', responsible: 'FK', deadline: '2026-09-30' }, { id: 202, measure: '' }, { id: 203, measure: 'Mentoring' }] }
  const before = JSON.stringify(review)
  assert.deepEqual(measureRows(review, NOW).map((m) => [m.key, m.measure, m.info.state, m.due]), [['201', 'Schulung', 'open', false], ['203', 'Mentoring', 'open', false]])
  const up = measureStatusUpdate(review, '201', { state: 'in_progress', followUp: '2026-06-15', note: ' angemeldet ' }, 'fk@x', NOW)
  assert.deepEqual(up, { measureStatus: { '201': { state: 'in_progress', followUp: '2026-06-15', note: 'angemeldet', at: NOW.toISOString(), by: 'fk@x' } } })
  const r2 = { ...review, ...up }
  assert.equal(measureRows(r2, new Date(2026, 5, 14))[0].due, false)
  assert.equal(measureRows(r2, new Date(2026, 5, 15))[0].due, true)
  const done = { ...r2, ...measureStatusUpdate(r2, '201', { state: 'done', followUp: '2026-06-15', note: '' }, 'fk@x', NOW) }
  assert.equal(measureRows(done, new Date(2026, 6, 1))[0].due, false)
  assert.equal((measureStatusUpdate(review, '203', { state: 'open', followUp: 'bald', note: '' }, 'fk@x', NOW).measureStatus['203'] as { followUp: string }).followUp, '')
  assert.equal(JSON.stringify(review), before)
})

test('Fällige Wiedervorlagen je Mitarbeiter: nur aus der letzten abgeschlossenen Beurteilung', () => {
  const plan = [{ id: 1, measure: 'Schulung' }, { id: 2, measure: 'Mentoring' }]
  const docs = [
    { id: 'alt', type: 'review', status: 'completed', employeeId: 'a', createdAt: '2025-11-01', devPlan: plan, measureStatus: { '1': { state: 'open', followUp: '2026-01-01' } } },
    { id: 'neu', type: 'review', status: 'completed', employeeId: 'a', createdAt: '2026-11-01', devPlan: plan, measureStatus: { '2': { state: 'in_progress', followUp: '2026-06-01' }, '1': { state: 'done', followUp: '2026-06-01' } } },
    { id: 'entwurf', type: 'review', status: 'draft', employeeId: 'b', createdAt: '2026-11-01', devPlan: plan, measureStatus: { '1': { state: 'open', followUp: '2026-01-01' } } },
  ]
  assert.deepEqual(dueFollowUps([{ id: 'a' }, { id: 'b' }], docs, NOW), [{ member: { id: 'a' }, measures: ['Mentoring'] }])
  assert.deepEqual(dueFollowUps([{ id: 'a' }], docs, new Date(2026, 4, 1)), [])
})

// Mit NW_SICHERUNG=<pfad>: alle echten Unterlagen durchlaufen. Die neuen Felder fehlen dort; nichts darf erfunden
// werden und jede Änderung darf nur das eine neue Feld betreffen. Ausgabe sind nur Zahlen.
const backup = process.env.NW_SICHERUNG
test('Sicherung: alte Unterlagen ohne die neuen Felder verhalten sich wie vorher', { skip: !backup || !existsSync(backup) ? 'NW_SICHERUNG nicht gesetzt' : false }, () => {
  const data = JSON.parse(readFileSync(backup as string, 'utf8')) as { teamAppraisals: Record<string, unknown>[] }
  let docs = 0, goals = 0, measures = 0
  for (const raw of data.teamAppraisals) {
    const d = { ...raw, id: String(raw.id || raw._id) }
    const before = JSON.stringify(d)
    const rows = goalRows(d), ms = measureRows(d, NOW)
    assert.equal(checkinsOf(d).length, 0)
    assert.deepEqual(goalMeasuresOf(d), {})
    assert.ok(rows.every((r) => r.measure === null && r.last === null && r.pct === null))
    assert.ok(ms.every((m) => m.info.state === 'open' && !m.due))
    assert.deepEqual(Object.keys(checkinUpdate(d, { goalId: '1', light: 'green', note: '' }, who, NOW)), ['goalCheckins'])
    assert.deepEqual(Object.keys(measureUpdate(d, '1', { unit: '', start: 0, target: 1 })), ['goalMeasures'])
    assert.deepEqual(Object.keys(measureStatusUpdate(d, '1', { state: 'done', followUp: '', note: '' }, 'x', NOW)), ['measureStatus'])
    assert.equal(JSON.stringify(d), before)
    docs++; goals += rows.length; measures += ms.length
  }
  console.log(`Sicherung: ${docs} Unterlagen, ${goals} benannte Ziele, ${measures} Maßnahmen; neue Felder vorhanden: 0`)
})
