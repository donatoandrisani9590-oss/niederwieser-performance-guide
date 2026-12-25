import { test } from 'node:test'
import assert from 'node:assert/strict'
import { memberStatus, type AppraisalDoc } from './placement.ts'
import { cellState, formHref, inviteCandidates, nextStep, nextTarget, openSteps, readTeamView, sortTeamRows, storedGps, teamHrefFor, teamHrefForSteps, teamStats, teamViewQuery, TEAM_FILTERS } from './teamView.ts'

const d = (id: string, type: string, status: string, period: string, extra: Record<string, unknown> = {}): AppraisalDoc =>
  ({ id, employeeId: 'm', type, status, period, createdAt: '2026-11-10T09:00:00.000Z', ...extra })

test('Zustand je Spalte und nächster Schritt folgen der Reihenfolge im Jahr', () => {
  const m = { id: 'm' }
  const step = (docs: AppraisalDoc[], member = m) => nextStep(memberStatus(member, '2026', docs))
  assert.equal(step([]), 'self')
  const self = d('s', 'self_assessment', 'completed', '2026')
  assert.equal(step([self]), 'reviewStart')
  assert.equal(step([self, d('r', 'review', 'draft', '2026')]), 'reviewFinish')
  const review = d('r', 'review', 'completed', '2026', { gpsScore: 3.9 })
  assert.equal(step([self, review]), 'meeting')
  const met = { id: 'm', meetingsByYear: { '2026': { reviewDone: true } } }
  assert.equal(step([self, review], met), 'goalsStart')
  assert.equal(step([self, review, d('g', 'goals', 'draft', '2027')], met), 'goalsFinish')
  assert.equal(step([self, review, d('g', 'goals_pdf', 'pdf_uploaded', '2027', { isPdfUpload: true })], met), 'done')
  assert.equal(step([review]), 'meeting') // Beurteilung liegt vor: keine Selbstreflexion mehr nachfordern
  assert.equal(cellState(undefined), 'open')
  assert.equal(cellState(d('p', 'review_pdf', 'pdf_uploaded', '2026', { isPdfUpload: true })), 'pdf')
})

test('Kennzahlen: GPS nur aus abgeschlossenen Beurteilungen, so wie gespeichert', () => {
  assert.equal(storedGps(d('r', 'review', 'draft', '2026', { gpsScore: 4.2 })), null)
  assert.equal(storedGps(d('r', 'review', 'completed', '2026', { gpsScore: 0 })), null)
  const a = memberStatus({ id: 'm' }, '2026', [d('r', 'review', 'completed', '2026', { gpsScore: 3.9 }), d('s', 'self', 'draft', '2026')])
  const b = memberStatus({ id: 'x' }, '2026', [])
  const st = teamStats([a, b])
  assert.deepEqual([st.total, st.progress, st.reviewsDone, st.selfsDone, st.goalsDone, st.avgGps], [2, 33, 1, 0, 0, 3.9])
  assert.equal(teamStats([]).progress, 0)
})

test('Jetzt dran: offene Schritte in der Reihenfolge des Jahres, Erledigte fehlen', () => {
  const st = (id: string, docs: AppraisalDoc[]) => ({ who: id, status: memberStatus({ id }, '2026', docs.map((x) => ({ ...x, employeeId: id }))) })
  const rows = [
    st('a', [d('r', 'review', 'draft', '2026'), d('s', 'self', 'completed', '2026')]),
    st('b', []),
    st('c', [d('r2', 'review', 'draft', '2026'), d('s2', 'self', 'completed', '2026')]),
  ]
  assert.deepEqual(openSteps(rows), [{ step: 'self', who: ['b'] }, { step: 'reviewFinish', who: ['a', 'c'] }])
  assert.deepEqual(openSteps([]), [])
})

test('Sammel-Einladung: nur wer noch nichts begonnen hat, einen Link hat und zum eigenen Team gehört; nach Name', () => {
  const row = (m: { id: string; name: string; accessCode?: string; shared?: boolean }, docs: AppraisalDoc[]) => ({ m, s: memberStatus(m, '2026', docs.map((x) => ({ ...x, employeeId: m.id }))) })
  const list = inviteCandidates([
    row({ id: 'z', name: 'Zoe', accessCode: 'C1' }, []),
    row({ id: 'a', name: 'Anton', accessCode: 'C2' }, []),
    row({ id: 'b', name: 'Bea', accessCode: 'C3' }, [d('s', 'self_assessment', 'draft', '2026')]), // schon begonnen
    row({ id: 'c', name: 'Cem', accessCode: 'C4' }, [d('r', 'review', 'completed', '2026')]), // Beurteilung fertig
    row({ id: 'd', name: 'Dana', accessCode: 'pending' }, []),
    row({ id: 'e', name: 'Emre' }, []),
    row({ id: 'f', name: 'Fee', accessCode: 'C5', shared: true }, []),
  ])
  assert.deepEqual(list.map((m) => m.name), ['Anton', 'Zoe'])
})

