import { test } from 'node:test'
import assert from 'node:assert/strict'
import { countKinds, groupResults, matchRanges, personActions, prepare, rankAll, searchItems, type ActionTexts, type SearchItem } from './search.ts'
import { personFile } from './personFile.ts'
import { currentCycleYear } from './placement.ts'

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

// U28: Eine begonnene Selbstreflexion heißt seit U26 „Begonnen“. Wer wie früher „entwurf“ (bozza, draft) tippt, findet sie weiter.
test('Suche: begonnene Selbstreflexion trifft „entwurf“, „bozza“, „draft“ und „begonnen“; abgeschickte oder fehlende nicht', () => {
  const cur = currentCycleYear()
  const texts: ActionTexts = {
    review: (y) => `Beurteilung ${y}`, self: (y) => `Selbstreflexion ${y}`, goals: (y) => `Zielvereinbarung ${y}`, progress: 'Zwischenstand',
    state: (c, kind) => (c === 'done' ? (kind === 'self' ? 'Eingereicht' : 'Abgeschlossen') : c === 'pdf' ? 'Als PDF' : c === 'draft' ? (kind === 'self' ? 'Begonnen' : 'Entwurf') : 'Offen'),
    gps: (n) => `GPS ${n}`, toFile: 'öffnet die Akte',
  }
  const doc = (id: string, employeeId: string, type: string, status: string) => ({ id, type, status, period: cur, employeeId, userId: 'A', createdAt: `${cur}-11-01T10:00:00.000Z`, updatedAt: `${cur}-11-02T10:00:00.000Z` })
  const people = [{ id: 'd', name: 'David Muster', userId: 'A' }, { id: 'c', name: 'Clara Beispiel', userId: 'A' }, { id: 'e', name: 'Emil Ohne', userId: 'A' }]
  const docs = [doc('s-d', 'd', 'self_assessment', 'draft'), doc('r-d', 'd', 'review', 'draft'), doc('s-c', 'c', 'self_assessment', 'completed')]
  // HR-Sicht: Die Ziele bleiben der Leser, auch für die begonnene Selbstreflexion (U30); die Sicht der Führungskraft prüft der Test darunter
  const list = people.flatMap((m) => personActions(m, personFile(m, docs), texts, cur, true))
  const h = (q: string) => searchItems(list, q, 20).map((i) => i.href)
  const selfD = `/team/selbst?m=d&jahr=${cur}`, selfC = `/team/selbst?m=c&jahr=${cur}`, reviewD = `/team/beurteilung?m=d&jahr=${cur}&id=r-d`
  // begonnen: die alte Eingabe in allen drei Sprachen und der neue Zusatz „Begonnen“
  assert.deepEqual(h('david entwurf'), [reviewD, selfD]) // die Beurteilung im Entwurf trifft wie bisher über ihren Zusatz
  assert.deepEqual(h('david bozza'), [selfD])
  assert.deepEqual(h('david draft'), [selfD])
  assert.deepEqual(h('david begonnen'), [selfD])
  assert.deepEqual(h('entwurf selbstreflexion david'), [selfD])
  // abgeschickt: keine Draft-Suchwörter, Suchwörter wie vorher
  assert.deepEqual(h('clara entwurf'), [])
  assert.deepEqual(h('clara draft'), [])
  assert.deepEqual(h('clara selbstreflexion'), [selfC])
  assert.equal(list.find((i) => i.href === selfC)?.keywords, 'selbsteinschätzung self autovalutazione')
  // fehlt die Selbstreflexion, gibt es keinen Eintrag dafür
  assert.equal(list.some((i) => i.href.startsWith('/team/selbst?m=e')), false)
  assert.deepEqual(h('emil entwurf'), [])
})

