import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { MemberDoc } from './placement.ts'
import { columnsReady, compareList, decodeList, guessColumns, listRows, parseList } from './personnelList.ts'

const read = (text: string) => { const t = parseList(text); return listRows(t, guessColumns(t[0].cells)) }
const anna = { uid: 'uA', email: 'anna@x.test', name: 'Anna Leitung' }, bernd = { uid: 'uB', email: 'bernd@x.test', name: 'Bernd Leitung' }
const m = (id: string, name: string, email: string, userId = 'uA'): MemberDoc => ({ id, name, email, userId })
const HEAD = 'Gesellschaft;Personalnummer;Name;E-Mail;E-Mail Vorgesetzter;Personalnummer Vorgesetzter\n'

test('Datei lesen: Zeichensätze, Trennzeichen, Anführungszeichen, leere Zeilen', () => {
  assert.equal(decodeList(new TextEncoder().encode('Müller')), 'Müller')
  assert.equal(decodeList(Uint8Array.from([0x4d, 0xfc, 0x6c, 0x6c, 0x65, 0x72])), 'Müller') // Excel, Windows-Zeichensatz
  assert.equal(decodeList(Uint8Array.from([0xff, 0xfe, 0x4d, 0x00, 0xfc, 0x00])).replace('\ufeff', ''), 'Mü')
  assert.deepEqual(parseList('\ufeffa;b,c\r\n"x;1";"sagt ""ja"""\r\n;\r\n\r\n y ;2').map((r) => r.cells), [['a', 'b,c'], ['x;1', 'sagt "ja"'], ['y', '2']])
  assert.deepEqual(parseList('a,b\n1,2').map((r) => [r.line, ...r.cells]), [[1, 'a', 'b'], [2, '1', '2']])
  assert.deepEqual(parseList('a\tb\n"zwei\nZeilen"\t2\n3\t4').map((r) => r.line), [1, 2, 4])
  assert.deepEqual(parseList(''), [])
})

test('Spalten erkennen: Deutsch, Italienisch, Englisch; ohne Vorgesetzten oder E-Mail reicht es nicht', () => {
  const g = (...h: string[]) => { const c = guessColumns(h); return Object.fromEntries(Object.entries(c).filter(([, i]) => i >= 0)) }
  assert.deepEqual(g('Gesellschaft', 'Personalnummer', 'Vorname', 'Nachname', 'E-Mail', 'Führungskraft', 'E-Mail Führungskraft'), { company: 0, personnelNo: 1, firstName: 2, name: 3, email: 4, managerName: 5, managerEmail: 6 })
  assert.deepEqual(g('Azienda', 'Matricola', 'Cognome', 'Nome', 'Email', 'Matricola responsabile', 'Responsabile'), { company: 0, personnelNo: 1, name: 2, firstName: 3, email: 4, managerNo: 5, managerName: 6 })
  assert.deepEqual(g('Company', 'Employee number', 'Employee name', 'Email', 'Manager email'), { company: 0, personnelNo: 1, name: 2, email: 3, managerEmail: 4 })
  assert.deepEqual(g('Nome', 'Email'), { name: 0, email: 1 })
  assert.equal(columnsReady(guessColumns(['Name', 'E-Mail'])), false)
  assert.equal(columnsReady(guessColumns(['Name', 'E-Mail Vorgesetzter'])), false)
  assert.equal(columnsReady(guessColumns(['E-Mail', 'Personalnummer Vorgesetzter'])), false) // Nummer ohne Nummern-Spalte hilft nicht
  assert.equal(columnsReady(guessColumns(['E-Mail', 'Personalnummer', 'Personalnummer Vorgesetzter'])), true)
})

