import { test } from 'node:test'
import assert from 'node:assert/strict'
import { listState } from './listView.ts'

test('Liste mit Zeilen: immer rows, egal ob gefiltert', () => {
  assert.equal(listState(3, 3, false), 'rows')
  assert.equal(listState(1, 3, true), 'rows')
})

test('Kein Treffer bei aktiver Suche oder Auswahl: Ausweg nur, wenn es ohne Filter Zeilen gibt', () => {
  assert.equal(listState(0, 3, true), 'nomatch')
  // Die Liste ist schon ohne Filter leer: Zurücksetzen brächte nichts zurück, also kein Knopf
  assert.equal(listState(0, 0, true), 'none')
})

test('Leere Liste ohne Filter: none', () => {
  assert.equal(listState(0, 0, false), 'none')
  // Ohne Filter und trotzdem leer (sollte nicht vorkommen): kein Knopf, der nichts bewirkt
  assert.equal(listState(0, 3, false), 'none')
})
