import { test } from 'node:test'
import assert from 'node:assert/strict'
import { changedKeys, contributors, nextAuthors } from './authors.ts'
import type { ReviewState } from './documents.ts'

const state = (patch: Partial<ReviewState> = {}): ReviewState => ({
  formData: { employee: 'Clara', position: '', manager: '', date: '2026-11-20', strengths1: '', strengths2: '', careerComment: '', feedbackQ1: '', feedbackQ2: '', feedbackQ3: '', feedbackQ4: '', feedbackQ5: '', feedbackQ6: '', feedbackQ7: 0, plannedBonus: '' },
  goals: [{ id: 1, name: 'Ziel A', weight: 60, achievement: 0 }, { id: 2, name: 'Ziel B', weight: 40, achievement: 0 }],
  core: [{ id: 'fach', rating: 3, comment: '' }, { id: 'komm', rating: 3, comment: '' }], lead: [{ id: 'fuehr', rating: 3, comment: '' }], isLeader: false,
  careerChecks: [false, false], devPlan: [{ id: 1, measure: '', responsible: '', deadline: '' }], ...patch,
} as unknown as ReviewState)

test('nur wirklich geänderte Felder zählen; Leerwerte und Kopfdaten nicht', () => {
  const a = state()
  assert.deepEqual(changedKeys(a, state()), [])
  assert.deepEqual(changedKeys(a, state({ formData: { ...a.formData, strengths1: '  ', employee: 'Clara B.', date: '2026-12-01' } })), []) // Leerzeichen, Name, Datum
  assert.deepEqual(changedKeys(a, state({ formData: { ...a.formData, strengths1: 'Verhandelt gut' } })), ['fd:strengths1'])
  assert.deepEqual(changedKeys(a, state({ core: [{ id: 'fach', rating: 4, comment: 'Sehr sicher' }, { id: 'komm', rating: 3, comment: '' }] } as Partial<ReviewState>)), ['core:fach', 'coreNote:fach'])
  assert.deepEqual(changedKeys(a, state({ goals: [{ id: 1, name: 'Ziel A', weight: 60, achievement: 110 }, { id: 2, name: 'Ziel B', weight: 40, achievement: 0 }] } as Partial<ReviewState>)), ['goal:1'])
  assert.deepEqual(changedKeys(a, state({ careerChecks: [true, false], devPlan: [{ id: 9, measure: 'Schulung', responsible: 'HR', deadline: '' }] } as Partial<ReviewState>)), ['career', 'devPlan'])
  // Führungskompetenzen zählen erst mit dem Schalter
  assert.deepEqual(changedKeys(a, state({ lead: [{ id: 'fuehr', rating: 5, comment: '' }] } as Partial<ReviewState>)), [])
  assert.deepEqual(changedKeys(a, state({ isLeader: true })), ['lead:fuehr'])
})

test('Einträge: geänderte Felder gehören der speichernden Person, andere bleiben; Übersicht der Mitwirkenden', () => {
  const now = new Date('2026-12-02T08:00:00Z')
  const one = nextAuthors({}, ['fd:strengths1', 'core:fach'], { email: 'Anna@x.de', name: 'Anna Testleiterin' }, now)
  assert.deepEqual(one['fd:strengths1'], { by: 'anna@x.de', name: 'Anna Testleiterin', at: now.toISOString() })
  const two = nextAuthors(one, ['core:fach'], { email: 'bernd@x.de', name: '' }, new Date('2026-12-03T08:00:00Z'))
  assert.equal(two['fd:strengths1'].by, 'anna@x.de')
  assert.equal(two['core:fach'].by, 'bernd@x.de')
  assert.equal(two['core:fach'].name, 'bernd@x.de') // ohne Namen die Adresse
  assert.equal(nextAuthors(two, [], { email: 'c@x.de' }), two)
  assert.deepEqual(contributors(two).map((c) => [c.name, c.fields]), [['Anna Testleiterin', 1], ['bernd@x.de', 1]])
})
