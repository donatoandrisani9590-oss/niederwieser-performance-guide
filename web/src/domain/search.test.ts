import { test } from 'node:test'
import assert from 'node:assert/strict'
import { searchItems, type SearchItem } from './search.ts'

const items: SearchItem[] = [
  { kind: 'page', label: 'Mein Team', hint: 'Stand je Mitarbeiter', href: '/team' },
  { kind: 'page', label: 'Kalibrierung', hint: 'Vergleich im Team', href: '/team/kalibrierung' },
  { kind: 'person', label: 'Clara Beispiel', hint: 'Sachbearbeiterin Einkauf', href: '/team/akte?m=1' },
  { kind: 'person', label: 'Jérôme Teamleiter', hint: 'Produktion', href: '/team/akte?m=2' },
  { kind: 'term', label: 'Kalibrierung', hint: 'Abgleich der Maßstäbe', href: '/wissen/glossar?q=Kalibrierung' },
  { kind: 'term', label: 'GPS: Global Performance Score', hint: 'Gesamtwert', href: '/wissen/glossar?q=GPS' },
]
const hrefs = (q: string, max?: number) => searchItems(items, q, max).map((i) => i.href)

test('Suche: ohne Eingabe die Seiten; Beginn vor Wortbeginn vor Mitte vor Zusatz; Seiten vor Personen vor Begriffen', () => {
  assert.deepEqual(hrefs(''), ['/team', '/team/kalibrierung'])
  assert.deepEqual(hrefs('kal'), ['/team/kalibrierung', '/wissen/glossar?q=Kalibrierung'])
  assert.deepEqual(hrefs('team'), ['/team', '/team/akte?m=2', '/team/kalibrierung']) // Wortbeginn (2×), dann Zusatz
  assert.deepEqual(hrefs('jerome'), ['/team/akte?m=2']) // ohne Akzente
  assert.deepEqual(hrefs('einkauf'), ['/team/akte?m=1'])
  assert.deepEqual(hrefs('score'), ['/wissen/glossar?q=GPS'])
  assert.deepEqual(hrefs('xyz'), [])
  assert.equal(hrefs('a', 2).length, 2)
})
