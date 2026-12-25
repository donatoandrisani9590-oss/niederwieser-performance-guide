import { test } from 'node:test'
import assert from 'node:assert/strict'
import { de } from '../i18n/de.ts'
import { activeEntry, entryCurrent, navEntries } from '../features/shell/nav.ts'

// U24: Ein Hauptpunkt der Navigation trägt aria-current="page" nur auf seiner eigenen Seite. Auf einer Unterseite seines
// Bereichs markiert er nur den Ort ("true"), damit die Seite eindeutig bleibt (Unterpunkt bzw. Wegweiser tragen "page").
const entries = navEntries(de)
const marks = (pathname: string) => entries.map((e) => [e.href, entryCurrent(activeEntry(entries, pathname)?.href === e.href, e.href, pathname)]).filter(([, m]) => m)

test('Eigene Seite: genau ein Hauptpunkt mit "page"', () => {
  assert.deepEqual(marks('/'), [['/', 'page']])
  assert.deepEqual(marks('/hr'), [['/hr', 'page']])
  assert.deepEqual(marks('/wissen'), [['/wissen', 'page']])
  assert.deepEqual(marks('/team'), [['/team', 'page']])
})

test('Unterseite: der Hauptpunkt des Bereichs markiert nur den Ort', () => {
  assert.deepEqual(marks('/hr/benutzer'), [['/hr', 'true']])
  assert.deepEqual(marks('/hr/papierkorb'), [['/hr', 'true']])
  assert.deepEqual(marks('/team/akte'), [['/team', 'true']])
  assert.deepEqual(marks('/wissen/gps'), [['/wissen', 'true']])
  assert.deepEqual(marks('/ich/selbstreflexion'), [['/ich', 'true']])
})

test('Nicht aktiv: keine Markierung, auch nicht bei gleichem Wortanfang', () => {
  assert.equal(entryCurrent(false, '/hr', '/hr'), undefined)
  assert.equal(entryCurrent(false, '/team', '/team/akte'), undefined)
  assert.deepEqual(marks('/hrx'), [])
})
