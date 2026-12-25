import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EDGE_TOLERANCE, scrollEdges } from '../ui/components/scrollEdges.ts'

// U18b: Kantenhinweis an seitlich rollenden Tabellen. Werte wie aus dem Rollbereich: scrollLeft, scrollWidth, clientWidth.
// Die Tabelle ist 1000 px breit, sichtbar sind 400 px; ganz rechts steht scrollLeft also bei 600.

test('Tabelle passt in die Breite: kein Hinweis, auf keiner Seite', () => {
  assert.deepEqual(scrollEdges(0, 400, 400), { start: false, end: false })
  assert.deepEqual(scrollEdges(0, 300, 400), { start: false, end: false }) // schmaler als die Hülle
  assert.deepEqual(scrollEdges(0, 401, 400), { start: false, end: false }) // 1 px Rest liegt in der Toleranz
})

test('Ganz links: rechts ist etwas verborgen, links nicht', () => {
  assert.deepEqual(scrollEdges(0, 1000, 400), { start: false, end: true })
})

test('Ganz rechts: links ist etwas verborgen, rechts nicht', () => {
  assert.deepEqual(scrollEdges(600, 1000, 400), { start: true, end: false })
})

test('In der Mitte: auf beiden Seiten verborgen', () => {
  assert.deepEqual(scrollEdges(300, 1000, 400), { start: true, end: true })
})

test('Toleranz 1 px: Bruchteile am Rand (Zoom) gelten noch als „am Rand“', () => {
  assert.equal(EDGE_TOLERANCE, 1)
  assert.deepEqual(scrollEdges(0.5, 1000, 400), { start: false, end: true })
  assert.deepEqual(scrollEdges(1, 1000, 400), { start: false, end: true })
  assert.deepEqual(scrollEdges(1.5, 1000, 400), { start: true, end: true })
  assert.deepEqual(scrollEdges(599.5, 1000, 400), { start: true, end: false })
  assert.deepEqual(scrollEdges(599, 1000, 400), { start: true, end: false })
  assert.deepEqual(scrollEdges(598.5, 1000, 400), { start: true, end: true })
})

test('Eigene Toleranz', () => {
  assert.deepEqual(scrollEdges(3, 1000, 400, 4), { start: false, end: true })
  assert.deepEqual(scrollEdges(597, 1000, 400, 4), { start: true, end: false })
  assert.deepEqual(scrollEdges(3, 1000, 400, 0), { start: true, end: true })
})
