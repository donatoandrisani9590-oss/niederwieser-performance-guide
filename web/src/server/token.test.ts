import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createSign, createVerify, generateKeyPairSync } from 'node:crypto'
import { parseServiceAccount, serviceAssertion, verifyIdToken } from './token.ts'

const P = 'projekt-x'
const pair = () => generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } })
const key = pair(), other = pair()
const NOW = 1_800_000_000_000
const sec = NOW / 1000
const b = (v: unknown) => Buffer.from(JSON.stringify(v)).toString('base64url')
const sign = (body: Record<string, unknown>, head: Record<string, unknown> = { alg: 'RS256', kid: 'k1' }, priv = key.privateKey) => {
  const data = b(head) + '.' + b(body)
  return data + '.' + createSign('RSA-SHA256').update(data).sign(priv).toString('base64url')
}
const good = { aud: P, iss: 'https://securetoken.google.com/' + P, sub: 'uid-1', email: 'A@Firma.com', iat: sec - 10, exp: sec + 3000 }
const certs = { k1: key.publicKey }

test('gültiges Token: Kennung und Adresse (klein geschrieben)', () => {
  assert.deepEqual(verifyIdToken(sign(good), certs, P, NOW), { uid: 'uid-1', email: 'a@firma.com' })
})
test('abgelehnt: falsche Unterschrift, fremder Schlüssel, unbekannte Schlüssel-Kennung', () => {
  assert.equal(verifyIdToken(sign(good, undefined, other.privateKey), certs, P, NOW), null)
  assert.equal(verifyIdToken(sign(good, { alg: 'RS256', kid: 'k9' }), certs, P, NOW), null)
  const t = sign(good).split('.')
  assert.equal(verifyIdToken(t[0] + '.' + b({ ...good, sub: 'uid-2' }) + '.' + t[2], certs, P, NOW), null)
})
test('abgelehnt: ohne Unterschrift (alg none), wie es nur der Teststand ausstellt', () => {
  assert.equal(verifyIdToken(b({ alg: 'none', kid: 'k1' }) + '.' + b(good) + '.', certs, P, NOW), null)
})
test('abgelehnt: abgelaufen, aus der Zukunft, anderes Projekt, anderer Aussteller, ohne Kennung, Unsinn', () => {
  assert.equal(verifyIdToken(sign({ ...good, exp: sec - 1 }), certs, P, NOW), null)
  assert.equal(verifyIdToken(sign({ ...good, iat: sec + 4000 }), certs, P, NOW), null)
  assert.equal(verifyIdToken(sign({ ...good, aud: 'anderes' }), certs, P, NOW), null)
  assert.equal(verifyIdToken(sign({ ...good, iss: 'https://securetoken.google.com/anderes' }), certs, P, NOW), null)
  assert.equal(verifyIdToken(sign({ ...good, sub: '' }), certs, P, NOW), null)
  for (const junk of ['', 'a.b', 'a.b.c', '...']) assert.equal(verifyIdToken(junk, certs, P, NOW), null)
})
test('Dienst-Schlüssel: nur brauchbares JSON wird angenommen', () => {
  assert.equal(parseServiceAccount(undefined), null)
  assert.equal(parseServiceAccount('kein json'), null)
  assert.equal(parseServiceAccount(JSON.stringify({ client_email: 'x@y' })), null)
  assert.deepEqual(parseServiceAccount(JSON.stringify({ client_email: 'x@y', private_key: key.privateKey, mehr: 1 })), { client_email: 'x@y', private_key: key.privateKey })
})
test('Anfrage des Servers ist mit dem Dienst-Schlüssel unterschrieben und eine Stunde gültig', () => {
  const t = serviceAssertion({ client_email: 'dienst@x', private_key: key.privateKey }, ['a', 'b'], NOW).split('.')
  assert.equal(createVerify('RSA-SHA256').update(t[0] + '.' + t[1]).verify(key.publicKey, t[2], 'base64url'), true)
  const body = JSON.parse(Buffer.from(t[1], 'base64url').toString())
  assert.deepEqual(body, { iss: 'dienst@x', scope: 'a b', aud: 'https://oauth2.googleapis.com/token', iat: sec, exp: sec + 3600 })
})
