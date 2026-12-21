import assert from 'node:assert/strict'
import { test } from 'node:test'
import { matchSelfGoals, selfPercent } from './selfGoals.ts'

const self = [{ name: 'Kosten senken', achievement: 105 }, { name: ' Neue  Lieferanten ', achievement: '90' }, { name: 'Eigenes Ziel', achievement: 50 }]

test('ordnet über den Zielnamen zu, der Rest bleibt erhalten', () => {
  const { matched, rest } = matchSelfGoals([{ name: 'neue Lieferanten' }, { name: 'Kosten senken' }, { name: 'Nur Führungskraft' }], self)
  assert.deepEqual(matched.map((g) => g?.achievement), ['90', 105, undefined])
  assert.deepEqual(rest.map((g) => g.name), ['Eigenes Ziel'])
})

test('gleiche Namen folgen der Reihenfolge, leere Namen passen nie', () => {
  const two = [{ name: 'Umsatz', achievement: 80 }, { name: 'Umsatz', achievement: 120 }, { name: '', achievement: 10 }]
  const { matched, rest } = matchSelfGoals([{ name: 'Umsatz' }, { name: '' }, { name: 'Umsatz' }], two)
  assert.deepEqual(matched.map((g) => g?.achievement), [80, undefined, 120])
  assert.deepEqual(rest, [])
})

test('ohne Ziele in der Beurteilung bleibt alles im Rest, die Eingabe wird nicht verändert', () => {
  const copy = structuredClone(self)
  assert.equal(matchSelfGoals([], self).rest.length, 3)
  assert.deepEqual(self, copy)
  assert.deepEqual([selfPercent({ achievement: '90' }), selfPercent({}), selfPercent({ achievement: 'x' })], [90, 0, 0])
})
