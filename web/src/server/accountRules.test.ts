import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deletionVerdict, serverState } from './accountRules.ts'

const hr = { uid: 'u-hr', email: 'd.andrisani@niederwiesergroup.com' }
const fk = { uid: 'u-fk', email: 'fk@niederwiesergroup.com' }
const code = (v: ReturnType<typeof deletionVerdict>) => (v.ok ? 'ok' : v.status + ' ' + v.code)

test('Server-Teil: im Teststand bereit; mit echten Daten nur mit Schreib-Schalter und Schlüssel', () => {
  assert.equal(serverState(false, false, false), 'ready')
  assert.equal(serverState(true, true, false), 'read-only')
  assert.equal(serverState(true, false, false), 'read-only')
  assert.equal(serverState(true, false, true), 'no-key')
  assert.equal(serverState(true, true, true), 'ready')
})
test('Löschen: nur HR, nicht das eigene, kein HR-Konto, kein Konto mit Team', () => {
  assert.equal(code(deletionVerdict(null, fk, 0)), '401 nw/not-signed-in')
  assert.equal(code(deletionVerdict(fk, { uid: 'x', email: 'x@niederwiesergroup.com' }, 0)), '403 nw/only-hr')
  assert.equal(code(deletionVerdict(hr, null, 0)), '404 nw/no-account')
  assert.equal(code(deletionVerdict(hr, hr, 0)), '409 nw/own-account')
  assert.equal(code(deletionVerdict(hr, { uid: 'zweit', email: 'D.Andrisani@niederwiesergroup.com' }, 0)), '409 nw/hr-account')
  assert.equal(code(deletionVerdict(hr, fk, 3)), '409 nw/has-team')
  assert.equal(code(deletionVerdict(hr, fk, 0)), 'ok')
})
