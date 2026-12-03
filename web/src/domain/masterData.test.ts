import { test } from 'node:test'
import assert from 'node:assert/strict'
import { masterUpdate, masterValid, parseLinesCsv, planReassign, undoTarget } from './masterData.ts'
import type { MemberDoc } from './placement.ts'
import type { Person } from './memberActions.ts'

const anna: Person = { uid: 'u-anna', email: 'anna@niederwiesergroup.com', name: 'Anna Testleiterin' }
const bernd: Person = { uid: 'u-bernd', email: 'bernd@niederwiesergroup.com', name: 'Bernd Testmann' }
const members = [
  { id: 'm1', name: 'Emil Probe', email: 'emil@niederwiesergroup.com', userId: 'u-anna', position: 'Planer' },
  { id: 'm2', name: 'Clara Beispiel', email: '', userId: 'u-anna', position: 'Technikerin' },
  { id: 'm3', name: 'Max Doppelt', userId: 'u-anna' }, { id: 'm4', name: 'max  doppelt', userId: 'u-bernd' },
] as MemberDoc[]
const ownerOf = (m: MemberDoc) => [anna, bernd].find((p) => p.uid === m.userId)!

test('Datei lesen: Semikolon, Komma, Tabulator, Anführungszeichen, Kopfzeile, Leerzeilen, BOM', () => {
  assert.deepEqual(parseLinesCsv('﻿Mitarbeiter;Führungskraft\r\nemil@niederwiesergroup.com;bernd@niederwiesergroup.com\r\n\r\n"Clara Beispiel" ; BERND@niederwiesergroup.com\n'), [
    { line: 2, employee: 'emil@niederwiesergroup.com', manager: 'bernd@niederwiesergroup.com' }, { line: 4, employee: 'Clara Beispiel', manager: 'BERND@niederwiesergroup.com' }])
  assert.deepEqual(parseLinesCsv('a@x.de,b@x.de\nc@x.de\td@x.de'), [{ line: 1, employee: 'a@x.de', manager: 'b@x.de' }, { line: 2, employee: 'c@x.de', manager: 'd@x.de' }])
  assert.deepEqual(parseLinesCsv(''), [])
})

test('Vorschau: ausgeführt wird nur, was eindeutig ist; Führungskraft ohne Konto wird nicht zugeordnet', () => {
  const plan = planReassign(parseLinesCsv([
    'emil@niederwiesergroup.com;bernd@niederwiesergroup.com', 'Clara Beispiel;anna@niederwiesergroup.com', 'Unbekannt;bernd@niederwiesergroup.com',
    'Max Doppelt;bernd@niederwiesergroup.com',
  ].join('\n')), members, [anna, bernd], ownerOf)
  assert.deepEqual(plan.map((p) => p.status), ['ok', 'same', 'noEmployee', 'ambiguous'])
  // dieselbe Person zweimal (einmal per Adresse, einmal per Name): keine der Zeilen wird ausgeführt
  const twice = planReassign(parseLinesCsv('emil@niederwiesergroup.com;bernd@niederwiesergroup.com\nEmil Probe;anna@niederwiesergroup.com\nClara Beispiel;bernd@niederwiesergroup.com'), members, [anna, bernd], ownerOf)
  assert.deepEqual(twice.map((p) => p.status), ['duplicate', 'duplicate', 'ok'])
  assert.deepEqual([plan[0].member?.id, plan[0].from?.uid, plan[0].to?.uid], ['m1', 'u-anna', 'u-bernd'])
  const two = planReassign([{ line: 1, employee: 'Clara Beispiel', manager: 'neu@niederwiesergroup.com' }, { line: 2, employee: 'Emil Probe', manager: 'kein-konto' }], members, [anna, bernd], ownerOf)
  assert.deepEqual(two.map((p) => p.status), ['noManager', 'badManager'])
})

test('Zurücknehmen: nur wenn der letzte Wechsel zum heutigen Besitzer führte und die frühere Führungskraft ein Konto hat', () => {
  const change = { at: '2026-12-01T10:00:00Z', fromUserId: 'u-anna', fromEmail: anna.email, fromName: anna.name, toUserId: 'u-bernd', toEmail: bernd.email, toName: bernd.name, by: 'hr', reason: '', keptAccess: false }
  assert.equal(undoTarget({ id: 'm1', userId: 'u-bernd', managerHistory: [change] } as MemberDoc, [anna, bernd])?.uid, 'u-anna')
  assert.equal(undoTarget({ id: 'm1', userId: 'u-bernd', managerHistory: [change] } as MemberDoc, [bernd]), null)
  assert.equal(undoTarget({ id: 'm1', userId: 'u-anna', managerHistory: [change] } as MemberDoc, [anna, bernd]), null)
  assert.equal(undoTarget({ id: 'm1', userId: 'u-anna' } as MemberDoc, [anna, bernd]), null)
})

test('Stammdaten: nur geänderte Felder, mit Vermerk; ohne Änderung wird nichts geschrieben', () => {
  const now = new Date('2026-12-03T08:00:00Z')
  assert.equal(masterUpdate(members[0], { email: ' EMIL@niederwiesergroup.com ', position: 'Planer', department: '' }, 'hr@x', now), null)
  assert.deepEqual(masterUpdate(members[0], { email: 'emil.probe@niederwiesergroup.com', position: 'Planer', department: 'Fertigung' }, 'hr@x', now), {
    update: { email: 'emil.probe@niederwiesergroup.com', department: 'Fertigung', masterChangedAt: '2026-12-03T08:00:00.000Z', masterChangedBy: 'hr@x' },
    changes: [{ field: 'email', from: 'emil@niederwiesergroup.com', to: 'emil.probe@niederwiesergroup.com' }, { field: 'department', from: '', to: 'Fertigung' }] })
  assert.deepEqual(Object.keys(masterUpdate(members[1], { email: '', position: 'Meisterin', department: '' }, 'hr@x', now)!.update), ['position', 'masterChangedAt', 'masterChangedBy'])
  assert.equal(masterValid({ email: 'x', position: 'P', department: '' }), false)
  assert.equal(masterValid({ email: '', position: ' ', department: '' }), false)
  assert.equal(masterValid({ email: '', position: 'P', department: '' }), true)
})