test('Sortierung der Team-Tabelle (U09): Standard wie bisher, nächster Schritt in der Reihenfolge des Jahres, erledigt am Ende', () => {
  const row = (m: { id: string; name?: string; meetingsByYear?: Record<string, { reviewDone: boolean }> }, docs: AppraisalDoc[]) => ({ m, s: memberStatus(m, '2026', docs.map((x) => ({ ...x, employeeId: m.id }))) })
  const self = d('s', 'self_assessment', 'completed', '2026')
  const met = { '2026': { reviewDone: true } }
  // Eingang wie aus useTeam: nach Name (localeCompare 'de', ohne Namen zuerst, Umlaut beim Grundbuchstaben)
  const rows = [
    row({ id: 'x' }, []), // ohne Namen, Selbstreflexion fehlt
    row({ id: 'ae', name: 'Änne' }, []), // Selbstreflexion fehlt
    row({ id: 'a', name: 'Anton' }, [self, d('r', 'review', 'draft', '2026')]), // Beurteilung abschließen
    row({ id: 'b', name: 'Bea', meetingsByYear: met }, [self, d('r', 'review', 'completed', '2026'), d('g', 'goals_pdf', 'pdf_uploaded', '2027', { isPdfUpload: true })]), // erledigt
    row({ id: 'c', name: 'Cem' }, [self]), // Beurteilung beginnen
    row({ id: 'z', name: 'Zoe' }, []), // Selbstreflexion fehlt
  ]
  const ids = (list: typeof rows) => list.map((r) => r.m.id)
  const before = ids(rows)
  assert.deepEqual(ids([...rows].sort((p, q) => String(p.m.name || '').localeCompare(String(q.m.name || ''), 'de'))), before) // so sortiert useTeam
  // Standard Name aufsteigend: genau die Eingangsreihenfolge, als Kopie; die Eingabe bleibt unverändert
  const byName = sortTeamRows(rows, { by: 'name', dir: 'asc' })
  assert.deepEqual(ids(byName), before)
  assert.notEqual(byName, rows)
  assert.deepEqual(ids(sortTeamRows(rows, { by: 'name', dir: 'desc' })), [...before].reverse())
  // Nächster Schritt aufsteigend: frühester offener Schritt zuerst, bei Gleichstand nach Name, erledigt am Ende
  assert.deepEqual(rows.map((r) => nextStep(r.s)), ['self', 'self', 'reviewFinish', 'done', 'reviewStart', 'self'])
  assert.deepEqual(ids(sortTeamRows(rows, { by: 'next', dir: 'asc' })), ['x', 'ae', 'z', 'c', 'a', 'b'])
  // absteigend: umgekehrte Reihenfolge der Schritte, bei Gleichstand weiter nach Name aufsteigend
  assert.deepEqual(ids(sortTeamRows(rows, { by: 'next', dir: 'desc' })), ['b', 'a', 'c', 'x', 'ae', 'z'])
  assert.deepEqual(ids(rows), before)
  assert.deepEqual(sortTeamRows([], { by: 'next', dir: 'asc' }), [])
})

test('Adresse der Team-Übersicht (U02): Jahr und Filter lesen, ungültige Werte fallen auf die Standardansicht zurück', () => {
  const q = (s: string) => new URLSearchParams(s)
  const years = ['2024', '2025', '2026']
  assert.deepEqual([...TEAM_FILTERS], ['all', 'mine', 'waiting', 'done'])
  // ohne Parameter: wie bisher laufendes Jahr und „Alle“
  assert.deepEqual(readTeamView(q(''), years, '2026'), { jahr: '2026', filter: 'all' })
  assert.deepEqual(readTeamView(q('jahr=2025&filter=mine'), years, '2026'), { jahr: '2025', filter: 'mine' })
  assert.deepEqual(readTeamView(q('filter=done&jahr=2024'), years, '2026'), { jahr: '2024', filter: 'done' })
  // Jahr ohne Unterlagen, unbekannter Filter, leere oder doppelte Werte: Standard (beim Doppelten zählt der erste)
  assert.deepEqual(readTeamView(q('filter=xyz&jahr=1800'), years, '2026'), { jahr: '2026', filter: 'all' })
  assert.deepEqual(readTeamView(q('jahr=&filter='), years, '2026'), { jahr: '2026', filter: 'all' })
  assert.deepEqual(readTeamView(q('filter=Mine&jahr=25'), years, '2026'), { jahr: '2026', filter: 'all' })
  assert.deepEqual(readTeamView(q('filter=waiting&filter=done'), years, '2026'), { jahr: '2026', filter: 'waiting' })
  // Während des Ladens kennt die Liste nur das laufende Jahr: Dann gilt es, die Adresse selbst bleibt unberührt
  assert.deepEqual(readTeamView(q('jahr=2025'), ['2026'], '2026'), { jahr: '2026', filter: 'all' })
  // Jeder Wert, der kein Jahr oder Filter ist, wird nie übernommen
  assert.deepEqual(readTeamView(q('filter=constructor&jahr=toString'), years, '2026'), { jahr: '2026', filter: 'all' })
})

