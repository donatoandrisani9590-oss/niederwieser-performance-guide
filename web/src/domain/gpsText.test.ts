import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gpsShown, gpsText } from './gpsText.ts'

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

test('Angezeigte Zahl als Wert (N3): dieselbe Rundung wie der Text, in jeder Sprache', () => {
  assert.equal(gpsShown(3.8), 3.8)
  assert.equal(gpsShown(1.505), 1.51) // wie gpsText „1,51“, nicht toFixed „1,50“
  assert.equal(gpsShown(1.5049), 1.5)
  assert.equal(gpsShown(0.004), 0)
  assert.equal(gpsShown(1234.5), 1234.5) // ohne Tausender-Trennzeichen
  for (const n of [1.505, 2.675, 3.856, 4.5049, 0.0005]) {
    for (const loc of ['de-DE', 'it-IT', 'en-GB']) assert.equal(gpsShown(n), Number(gpsText(n, loc).replace(',', '.')), `bei ${n} (${loc})`)
  }
})
