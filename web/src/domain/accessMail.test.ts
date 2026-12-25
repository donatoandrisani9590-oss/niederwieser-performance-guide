import { test } from 'node:test'
import assert from 'node:assert/strict'
import { accessMailText, firstName } from './accessMail.ts'

test('Vorname aus beiden Schreibweisen', () => {
  assert.equal(firstName('Maria Muster'), 'Maria')
  assert.equal(firstName('Muster, Maria Anna'), 'Maria')
  assert.equal(firstName('  '), '')
})

test('Mail-Text je Sprache enthält Adresse, E-Mail und Passwort; neues Konto ohne Satz zum alten Passwort', () => {
  const x = { name: 'Muster, Maria', email: 'm.muster@niederwiesergroup.com', password: 'Abcd-2345-efgh', url: 'https://example.test', created: false }
  const de = accessMailText('de', x)
  assert.equal(de.subject, 'Dein Zugang zum Performance Manager')
  assert.match(de.body, /^Hallo Maria,/)
  for (const part of ['Adresse: https://example.test', 'E-Mail: m.muster@niederwiesergroup.com', 'Startpasswort: Abcd-2345-efgh', 'bisheriges Passwort']) assert.ok(de.body.includes(part), part)
  const it = accessMailText('it', { ...x, created: true })
  assert.match(it.body, /^Ciao Maria,/)
  assert.ok(it.body.includes('Password iniziale: Abcd-2345-efgh'))
  assert.ok(!it.body.includes('precedente'))
  const en = accessMailText('en', { ...x, name: '' })
  assert.match(en.body, /^Hello,/)
  assert.ok(en.body.includes('Initial password: Abcd-2345-efgh'))
})
