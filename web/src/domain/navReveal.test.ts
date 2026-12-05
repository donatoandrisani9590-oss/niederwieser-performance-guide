import { test } from 'node:test'
import assert from 'node:assert/strict'
import { revealDelta } from '../features/shell/nav.ts'

// U08b: Der aktuelle Eintrag der Seitenleiste wird beim Öffnen einer Seite ins Bild geholt, aber nur, wenn er nicht
// schon ganz zu sehen ist. Lagen in Pixeln wie aus getBoundingClientRect; der Rollbereich reicht von 100 bis 600.
const view = { top: 100, bottom: 600 }

test('Schon ganz zu sehen: nicht rollen, auch direkt am Rand', () => {
  assert.equal(revealDelta({ top: 300, bottom: 328 }, view, 8), 0)
  assert.equal(revealDelta({ top: 100, bottom: 128 }, view, 8), 0) // oben bündig
  assert.equal(revealDelta({ top: 572, bottom: 600 }, view, 8), 0) // unten bündig
  assert.equal(revealDelta({ top: 100, bottom: 600 }, view, 8), 0) // genau so hoch wie der Bereich
})

test('Unten außerhalb oder angeschnitten: so weit nach unten rollen, dass er mit Abstand am unteren Rand steht', () => {
  assert.equal(revealDelta({ top: 700, bottom: 728 }, view, 8), 136) // danach 564 bis 592
  assert.equal(revealDelta({ top: 590, bottom: 618 }, view, 8), 26) // halb verdeckt
  assert.equal(revealDelta({ top: 700, bottom: 728 }, view), 128) // ohne Abstand bündig
})

test('Oben außerhalb oder angeschnitten: nach oben rollen, bis er mit Abstand am oberen Rand steht', () => {
  assert.equal(revealDelta({ top: 20, bottom: 48 }, view, 8), -88) // danach 108 bis 136
  assert.equal(revealDelta({ top: 90, bottom: 118 }, view, 8), -18)
})

test('Höher als der Bereich: sein Anfang zählt', () => {
  assert.equal(revealDelta({ top: 400, bottom: 1000 }, view, 8), 292) // danach beginnt er bei 108
  assert.equal(revealDelta({ top: 50, bottom: 700 }, view, 8), -58)
})

test('Ausgeblendete Fassung (alles 0): nicht rollen', () => {
  assert.equal(revealDelta({ top: 0, bottom: 0 }, { top: 0, bottom: 0 }, 8), 0)
})