test('Vergleich: gleich, neue Führungskraft (E-Mail oder Personalnummer), nicht in der App, nicht in der Liste', () => {
  const rows = read(HEAD + 'IT;1;Leitung Anna;ANNA@x.test;;\nIT;2;Leitung Bernd;bernd@x.test;anna@x.test;\nIT;3;Eins Eva;eva@x.test;anna@x.test;\nIT;4;Zwei Udo;udo@x.test;bernd@x.test;\nDE;2;Andere Zwei;zwei@x.test;;\nIT;5;Drei Pia;pia@x.test;;2\nIT;6;Neu Nina;nina@x.test;anna@x.test;')
  const r = compareList(rows, [m('e', 'Eva Eins', 'Eva@x.test'), m('u', 'Udo Zwei', 'udo@x.test'), m('p', 'Pia Drei', 'pia@x.test'), m('w', 'Willi Weg', 'weg@x.test')], [anna, bernd])
  assert.deepEqual(r.same.map((x) => x.id), ['e'])
  assert.deepEqual(r.changes.map((c) => [c.member.id, c.to.uid]), [['p', 'uB'], ['u', 'uB']]) // Nummer 2 gibt es auch in DE: es gilt dieselbe Gesellschaft
  assert.deepEqual(r.notInApp.map((x) => x.email), ['zwei@x.test', 'anna@x.test', 'bernd@x.test', 'nina@x.test'])
  assert.deepEqual(r.notInList.map((x) => x.id), ['w'])
  assert.deepEqual(r.checks, [])
})

test('Nur eindeutige Fälle lassen sich übernehmen, alles andere steht unter „Bitte prüfen“ mit Grund', () => {
  const one = (line: string, members: MemberDoc[], accounts = [anna, bernd]) => { const r = compareList(read(HEAD + line), members, accounts); return [r.changes.length, ...r.checks.map((c) => c.problem)] }
  const eva = [m('e', 'Eva Eins', 'eva@x.test')]
  assert.deepEqual(one('IT;3;Eins Eva;eva@x.test;;', eva), [0, 'noManager'])
  assert.deepEqual(one('IT;3;Eins Eva;eva@x.test;;99', eva), [0, 'managerUnknown'])
  assert.deepEqual(one('IT;3;Eins Eva;eva@x.test;kein-konto@x.test;', eva), [0, 'managerNoAccount'])
  assert.deepEqual(one('IT;3;Eins Eva;eva@x.test;eva@x.test;', eva), [0, 'ownManager'])
  assert.deepEqual(one('IT;3;Eins Eva;eva@x.test;bernd@x.test;', eva, [anna, bernd, { ...bernd, uid: 'uB2' }]), [0, 'managerDouble'])
  assert.deepEqual(one('IT;3;Eins Eva;eva@x.test;bernd@x.test;', [...eva, m('e2', 'Eva Eins', 'eva@x.test')]), [0, 'double'])
  assert.deepEqual(one('IT;3;Eins Eva;eva@x.test;anna@x.test;\nDE;8;Eins Eva;eva@x.test;bernd@x.test;', eva), [0, 'twice'])
  assert.deepEqual(one('IT;3;Eins Eva;eva@x.test;bernd@x.test;\nDE;8;Eins Eva;eva@x.test;bernd@x.test;', eva), [1]) // zweimal dieselbe Angabe
})

test('Gleicher Name ist nur ein Hinweis: nie eine Zuordnung; Adresse nur ergänzen, wo noch keine steht', () => {
  const rows = read(HEAD + 'IT;3;Eins Eva;eva@x.test;bernd@x.test;')
  const none = compareList(rows, [m('e', 'Eva Eins', '')], [anna, bernd])
  assert.deepEqual([none.changes.length, none.checks[0].problem, none.checks[0].address, none.notInList.length], [0, 'sameName', 'eva@x.test', 0])
  const other = compareList(rows, [m('e', 'Eva Eins', 'e.alt@x.test')], [anna, bernd])
  assert.deepEqual([other.changes.length, other.checks[0].problem, other.checks[0].address], [0, 'sameNameMail', undefined])
  const two = compareList(rows, [m('e', 'Eva Eins', ''), m('e2', 'Eva Eins', '')], [anna, bernd])
  assert.deepEqual([two.changes.length, two.checks[0].problem, two.checks[0].member, two.checks[0].address], [0, 'sameName', null, undefined])
  // Steht die Adresse des Namensvetters selbst in der Liste, ist es eine andere Person
  const both = compareList(read(HEAD + 'IT;3;Eins Eva;eva@x.test;bernd@x.test;\nIT;4;Eins Eva;e2@x.test;anna@x.test;'), [m('e2', 'Eva Eins', 'e2@x.test')], [anna, bernd])
  assert.deepEqual([both.same.length, both.checks.length, both.notInApp.length], [1, 0, 1])
})
