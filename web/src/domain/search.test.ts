import { test } from 'node:test'
import assert from 'node:assert/strict'
import { countKinds, groupResults, matchRanges, prepare, rankAll, searchItems, type SearchItem } from './search.ts'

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

test('Suche: mehrere Wörter, Umlaute, Tippfehler, Suchwörter; Unterlagen einer Person als Sprungziel', () => {
  const more: SearchItem[] = [
    ...items,
    { kind: 'person', label: 'Jörg Müller', hint: 'Lager', href: '/team/akte?m=3' },
    { kind: 'action', label: 'Clara Beispiel · Beurteilung 2026', hint: 'Abgeschlossen', href: '/team/beurteilung?m=1&jahr=2026', keywords: 'bewertung gps' },
    { kind: 'action', label: 'Clara Beispiel · Zielvereinbarung 2027', hint: 'Offen', href: '/team/ziele?m=1&jahr=2027' },
    { kind: 'page', label: 'Gehaltsrunde', hint: '', href: '/gehalt', keywords: 'bonus erhöhung salary' },
  ]
  const h = (q: string) => searchItems(more, q, 10).map((i) => i.href)
  assert.deepEqual(h('clara'), ['/team/akte?m=1', '/team/beurteilung?m=1&jahr=2026', '/team/ziele?m=1&jahr=2027']) // Person zuerst, dann ihre Unterlagen
  assert.deepEqual(h('clara beurt'), ['/team/beurteilung?m=1&jahr=2026'])
  assert.deepEqual(h('beurteilung clara'), ['/team/beurteilung?m=1&jahr=2026']) // Reihenfolge der Wörter egal
  assert.deepEqual(h('clara 2027'), ['/team/ziele?m=1&jahr=2027'])
  assert.deepEqual(h('clara bewertung'), ['/team/beurteilung?m=1&jahr=2026']) // über ein Suchwort
  assert.deepEqual(h('mueller'), ['/team/akte?m=3'])
  assert.deepEqual(h('muller jorg'), ['/team/akte?m=3'])
  assert.deepEqual(h('beurteilng')[0], '/team/beurteilung?m=1&jahr=2026') // vertippt
  assert.deepEqual(h('calra'), ['/team/akte?m=1', '/team/beurteilung?m=1&jahr=2026', '/team/ziele?m=1&jahr=2027']) // Buchstaben vertauscht
  assert.deepEqual(h('bonus'), ['/gehalt'])
  assert.deepEqual(h('salary'), ['/gehalt'])
  assert.deepEqual(h('clara xyz'), [])
  assert.deepEqual(matchRanges('Jörg Müller', 'mull jo'), [[0, 2], [5, 9]])
  assert.deepEqual(matchRanges('Clara Beispiel · Beurteilung 2026', 'beurt clara'), [[0, 5], [17, 22]])
})

test('Suche: Markierung auch bei ae/oe/ue; Tippfehler erst ab fünf Buchstaben und nicht gegen Erklärtexte', () => {
  assert.deepEqual(matchRanges('Hans Mueller', 'mueller'), [[5, 12]])
  assert.deepEqual(matchRanges('Anna Bauer', 'bauer'), [[5, 10]])
  assert.deepEqual(matchRanges('Jörg Müller', 'mueller'), [[5, 11]])
  const list: SearchItem[] = [
    { kind: 'person', label: 'Hans Maier', hint: 'Lager', href: '/p1' },
    { kind: 'term', label: 'Kalibrierung', hint: 'Abgleich der Maßstäbe aus dem Haus', href: '/t1' },
  ]
  assert.deepEqual(searchItems(list, 'haus').map((i) => i.href), ['/t1']) // steht im Erklärtext; „Hans“ ist kein Treffer
  assert.deepEqual(searchItems(list, 'eder').map((i) => i.href), [])
  assert.deepEqual(searchItems(list, 'maire').map((i) => i.href), ['/p1'])
})

test('Suche: Füllwörter, Wortformen, Anfangsbuchstaben; Gruppen und Zählung je Art', () => {
  const list: SearchItem[] = [
    ...items,
    { kind: 'action', label: 'Clara Beispiel · Beurteilung 2026', hint: 'Abgeschlossen', href: '/b', keywords: 'bewertung gps' },
    { kind: 'action', label: 'Clara Beispiel · Zielvereinbarung 2027', hint: 'Offen', href: '/z', keywords: 'ziele goals obiettivi' },
    { kind: 'person', label: 'Carla Bauer', hint: 'Lager', href: '/team/akte?m=4' },
  ]
  const h = (q: string) => searchItems(list, q, 10).map((i) => i.href)
  assert.deepEqual(h('beurteilung von clara'), ['/b']) // „von“ zählt nicht
  assert.deepEqual(h('review for clara'), []) // „review“ steht nirgends: kein Treffer, auch wenn „for“ wegfällt
  assert.deepEqual(h('obiettivi di clara'), ['/z'])
  assert.deepEqual(h('beurteilungen clara'), ['/b']) // Mehrzahl
  assert.deepEqual(h('cb'), ['/team/akte?m=4', '/team/akte?m=1']) // Anfangsbuchstaben, nur Personen
  assert.deepEqual(h('jt'), ['/team/akte?m=2'])
  assert.deepEqual(h('von'), []) // ein Füllwort allein wird gesucht wie jedes Wort
  const ranked = rankAll(prepare(list), 'clara')
  assert.deepEqual(countKinds(ranked), { page: 0, person: 1, action: 2, term: 0 })
  assert.deepEqual(groupResults(ranked, 'all').map((g) => [g.kind, g.items.length]), [['person', 1], ['action', 2]])
  assert.deepEqual(groupResults(ranked, 'action').map((g) => [g.kind, g.items.length]), [['action', 2]])
  // die Gruppe mit dem besten Treffer zuerst
  assert.deepEqual(groupResults(rankAll(prepare(list), 'kal'), 'all').map((g) => g.kind), ['page', 'term'])
})
