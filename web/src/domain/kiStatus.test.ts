import { test } from 'node:test'
import assert from 'node:assert/strict'
import { statusText, type KiStatusLabels } from './kiStatus.ts'
import type { MemberStatus } from './placement.ts'

const L: KiStatusLabels = {
  title: (y) => `Stand ${y}`, ownSelf: { open: 'Eigene Selbstreflexion: offen', draft: 'Eigene Selbstreflexion: Entwurf', done: 'Eigene Selbstreflexion: abgeschickt' },
  team: (n, o) => `Team: ${n}, offen bei ${o}`, cols: { self: 'SR', review: 'BU', meeting: 'Gespräch', goals: (y) => `Ziele ${y}` },
  cell: { open: 'offen', draft: 'Entwurf', done: 'fertig', pdf: 'PDF' }, meeting: { open: 'offen', planned: (w) => `geplant ${w}`, done: 'geführt' },
  next: 'Nächster Schritt', steps: { self: 'einladen', reviewStart: 'BU beginnen', reviewFinish: 'BU abschließen', meeting: 'Gespräch führen', goalsStart: 'Ziele beginnen', goalsFinish: 'Ziele abschließen', done: 'alles erledigt' },
  more: (n) => `und ${n} weitere`, guide: 'Hinweis.',
}
const st = (p: Partial<MemberStatus>): MemberStatus => ({ goalsForReviewCount: 0, meetingDone: false, meetingDoneAt: null, goalMeetingDone: false, goalMeetingDoneAt: null, scheduledAt: null, ...p })
const doc = (status: string) => ({ id: 'x', status }) as never
const day = (iso: string) => iso.slice(0, 10)

test('Stand nennt je Person jede Unterlage und den nächsten Schritt; offene Personen stehen vorn', () => {
  const text = statusText({ year: '2026', ownSelf: 'draft', day, rows: [
    { name: 'Fertig Fritz', status: st({ self: doc('completed'), review: doc('completed'), goals: doc('completed'), meetingDone: true }) },
    { name: 'David Muster', status: st({ self: doc('submitted_self'), review: doc('draft'), scheduledAt: '2027-01-14T10:30' }) },
  ] }, L)
  const lines = text.split('\n')
  assert.equal(lines[0], 'Stand 2026')
  assert.equal(lines[1], '- Eigene Selbstreflexion: Entwurf')
  assert.equal(lines[2], '- Team: 2, offen bei 1')
  assert.equal(lines[3], '  - David Muster: SR fertig; BU Entwurf; Gespräch geplant 2027-01-14; Ziele 2027 offen. Nächster Schritt: BU abschließen')
  assert.match(lines[4], /^ {2}- Fertig Fritz: .*Gespräch geführt.*Nächster Schritt: alles erledigt$/)
  assert.equal(lines[5], 'Hinweis.')
})

test('Ohne Team und ohne eigene Selbstreflexion gibt es keinen Stand; lange Teams werden gekürzt', () => {
  assert.equal(statusText({ year: '2026', ownSelf: null, rows: [], day }, L), '')
  const rows = Array.from({ length: 5 }, (_, i) => ({ name: `P${i}`, status: st({}) }))
  const text = statusText({ year: '2026', ownSelf: null, rows, day }, L, 2)
  assert.equal(text.split('\n').filter((l) => l.startsWith('  - P')).length, 2)
  assert.match(text, /und 3 weitere/)
  assert.doesNotMatch(text, /Eigene Selbstreflexion/)
})
