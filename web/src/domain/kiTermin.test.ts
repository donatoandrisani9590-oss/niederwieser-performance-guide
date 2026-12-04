import { test } from 'node:test'
import assert from 'node:assert/strict'
import { splitTermin, terminMember, todayLine } from './kiTermin.ts'

const team = [{ id: 'a', name: 'David Muster', position: 'Teamleiter' }, { id: 'b', name: 'Clara Beispiel', position: '' }, { id: 'c', name: 'David Probe', position: '' }]

test('Marke wird erkannt und aus dem sichtbaren Text genommen', () => {
  const out = splitTermin('Gern, unten bestätigen.\n@@TERMIN|David Muster|2027-01-14T10:30@@')
  assert.equal(out.clean, 'Gern, unten bestätigen.')
  assert.equal(out.termin?.name, 'David Muster')
  assert.deepEqual([out.termin?.at.getFullYear(), out.termin?.at.getMonth(), out.termin?.at.getDate(), out.termin?.at.getHours(), out.termin?.at.getMinutes()], [2027, 0, 14, 10, 30])
})

test('Halbe Marke (Antwort läuft noch) ist nicht zu sehen und löst nichts aus', () => {
  for (const part of ['Gern.\n@', 'Gern.\n@@TER', 'Gern.\n@@TERMIN|David Muster|2027-01']) {
    const out = splitTermin(part)
    assert.equal(out.clean, 'Gern.')
    assert.equal(out.termin, null)
  }
})

test('Ein Datum, das es nicht gibt, ergibt keinen Termin; Text ohne Marke bleibt unverändert', () => {
  assert.equal(splitTermin('x @@TERMIN|David Muster|2027-02-31T10:00@@').termin, null)
  assert.equal(splitTermin('x @@TERMIN|David Muster|2027-02-10T25:00@@').termin, null)
  assert.deepEqual(splitTermin('Nur Text.'), { clean: 'Nur Text.', termin: null })
})

test('Person: genauer Name oder eindeutiger Treffer, sonst niemand', () => {
  assert.equal(terminMember('david muster', team)?.id, 'a')
  assert.equal(terminMember('Clara', team)?.id, 'b')
  assert.equal(terminMember('David', team), null) // zwei Davids: nicht raten
  assert.equal(terminMember('Erika Fremd', team), null)
})

test('Heute-Zeile nennt Wochentag und Datum', () => {
  assert.equal(todayLine(new Date(2026, 11, 3, 8, 0)), 'Heute: Donnerstag, 2026-12-03')
})
