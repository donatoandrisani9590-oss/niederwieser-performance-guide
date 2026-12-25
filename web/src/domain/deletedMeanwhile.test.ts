import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deletedCheckOn, mayBeDeleted, otherSelfInYear, saveMode, selfCheckNeeded, selfDeletedVerdict } from './deletedMeanwhile.ts'

// Inzwischen gelöscht G1: Schalter NEXT_PUBLIC_NW_GELOESCHT. Mit echten Daten nur mit „on“, im Teststand immer an.
test('Schalter: mit echten Daten nur mit „on“, im Teststand immer an', () => {
  assert.equal(deletedCheckOn({ env: 'on', live: true }), true)
  assert.equal(deletedCheckOn({ live: true }), false) // Standard: aus
  assert.equal(deletedCheckOn({ env: 'off', live: true }), false)
  assert.equal(deletedCheckOn({ env: '', live: true }), false)
  assert.equal(deletedCheckOn({ live: false }), true) // Teststand (Emulator)
  assert.equal(deletedCheckOn({ env: 'off', live: false }), true)
})

test('Speichern: vorhandene Unterlage wird wie bisher mit merge geschrieben', () => {
  for (const check of [true, false]) {
    assert.equal(saveMode({ stored: true, openedId: 'ap-1', builtId: 'ap-1', check }), 'merge')
    assert.equal(saveMode({ stored: true, builtId: 'ap-1', check }), 'merge')
    assert.equal(saveMode({ stored: true, openedId: null, builtId: 'ap-1', check }), 'merge')
  }
})

test('Speichern: geöffnete Unterlage fehlt, mit Schalter wird nachgefragt statt neu angelegt', () => {
  assert.equal(saveMode({ stored: false, openedId: 'ap-1', builtId: 'ap-1', check: true }), 'check')
  // Schalter aus: heutiger Weg, die Unterlage wird mit derselben ID neu angelegt
  assert.equal(saveMode({ stored: false, openedId: 'ap-1', builtId: 'ap-1', check: false }), 'create')
})

test('Speichern ohne Netz: Stand nur aus dem Zwischenspeicher, mit Schalter erst beim Server nachfragen', () => {
  // Sonst läge ein Schreiben in der Warteschlange, das eine inzwischen gelöschte Unterlage beim Wiederverbinden neu anlegt
  assert.equal(saveMode({ stored: true, cached: true, openedId: 'ap-1', builtId: 'ap-1', check: true }), 'check')
  assert.equal(saveMode({ stored: true, cached: false, openedId: 'ap-1', builtId: 'ap-1', check: true }), 'merge') // vom Server bestätigt
  assert.equal(saveMode({ stored: true, cached: true, openedId: 'ap-1', builtId: 'ap-1', check: false }), 'merge') // Schalter aus: wie bisher
  assert.equal(saveMode({ stored: true, cached: true, builtId: 'ap-1', check: true }), 'merge') // nicht geöffnet
  assert.equal(saveMode({ stored: true, cached: true, openedId: 'ap-2', builtId: 'ap-1', check: true }), 'merge')
  assert.equal(saveMode({ stored: false, cached: true, openedId: 'ap-1', builtId: 'ap-1', check: true }), 'check')
  assert.equal(saveMode({ stored: false, cached: true, builtId: 'ap-1', check: true }), 'create')
})

// Inzwischen gelöscht (Nachbesserung nach der Gesamtprüfung): Den Aus-Zustand kann der Browser-Test nicht zeigen (im
// Teststand ist der Schalter immer an). Hier deshalb jede Kombination: ohne Schalter nie 'check', Weg wie vor der Reihe.
test('Speichern ohne Schalter: in jeder Kombination der Weg wie vorher, nie eine Nachfrage', () => {
  for (const stored of [true, false]) {
    for (const cached of [undefined, false, true]) {
      for (const openedId of [undefined, null, '', 'ap-1', 'ap-2']) {
        assert.equal(saveMode({ stored, cached, openedId, builtId: 'ap-1', check: false }), stored ? 'merge' : 'create', JSON.stringify({ stored, cached, openedId }))
      }
    }
  }
})

test('Speichern: neue Unterlage oder andere ID wird wie bisher angelegt', () => {
  for (const openedId of [null, undefined, '']) assert.equal(saveMode({ stored: false, openedId, builtId: 'ap-1', check: true }), 'create')
  assert.equal(saveMode({ stored: false, builtId: 'ap-1', check: true }), 'create')
  assert.equal(saveMode({ stored: false, openedId: 'ap-2', builtId: 'ap-1', check: true }), 'create')
})

