import { test } from 'node:test'
import assert from 'node:assert/strict'
import { draftOnKey, saveKeyAction, type SaveKey } from './saveShortcut.ts'

const key = (over: Partial<SaveKey> = {}): SaveKey => ({ key: 's', ctrlKey: true, metaKey: false, altKey: false, shiftKey: false, isComposing: false, repeat: false, ...over })

test('Strg+S und ⌘+S sind das Speichern-Kürzel, auch mit Feststelltaste', () => {
  assert.equal(saveKeyAction(key()), 'save')
  assert.equal(saveKeyAction(key({ ctrlKey: false, metaKey: true })), 'save')
  assert.equal(saveKeyAction(key({ key: 'S' })), 'save')
})

test('Andere Tasten und Kombinationen bleiben beim Browser', () => {
  assert.equal(saveKeyAction(key({ ctrlKey: false })), 'pass') // nur „s“ getippt
  assert.equal(saveKeyAction(key({ key: 'k' })), 'pass') // Suche
  assert.equal(saveKeyAction(key({ altKey: true })), 'pass') // Alt Gr und Sonderzeichen
  assert.equal(saveKeyAction(key({ shiftKey: true })), 'pass') // Strg+Umschalt+S gehört dem Browser
  assert.equal(saveKeyAction(key({ isComposing: true })), 'pass') // Eingabe über Zeichenauswahl läuft noch
  // Manche Browser schicken beim automatischen Ausfüllen ein keydown ohne Taste
  assert.equal(saveKeyAction(key({ key: undefined as unknown as string })), 'pass')
})

test('Gehaltene Taste: abfangen, aber nicht mehrfach speichern', () => {
  assert.equal(saveKeyAction(key({ repeat: true })), 'hold')
})

test('Gespeichert wird nur mit Entwurf-Knopf, ungespeicherten Eingaben, ohne laufendes Speichern und außerhalb von Dialogen', () => {
  const ok = { canDraft: true, dirty: true, saving: false, inDialog: false }
  assert.equal(draftOnKey(ok), true)
  assert.equal(draftOnKey({ ...ok, canDraft: false }), false) // z. B. Selbstreflexion nach dem Abschicken
  assert.equal(draftOnKey({ ...ok, dirty: false }), false) // nichts zu speichern
  assert.equal(draftOnKey({ ...ok, saving: true }), false)
  assert.equal(draftOnKey({ ...ok, inDialog: true }), false)
})
