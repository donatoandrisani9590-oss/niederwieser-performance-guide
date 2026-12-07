import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gpsText } from './gpsText.ts'

test('GPS immer mit genau zwei Nachkommastellen, auch bei glatten Werten', () => {
  assert.equal(gpsText(3.9, 'de-DE'), '3,90')
  assert.equal(gpsText(3.75, 'de-DE'), '3,75')
  assert.equal(gpsText(4, 'de-DE'), '4,00')
  assert.equal(gpsText(1, 'de-DE'), '1,00')
})

test('Zahlenformat der Sprache: de und it mit Komma, en mit Punkt', () => {
  assert.equal(gpsText(3.4, 'it-IT'), '3,40')
  assert.equal(gpsText(3.4, 'en-GB'), '3.40')
  assert.equal(gpsText(3.75, 'en-GB'), '3.75')
})

test('Mehr als zwei Stellen werden nur für die Anzeige gerundet; Durchschnitte wie im Team (3,9 und 3,8)', () => {
  assert.equal(gpsText((3.9 + 3.8) / 2, 'de-DE'), '3,85')
  assert.equal(gpsText(3.854, 'de-DE'), '3,85')
  assert.equal(gpsText(3.856, 'de-DE'), '3,86')
  assert.equal(gpsText(3.856, 'en-GB'), '3.86')
})
