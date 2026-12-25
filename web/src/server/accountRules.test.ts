import { test } from 'node:test'
import assert from 'node:assert/strict'
import { confirmVerdict, deletionVerdict, serverState } from './accountRules.ts'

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

test('Adresse bestätigen: nur HR, nur vorhandene Konten, nur Firmen-Adressen', () => {
  const c = (v: ReturnType<typeof confirmVerdict>) => (v.ok ? 'ok' : v.status + ' ' + v.code)
  assert.equal(c(confirmVerdict(null, fk)), '401 nw/not-signed-in')
  assert.equal(c(confirmVerdict(fk, fk)), '403 nw/only-hr')
  assert.equal(c(confirmVerdict(hr, null)), '404 nw/no-account')
  assert.equal(c(confirmVerdict(hr, { uid: 'x', email: 'jemand@example.org' })), '409 nw/not-company')
  assert.equal(c(confirmVerdict(hr, fk)), 'ok')
  assert.equal(c(confirmVerdict(hr, hr)), 'ok') // HR bestätigt auch die eigene Adresse
})

test('Zugang mit Initialpasswort: nur HR, nur Firmen-Adresse, nicht das eigene und kein HR-Konto; Passwort hat Form und Mischung', async () => {
  const { accessVerdict, initialPassword } = await import('./accountRules.ts')
  const hr = { uid: 'h', email: 'd.andrisani@niederwiesergroup.com' }
  assert.equal(accessVerdict(null, 'a@niederwiesergroup.com').ok, false)
  assert.equal(accessVerdict({ uid: 'x', email: 'x@niederwiesergroup.com' }, 'a@niederwiesergroup.com').ok, false)
  assert.equal(accessVerdict(hr, 'a@example.com').ok, false)
  assert.equal(accessVerdict(hr, 'kein-mail').ok, false)
  assert.equal(accessVerdict(hr, hr.email).ok, false)
  assert.equal(accessVerdict(hr, 'a@niederwiesergroup.com').ok, true)
  let n = 0
  const pw = initialPassword((max) => (n++ * 7) % max)
  assert.match(pw, /^[A-Za-z2-9]{4}-[A-Za-z2-9]{4}-[A-Za-z2-9]{4}$/)
  assert.ok(/[A-Z]/.test(pw) && /[a-z]/.test(pw) && /[2-9]/.test(pw))
})
