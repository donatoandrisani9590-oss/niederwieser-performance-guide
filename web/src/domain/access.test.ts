import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { accessMatches, accessRows, createdMark, emailTakenBy, invitedMark, suggestEmail, toCreate, toInvite } from './access.ts'

const src = readFileSync(fileURLToPath(new URL('../../../index.html', import.meta.url)), 'utf8')
const a = src.indexOf('        const nwSuggestEmail = (name) => {'), b = src.indexOf('\n        };', a)
const old = vm.runInNewContext(`(function () { const NW_ALLOWED_EMAIL_DOMAINS = ['niederwiesergroup.com']; ${src.slice(a, b + 11)} return nwSuggestEmail; })()`, {}) as (n: unknown) => string

test('Adress-Vorschlag: identisch mit der bisherigen App', () => {
  for (const n of ['Clara Beispiel', 'Müller, Jörg', 'Anna Maria von Österreich', 'José Núñez', 'Cher', '', '  ', 'Meier-Schmidt Uwe', 'Größe, ', 'D’Angelo Luca', 'a b', null, undefined, 'Ünal, Çağla Deniz']) assert.equal(suggestEmail(n), old(n), String(n))
  assert.equal(suggestEmail('Jörg Müller'), 'j.mueller@niederwiesergroup.com')
})

test('Stand je Mitarbeiter und Auswahl für die Sammel-Läufe', () => {
  const members = [
    { id: 'm1', name: 'Clara Beispiel', email: 'c.beispiel@niederwiesergroup.com' }, { id: 'm2', name: 'David Muster', email: '' },
    { id: 'm3', name: 'Emil Probe', email: 'geteilt@niederwiesergroup.com' }, { id: 'm4', name: 'Frieda Fremd', email: 'geteilt@niederwiesergroup.com' },
    { id: 'm5', name: 'Gast Extern', email: 'gast@example.com' }, { id: 'm6', name: 'Hans Konto', email: 'H.Konto@niederwiesergroup.com' },
    { id: 'm7', name: 'Ida Neu', email: 'i.neu@niederwiesergroup.com', accountExists: true, accountCreatedAt: '2026-11-01' }, { id: 'm8', name: 'Neu Ida', email: 'i.neu@niederwiesergroup.com' },
    { id: 'm9', name: 'Jan Geladen', email: 'j.geladen@niederwiesergroup.com', accountExists: true, accountCreatedAt: '2026-11-01', accountInvitedAt: '2026-11-02' },
  ]
  const rows = accessRows(members, [{ email: 'h.konto@niederwiesergroup.com' }])
  assert.deepEqual(rows.map((r) => r.status), ['ready', 'missing', 'conflict', 'conflict', 'foreign', 'account', 'account', 'account', 'account'])
  assert.equal(rows[1].suggestion, 'd.muster@niederwiesergroup.com')
  assert.deepEqual(toCreate(rows).map((r) => r.m.id), ['m1'])
  assert.deepEqual(toInvite(rows).map((r) => r.m.id), ['m7']) // je Adresse einmal; schon Eingeladene und nicht hier angelegte Konten nicht
  assert.deepEqual(rows[7].same.map((x) => x.id), ['m7', 'm8'])
  assert.deepEqual([accessMatches(rows[4], 'conflict'), accessMatches(rows[0], 'ready'), accessMatches(rows[0], 'account')], [true, true, false])
  assert.equal(emailTakenBy(members, members[1], 'c.beispiel@niederwiesergroup.com')?.id, 'm1')
  assert.equal(emailTakenBy(members, members[7], 'i.neu@niederwiesergroup.com'), undefined) // dieselbe Person
  const now = new Date('2026-11-30T10:00:00.000Z')
  assert.deepEqual(createdMark('hr@x', now), { accountExists: true, accountCreatedAt: now.toISOString(), accountCreatedBy: 'hr@x' })
  assert.deepEqual(invitedMark('hr@x', now), { accountInvitedAt: now.toISOString(), accountInvitedBy: 'hr@x' })
})