// Inzwischen gelöscht G3: Selbstreflexion. Nachgesehen wird nur nach einem fehlgeschlagenen Schreiben mit diesen Codes.
test('Selbstreflexion: nur „gibt es nicht“ oder „abgelehnt“ beim Schreiben kann eine Löschung sein', () => {
  assert.equal(mayBeDeleted('not-found'), true)
  assert.equal(mayBeDeleted('permission-denied'), true)
  assert.equal(mayBeDeleted('unavailable'), false) // ohne Netz: bisherige Meldung
  assert.equal(mayBeDeleted('nw/read-only'), false) // Leseprobe
  assert.equal(mayBeDeleted(undefined), false)
})

// Inzwischen gelöscht (Nachbesserung nach der Gesamtprüfung): Ohne Schalter sieht die Selbstreflexion nie nach, auch nicht
// bei den beiden Codes; ohne Kennung (neue, noch nie gespeicherte Unterlage) ebenso nicht.
test('Selbstreflexion: nachgesehen wird nur mit Schalter, mit Kennung und nach „gibt es nicht“ oder „abgelehnt“', () => {
  const codes = ['not-found', 'permission-denied', 'unavailable', 'nw/read-only', undefined]
  for (const code of codes) {
    assert.equal(selfCheckNeeded({ on: false, docId: 'ap-1', code }), false, `ohne Schalter: ${code}`)
    for (const docId of [null, undefined, '']) assert.equal(selfCheckNeeded({ on: true, docId, code }), false, `ohne Kennung: ${code}`)
  }
  assert.equal(selfCheckNeeded({ on: true, docId: 'ap-1', code: 'not-found' }), true)
  assert.equal(selfCheckNeeded({ on: true, docId: 'ap-1', code: 'permission-denied' }), true)
  assert.equal(selfCheckNeeded({ on: true, docId: 'ap-1', code: 'unavailable' }), false)
  assert.equal(selfCheckNeeded({ on: true, docId: 'ap-1', code: 'nw/read-only' }), false)
  assert.equal(selfCheckNeeded({ on: true, docId: 'ap-1', code: undefined }), false)
})

test('Selbstreflexion: Urteil aus dem Nachsehen beim Server', () => {
  assert.equal(selfDeletedVerdict({ byId: 'exists', account: true, other: false }), 'there')
  assert.equal(selfDeletedVerdict({ byId: 'missing', account: true, other: false }), 'gone')
  assert.equal(selfDeletedVerdict({ byId: 'missing', account: false, other: true }), 'replaced')
  // Für Konten heißt „abgelehnt“ immer: vorhanden, aber keine Rechte (eine fehlende Kennung ist für Konten lesbar)
  assert.equal(selfDeletedVerdict({ byId: 'denied', account: true, other: false }), 'there')
  // Über den Link ist „abgelehnt“ unter künftigen Regel-Stufen mehrdeutig: bisherige Meldung
  assert.equal(selfDeletedVerdict({ byId: 'denied', account: false, other: false }), 'unknown')
  assert.equal(selfDeletedVerdict({ byId: 'error', account: true, other: true }), 'unknown')
})

test('Selbstreflexion: gibt es für das Jahr inzwischen eine andere?', () => {
  const kinds = ['self_assessment', 'self']
  const self = (id: string, createdAt: string, type = 'self_assessment') => ({ id, type, createdAt })
  assert.equal(otherSelfInYear([self('ap-1', '2026-11-01T10:00:00.000Z'), self('self_x', '2026-12-08T10:00:00.000Z')], 'ap-1', '2026', kinds), true)
  assert.equal(otherSelfInYear([self('ap-1', '2026-11-01T10:00:00.000Z')], 'ap-1', '2026', kinds), false) // nur die eigene
  assert.equal(otherSelfInYear([self('ap-0', '2025-11-01T10:00:00.000Z')], 'ap-1', '2026', kinds), false) // anderes Jahr
  assert.equal(otherSelfInYear([self('ap-2', '2026-11-01T10:00:00.000Z', 'review')], 'ap-1', '2026', kinds), false) // fremder Typ
  assert.equal(otherSelfInYear([], 'ap-1', '2026', kinds), false)
})