// U30: Den Inhalt einer begonnenen Selbstreflexion zeigt der Leser nur HR. Für alle anderen bleibt der Eintrag mit dem Stand
// „Begonnen“ und denselben Suchwörtern (U28), führt aber in die Akte statt in die Sperre. Abgeschickt: weiter der Leser.
test('Suche: begonnene Selbstreflexion führt die Führungskraft in die Akte, HR in den Leser; abgeschickte alle in den Leser', () => {
  const cur = currentCycleYear(), prev = String(Number(cur) - 1)
  const texts: ActionTexts = {
    review: (y) => `Beurteilung ${y}`, self: (y) => `Selbstreflexion ${y}`, goals: (y) => `Zielvereinbarung ${y}`, progress: 'Zwischenstand',
    state: (c, kind) => (c === 'done' ? (kind === 'self' ? 'Eingereicht' : 'Abgeschlossen') : c === 'pdf' ? 'Als PDF' : c === 'draft' ? (kind === 'self' ? 'Begonnen' : 'Entwurf') : 'Offen'),
    gps: (n) => `GPS ${n}`, toFile: 'öffnet die Akte',
  }
  const doc = (id: string, employeeId: string, type: string, status: string, year = cur) => ({ id, type, status, period: year, employeeId, userId: 'A', createdAt: `${year}-11-01T10:00:00.000Z`, updatedAt: `${year}-11-02T10:00:00.000Z` })
  const people = [{ id: 'd', name: 'David Muster', userId: 'A' }, { id: 'c', name: 'Clara Beispiel', userId: 'A' }]
  const docs = [doc('s-d', 'd', 'self_assessment', 'draft'), doc('s-c', 'c', 'self_assessment', 'completed'), doc('s-c2', 'c', 'self_assessment', 'submitted_self', prev)]
  const run = (hr: boolean) => people.flatMap((m) => personActions(m, personFile(m, docs), texts, cur, hr))
  const lead = run(false), hr = run(true)
  const selfOf = (list: SearchItem[], label: string) => list.filter((i) => i.label === label)
  // Führungskraft: Davids begonnene Selbstreflexion bleibt ein Eintrag mit „Begonnen“, das Ziel ist seine Akte
  // N4: Der Zusatz sagt, dass der Eintrag in die Akte führt
  assert.deepEqual(selfOf(lead, `David Muster · Selbstreflexion ${cur}`).map((i) => [i.href, i.hint]), [['/team/akte?m=d', 'Begonnen · öffnet die Akte']])
  assert.equal(lead.some((i) => i.href.startsWith('/team/selbst?m=d')), false)
  // die Suchwörter aus U28 bleiben und treffen weiter
  const hl = (q: string) => searchItems(lead, q, 20).filter((i) => i.label.includes('Selbstreflexion')).map((i) => i.href)
  for (const q of ['david entwurf', 'david bozza', 'david draft', 'david begonnen', 'entwurf selbstreflexion david']) assert.deepEqual(hl(q), ['/team/akte?m=d'], q)
  // abgeschickt (completed und submitted_self): auch für die Führungskraft der Leser
  assert.deepEqual(selfOf(lead, `Clara Beispiel · Selbstreflexion ${cur}`).map((i) => i.href), [`/team/selbst?m=c&jahr=${cur}`])
  assert.deepEqual(selfOf(lead, `Clara Beispiel · Selbstreflexion ${prev}`).map((i) => i.href), [`/team/selbst?m=c&jahr=${prev}`])
  // HR: auch die begonnene führt in den Leser (HR sieht dort den Zwischenstand)
  assert.deepEqual(selfOf(hr, `David Muster · Selbstreflexion ${cur}`).map((i) => [i.href, i.hint]), [[`/team/selbst?m=d&jahr=${cur}`, 'Begonnen']])
  // sonst ist alles gleich: dieselben Einträge mit denselben Bezeichnungen und Suchwörtern; nur Davids Zusatz nennt die Akte
  assert.deepEqual(lead.map((i) => [i.label, i.keywords]), hr.map((i) => [i.label, i.keywords]))
  assert.deepEqual(lead.filter((i) => i.hint !== hr.find((x) => x.label === i.label)?.hint).map((i) => i.label), [`David Muster · Selbstreflexion ${cur}`])
  // Zwei begonnene Selbstreflexionen in zwei Jahren führen beide in die Akte und bleiben beide stehen
  const two = personActions(people[0], personFile(people[0], [doc('s-d', 'd', 'self_assessment', 'draft'), doc('s-d0', 'd', 'self_assessment', 'draft', prev)]), texts, cur, false)
  assert.deepEqual(two.filter((i) => i.label.includes('Selbstreflexion')).map((i) => [i.label, i.href]), [[`David Muster · Selbstreflexion ${cur}`, '/team/akte?m=d'], [`David Muster · Selbstreflexion ${prev}`, '/team/akte?m=d']])
})

// U28: „Begonnen“ heißt auf Italienisch „Iniziata“, auf Englisch „Started“; beides trifft über den Zusatz der jeweiligen Sprache
test('Suche: begonnene Selbstreflexion trifft „iniziata“ (it) und „started“ (en) über den Zusatz', () => {
  const cur = currentCycleYear()
  const doc = (id: string, employeeId: string, type: string, status: string) => ({ id, type, status, period: cur, employeeId, userId: 'A', createdAt: `${cur}-11-01T10:00:00.000Z`, updatedAt: `${cur}-11-02T10:00:00.000Z` })
  const people = [{ id: 'd', name: 'David Muster', userId: 'A' }, { id: 'c', name: 'Clara Beispiel', userId: 'A' }]
  const docs = [doc('s-d', 'd', 'self_assessment', 'draft'), doc('s-c', 'c', 'self_assessment', 'completed')]
  for (const [lang, started, done, word] of [['it', 'Iniziata', 'Inviata', 'iniziata'], ['en', 'Started', 'Submitted', 'started']] as const) {
    const texts: ActionTexts = {
      review: (y) => `R ${y}`, self: (y) => `S ${y}`, goals: (y) => `G ${y}`, progress: 'P',
      state: (c, kind) => (c === 'done' ? (kind === 'self' ? done : 'X') : c === 'draft' ? (kind === 'self' ? started : 'Y') : 'Z'),
      gps: (n) => `GPS ${n}`, toFile: 'F',
    }
    const list = people.flatMap((m) => personActions(m, personFile(m, docs), texts, cur, true))
    const h = (q: string) => searchItems(list, q, 20).map((i) => i.href)
    assert.deepEqual(h(`david ${word}`), [`/team/selbst?m=d&jahr=${cur}`], lang)
    assert.deepEqual(h(`clara ${word}`), [], lang)
  }
})