test('Adresse der Team-Übersicht (U02): Standardwerte entfallen, feste Reihenfolge, Rückweg nur für dasselbe Konto', () => {
  assert.equal(teamViewQuery({ jahr: '2026', filter: 'all' }, '2026'), '')
  assert.equal(teamViewQuery({}, '2026'), '')
  assert.equal(teamViewQuery({ jahr: '2025', filter: 'all' }, '2026'), 'jahr=2025')
  assert.equal(teamViewQuery({ jahr: '2026', filter: 'mine' }, '2026'), 'filter=mine')
  // immer erst jahr, dann filter, egal in welcher Reihenfolge die Werte kommen
  assert.equal(teamViewQuery({ filter: 'waiting', jahr: '2025' }, '2026'), 'jahr=2025&filter=waiting')
  // aus der rohen Adresse: ungültige Werte fallen weg, ein Jahr ohne Unterlagen bleibt als Zahl stehen
  const raw = (s: string) => { const p = new URLSearchParams(s); return teamViewQuery({ jahr: p.get('jahr'), filter: p.get('filter') }, '2026') }
  assert.equal(raw('filter=xyz&jahr=1800'), 'jahr=1800')
  assert.equal(raw('jahr=abcd&filter=done'), 'filter=done')
  assert.equal(raw('jahr=2026&filter=all'), '')
  assert.equal(raw('q=Clara&filter=mine'), 'filter=mine') // eine Suche kommt nie mit
  assert.equal(raw('jahr=2025%26q%3Dx'), '')
  // Rückweg
  assert.equal(teamHrefFor({ uid: 'u1', query: 'jahr=2025&filter=mine' }, 'u1'), '/team?jahr=2025&filter=mine')
  assert.equal(teamHrefFor({ uid: 'u1', query: 'jahr=2025&filter=mine' }, 'u2'), '/team') // anderes Konto im selben Fenster
  assert.equal(teamHrefFor({ uid: 'u1', query: '' }, 'u1'), '/team')
  assert.equal(teamHrefFor({ uid: '', query: '' }, undefined), '/team')
  assert.equal(teamHrefFor({ uid: '', query: 'filter=mine' }, ''), '/team')
})

test('Jetzt dran (U10): jeder Schritt führt in die passend gefilterte Team-Liste, nie in eine leere Auswahl', () => {
  // Selbstreflexion: „Wartet auf Mitarbeiter“; jeder Schritt der Führungskraft: „Bei mir offen“
  assert.equal(teamHrefForSteps(['self']), '/team?filter=waiting')
  for (const step of ['reviewStart', 'reviewFinish', 'meeting', 'goalsStart', 'goalsFinish'] as const) assert.equal(teamHrefForSteps([step]), '/team?filter=mine')
  // Knopf im Kopf der Startseite: „Bei mir offen“, sobald ein Schritt bei der Führungskraft liegt, sonst „Wartet auf Mitarbeiter“
  assert.equal(teamHrefForSteps(['self', 'reviewFinish', 'meeting', 'goalsStart']), '/team?filter=mine')
  assert.equal(teamHrefForSteps(['self', 'self']), '/team?filter=waiting')
  assert.equal(teamHrefForSteps([]), '/team')
  // Dieselbe Personenmenge wie in der Liste: Die Adresse liest sich als genau dieser Filter im laufenden Jahr
  const read = (href: string) => readTeamView(new URLSearchParams(href.split('?')[1] || ''), ['2026', '2025'], '2026')
  assert.deepEqual(read(teamHrefForSteps(['self'])), { jahr: '2026', filter: 'waiting' })
  assert.deepEqual(read(teamHrefForSteps(['meeting'])), { jahr: '2026', filter: 'mine' })
  // Die Gruppen von „Jetzt dran“ und der Filter der Liste beruhen auf demselben nächsten Schritt
  const st = (id: string, docs: AppraisalDoc[]) => ({ who: id, status: memberStatus({ id }, '2026', docs.map((x) => ({ ...x, employeeId: id }))) })
  const groups = openSteps([st('a', [d('r', 'review', 'draft', '2026'), d('s', 'self', 'completed', '2026')]), st('b', [])])
  assert.deepEqual(groups.map((g) => [g.step, teamHrefForSteps([g.step])]), [['self', '/team?filter=waiting'], ['reviewFinish', '/team?filter=mine']])
  // Erzeugt dieselbe Query wie die Liste selbst beim Wählen des Filters
  assert.equal(teamHrefForSteps(['self']), `/team?${teamViewQuery({ filter: 'waiting' }, '2026')}`)
})

