import { test } from 'node:test'
import assert from 'node:assert/strict'
import { allowedPages, boldParts, pagesText, splitMarks } from './kiMarks.ts'

test('Zeilen für die App werden erkannt und stehen nie im sichtbaren Text', () => {
  const out = splitMarks('Öffne **Mein Team**.\n\n@@SEITE|/team@@\n@@WEITER|Wer fehlt noch?@@\n@@WEITER|Wie lade ich ein?@@\n@@TERMIN|David Muster|2027-01-14T10:30@@')
  assert.equal(out.clean, 'Öffne **Mein Team**.')
  assert.deepEqual(out.pages, ['/team'])
  assert.deepEqual(out.next, ['Wer fehlt noch?', 'Wie lade ich ein?'])
  assert.equal(out.termin?.name, 'David Muster')
  assert.equal(out.goal, null); assert.equal(out.tip, '')
})

test('Solange die Antwort läuft, bleibt auch eine halbe Zeile verborgen', () => {
  for (const part of ['Gern.\n@', 'Gern.\n@@SEI', 'Gern.\n@@WEITER|Wer fe', 'Gern.\n@@SEITE|/team@']) {
    const out = splitMarks(part)
    assert.equal(out.clean, 'Gern.', part)
    assert.deepEqual([out.pages, out.next, out.goal, out.tip], [[], [], null, ''])
  }
})

test('Text ohne solche Zeilen bleibt unverändert, auch mit Klammeraffe mitten im Satz', () => {
  assert.equal(splitMarks('Schreib an team@firma.de und frag nach.').clean, 'Schreib an team@firma.de und frag nach.')
})

test('Ziel und Tipp: einzeilig, das Ziel mit Messgröße; ohne Ziel kein Vorschlag', () => {
  assert.deepEqual(splitMarks('Lücke: Termin.\n@@ZIEL|Reklamationsquote bis 30.09.2027 senken|von 4 % auf ___ %@@').goal, { name: 'Reklamationsquote bis 30.09.2027 senken', target: 'von 4 % auf ___ %' })
  assert.deepEqual(splitMarks('@@ZIEL|Nur ein Ziel@@').goal, { name: 'Nur ein Ziel', target: '' })
  assert.equal(splitMarks('@@ZIEL| |x@@').goal, null)
  const w = splitMarks('Clara liefert pünktlich.\n@@TIPP|Welches Beispiel aus diesem Jahr passt dazu?@@')
  assert.equal(w.clean, 'Clara liefert pünktlich.'); assert.equal(w.tip, 'Welches Beispiel aus diesem Jahr passt dazu?')
})

test('Seiten: Verweise entstehen nur aus der eigenen Liste der Person', () => {
  const pages = [{ href: '/', label: 'Start' }, { href: '/team', label: 'Mein Team' }]
  assert.deepEqual(allowedPages(['/team', '/hr/benutzer', 'https://example.com', '/team?x=1'], pages), [{ href: '/team', label: 'Mein Team' }])
  assert.equal(pagesText(pages), 'Seiten für diese Person:\n/ = Start\n/team = Mein Team'); assert.equal(pagesText([]), '')
})

test('Fett: Stücke statt HTML, offene Sterne verschwinden', () => {
  assert.deepEqual(boldParts('Klick auf **Mein Team** und **Beurteilung**.'), [{ text: 'Klick auf ', bold: false }, { text: 'Mein Team', bold: true }, { text: ' und ', bold: false }, { text: 'Beurteilung', bold: true }, { text: '.', bold: false }])
  assert.deepEqual(boldParts('Klick auf **Mein'), [{ text: 'Klick auf Mein', bold: false }])
  assert.deepEqual(boldParts('<b>x</b>'), [{ text: '<b>x</b>', bold: false }])
})
