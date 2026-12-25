import { test } from 'node:test'
import assert from 'node:assert/strict'
import { filterEntries, goalsBoard } from './goalsBoard.ts'
import { accessFor } from './salary.ts'

const hr = accessFor('hr@x.com', [], true)!
const docs = [
  { id: 'g1', type: 'goals', status: 'completed', employeeId: 'm1', employeeName: 'Clara', period: '2026', goals: [{ id: 1, name: 'A', weight: '60', target: 'T' }, { id: 2, name: 'B', weight: 40, achievement: '110' }, { id: 3, name: '', weight: 50 }] },
  { id: 'g2', type: 'goals', status: 'draft', employeeId: 'm1', employeeName: 'Clara', period: '2027', goals: [{ title: 'C', weight: 0, measurable: 'M' }] },
  { id: 'g3', type: 'goals', employeeId: 'm2', formData: { employee: 'David', position: 'Planer', goals: [{ name: 'D', weight: 100, achievement: 90 }] }, period: '2026' },
  { id: 'r1', type: 'review', status: 'completed', employeeId: 'm1', period: '2026', goals: [{ name: 'zählt nicht', weight: 100 }] },
  { id: 'p1', type: 'goals_pdf', employeeId: 'm3', period: '2026' },
]

test('Kennzahlen: nur Zielvereinbarungen, nur Ziele mit Namen; Durchschnitte nur über gesetzte Werte', () => {
  const b = goalsBoard(docs, hr, 'all')
  assert.deepEqual(b.years, ['2027', '2026'])
  assert.deepEqual(b.kpis, { docs: 3, completed: 1, drafts: 2, goals: 4, avgWeight: 200 / 3, avgAchievement: 100 })
  assert.deepEqual(b.entries.map((e) => [e.id, e.employeeName, e.year, e.goals.length]), [['g2', 'Clara', '2027', 1], ['g1', 'Clara', '2026', 2], ['g3', 'David', '2026', 1]])
  assert.deepEqual(b.entries[0].goals[0], { id: 0, title: 'C', target: 'M', weight: 0, achievement: 0 })
  assert.equal(b.entries[2].position, 'Planer')
  assert.equal(goalsBoard([], hr, 'all').kpis.avgAchievement, null)
})

test('Jahr, Suche, Stand und der Blick einer eingeladenen Führungskraft', () => {
  assert.deepEqual(goalsBoard(docs, hr, '2026').entries.map((e) => e.id), ['g1', 'g3'])
  const fk = accessFor('fk@x.com', [{ email: 'fk@x.com', role: 'manager', teamMemberIds: ['m2'] }], false)!
  const b = goalsBoard(docs, fk, 'all')
  assert.deepEqual([b.entries.map((e) => e.id), b.years, b.kpis.docs], [['g3'], ['2026'], 1])
  const all = goalsBoard(docs, hr, 'all').entries
  assert.deepEqual(filterEntries(all, 'CLA', 'all').map((e) => e.id), ['g2', 'g1'])
  assert.deepEqual(filterEntries(all, '', 'completed').map((e) => e.id), ['g1'])
  assert.deepEqual(filterEntries(all, '', 'draft').map((e) => e.id), ['g2', 'g3'])
})