test('Adresse eines Bogens (U06): Person kodiert, Kennung nur bei vorhandener Unterlage', () => {
  assert.equal(formHref('beurteilung', 'tm-clara', '2026'), '/team/beurteilung?m=tm-clara&jahr=2026')
  assert.equal(formHref('ziele', 'tm-clara', '2027', 'ap-1'), '/team/ziele?m=tm-clara&jahr=2027&id=ap-1')
  assert.equal(formHref('beurteilung', 'a b/c', '2026', 'x&y'), '/team/beurteilung?m=a%20b%2Fc&jahr=2026&id=x%26y')
  assert.equal(formHref('ziele', 'm', '2027', ''), '/team/ziele?m=m&jahr=2027')
})

test('Ziel des nächsten Schritts (U06): Beurteilung auf jahr=Y, Ziele auf jahr=Y+1, Knopf nur bei Bögen, vorab nur bei fehlender Selbstreflexion', () => {
  const m = { id: 'm' }
  const met = { id: 'm', meetingsByYear: { '2026': { reviewDone: true } } }
  const at = (docs: AppraisalDoc[], member: { id: string } = m) => nextTarget('m', '2026', memberStatus(member, '2026', docs))
  const self = d('s', 'self_assessment', 'completed', '2026')
  const reviewDraft = d('r', 'review', 'draft', '2026')
  const review = d('r', 'review', 'completed', '2026', { gpsScore: 3.9 })
  // Selbstreflexion fehlt: kein Knopf, die Beurteilung lässt sich schon beginnen (ohne Entwurf: beginnen)
  assert.deepEqual(at([]), { step: 'self', href: null, early: { href: '/team/beurteilung?m=m&jahr=2026', resume: false } })
  // … mit Entwurf der Beurteilung: weiter bearbeiten, mit Kennung
  assert.deepEqual(at([reviewDraft]), { step: 'self', href: null, early: { href: '/team/beurteilung?m=m&jahr=2026&id=r', resume: true } })
  // … reines PDF der Beurteilung (hier als nicht abgeschlossener Upload ohne Kennzeichen): nichts vorab im Bogen
  assert.deepEqual(at([d('p', 'review_pdf', 'draft', '2026')]), { step: 'self', href: null, early: null })
  // Beurteilung beginnen und abschließen: Knopf auf das Beurteilungsjahr selbst
  assert.deepEqual(at([self]), { step: 'reviewStart', href: '/team/beurteilung?m=m&jahr=2026', early: null })
  assert.deepEqual(at([self, reviewDraft]), { step: 'reviewFinish', href: '/team/beurteilung?m=m&jahr=2026&id=r', early: null })
  // Gespräch: kein Bogen, kein Knopf
  assert.deepEqual(at([self, review]), { step: 'meeting', href: null, early: null })
  // Zielvereinbarung: Knopf auf das Folgejahr (sonst landete eine neue Vereinbarung im falschen Jahr)
  assert.deepEqual(at([self, review], met), { step: 'goalsStart', href: '/team/ziele?m=m&jahr=2027', early: null })
  assert.deepEqual(at([self, review, d('g', 'goals', 'draft', '2027')], met), { step: 'goalsFinish', href: '/team/ziele?m=m&jahr=2027&id=g', early: null })
  // Alles erledigt (Zielvereinbarung als PDF): kein Knopf
  assert.deepEqual(at([self, review, d('g', 'goals_pdf', 'pdf_uploaded', '2027', { isPdfUpload: true })], met), { step: 'done', href: null, early: null })
  // Der Schritt ist immer nextStep, das Ziel ändert ihn nicht
  for (const docs of [[], [self], [self, reviewDraft], [self, review]]) assert.equal(at(docs).step, nextStep(memberStatus(m, '2026', docs)))
})
