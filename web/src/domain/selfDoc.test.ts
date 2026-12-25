process.env.TZ = 'Europe/Rome'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { AppraisalDoc } from './placement.ts'
import { de } from '../i18n/de.ts'
import { it } from '../i18n/it.ts'
import { en } from '../i18n/en.ts'
import { nextSelfHistory, otherSelfVersions, selfStateFromVersion, buildSelfDoc, currentSelfDoc, selfMissingRequired, selfOpenPoints, selfReadable, selfScores, selfStateFrom, takeAgreedGoals, foreignGoals, type CompetencyNames } from './selfDoc.ts'
import { currentCycleYear } from './placement.ts'

const NOW = new Date('2026-11-29T10:00:00.000Z')
const names = (t: typeof de): CompetencyNames => ({
  core: t.gps.coreNames.map((name, i) => ({ name, nameIt: it.gps.coreNames[i], nameEn: en.gps.coreNames[i] })),
  lead: t.gps.leadNames.map((name, i) => ({ name, nameIt: it.gps.leadNames[i], nameEn: en.gps.leadNames[i] })),
})
const member = { id: 'm1', name: 'David Muster', position: 'Teamleiter', userId: 'uidA' }
const user = { uid: 'uidD', email: 'd.muster@niederwiesergroup.com', displayName: 'David Muster' }

test('Namen der Kompetenzen in allen drei Sprachen wie in der bisherigen App', () => {
  const src = readFileSync(fileURLToPath(new URL('../../../index.html', import.meta.url)), 'utf8')
  const list = (name: string) => { const a = src.indexOf(`const ${name} = [`); return [...src.slice(a, src.indexOf('];', a)).matchAll(/name: '([^']+)', nameIt: '([^']+)', nameEn: '([^']+)'/g)].map((m) => [m[1], m[2], m[3]]) }
  const n = names(de)
  assert.deepEqual(n.core.map((c) => [c.name, c.nameIt, c.nameEn]), list('CORE_COMPETENCIES_CALC'))
  assert.deepEqual(n.lead.map((c) => [c.name, c.nameIt, c.nameEn]), list('LEADERSHIP_COMPETENCIES_CALC'))
})

test('Neue Selbstreflexion am Mitarbeiter-Eintrag: Vorbelegung, gespeicherte Form, Kennzahlen', () => {
  const s = selfStateFrom(null, member, names(de), NOW)
  assert.deepEqual([s.formData.employee, s.formData.position, s.formData.date, s.formData.feedbackQ7], ['David Muster', 'Teamleiter', '2026-11-29', 3])
  assert.deepEqual(s.core[0], { id: 'fach', name: 'Fachkompetenz & Anwendung', nameIt: 'Competenza tecnica & Applicazione', nameEn: 'Technical Expertise & Application', weight: 20, rating: 3, comment: '' })
  s.goals = [{ id: 1, name: 'A', weight: 60, achievement: 115 }, { id: 2, name: '', weight: 40, achievement: 200 }] // unbenanntes Ziel zählt nicht
  s.core[0].rating = 5
  const d = buildSelfDoc({ mode: 'member', member, user }, s, 'draft', null, NOW)
  assert.deepEqual([d.type, d.status, d.period, d.employeeId, d.userId, d.isSelfAssessment, d.employeeName, d.employeeEmail], ['self_assessment', 'draft', '2026', 'm1', 'uidA', true, 'David Muster', 'd.muster@niederwiesergroup.com'])
  assert.equal('createdByUid' in d || 'createdAt' in d || 'submittedAt' in d, false)
  assert.deepEqual([d.wasScore, d.wieCoreScore, d.wieLeadScore, d.finalGPS].map((n) => (n === null ? null : Number(n).toFixed(2))), ['4.00', '3.40', null, '3.70'])
  assert.deepEqual([d.selfCoreScores, d.selfLeaderScores, d.leadList, d.isManager], [{ fach: 5, komm: 3, prob: 3, adapt: 3, orga: 3 }, null, [], false])
  const done = buildSelfDoc({ mode: 'member', member, user }, s, 'completed', '2025', NOW)
  assert.deepEqual([done.status, done.period, done.submittedAt, done.pendingForEmail], ['completed', '2025', NOW.toISOString(), null]) // gespeichertes Jahr bleibt
})

test('Ohne Mitarbeiter-Eintrag: gehört dem Konto und wird über die Adresse der Führungskraft zugeordnet', () => {
  const s = selfStateFrom(null, null, names(de), NOW)
  s.formData.managerEmail = ' Test.FK.Anna@Niederwiesergroup.com '
  s.noGoals = true
  const d = buildSelfDoc({ mode: 'standalone', member: null, user }, s, 'completed', null, NOW)
  assert.deepEqual([d.type, d.createdByUid, d.isStandalone, d.pendingForEmail, d.pendingStatus, d.goals, d.wasScore, d.employeeName], ['self_assessment_standalone', 'uidD', true, 'test.fk.anna@niederwiesergroup.com', 'pending_claim', [], 0, 'David Muster'])
  assert.equal('employeeId' in d, false)
  assert.equal(buildSelfDoc({ mode: 'standalone', member: null, user }, s, 'draft', null, NOW).pendingForEmail, null)
})

test('Bestehende Selbstreflexion öffnen: Inhalt bleibt, Führung zählt nur mit Schalter', () => {
  const stored: AppraisalDoc = { id: 's1', type: 'self_assessment', status: 'draft', period: '2026', formData: { employee: 'D. Muster', strengths1: 'x', eigenesFeld: 'bleibt' }, goals: [], noGoalsMode: true,
    coreList: [{ id: 'fach', rating: 4, comment: 'gut', weight: 20 }], leadList: [], isManager: true, careerChecks: [true, false, false], devPlan: [] }
  const s = selfStateFrom(stored, member, names(de), NOW)
  assert.deepEqual([s.formData.employee, s.formData.strengths1, s.formData.eigenesFeld, s.formData.feedbackQ7, s.noGoals, s.isLeader, s.core.length, s.careerChecks, s.devPlan], ['D. Muster', 'x', 'bleibt', 3, true, true, 1, [true, false, false], []])
  const sc = selfScores(s)
  assert.deepEqual([sc.was, sc.wieCore.toFixed(2), sc.gps.toFixed(2)], [0, '4.00', '3.50']) // ohne Ziele: 0,5 × 4 + 0,5 × 3 (Führung vorbelegt)
})

test('Ältere Selbstreflexion ohne Liste: die gespeicherten Stufen bleiben beim Öffnen und Speichern erhalten', () => {
  const stored: AppraisalDoc = { id: 's2', type: 'self_assessment', status: 'completed', period: '2025', selfCoreScores: { fach: 4, komm: 3, prob: 4, adapt: 3, orga: 5 }, selfCoreComments: { fach: 'Ich kenne mich gut aus' } }
  const s = selfStateFrom(stored, member, names(de), NOW)
  assert.deepEqual(s.core.map((c) => c.rating), [4, 3, 4, 3, 5])
  assert.equal(s.core[0].comment, 'Ich kenne mich gut aus')
  assert.deepEqual(buildSelfDoc({ mode: 'member', member, user }, s, 'completed', stored.period, NOW).selfCoreScores, stored.selfCoreScores)
})

test('Ziele übernehmen und offene Punkte', () => {
  const agreed = [{ name: 'OEE auf 85 %', weight: 50, target: 'Q4' }, { name: 'Schulungen', weight: 50, target: '' }]
  const own = [{ id: 1, name: 'oee  auf 85 %', weight: 10, achievement: 120 }, { id: 2, name: 'Eigenes', weight: 20, achievement: 90 }, { id: 3, name: '', weight: 0 }]
  assert.deepEqual(foreignGoals(own, agreed).map((g) => g.name), ['Eigenes'])
  assert.deepEqual(takeAgreedGoals(own, agreed, false, 100), [{ id: 100, name: 'OEE auf 85 %', weight: 50, achievement: 120, target: 'Q4', fromAgreement: true }, { id: 101, name: 'Schulungen', weight: 50, achievement: 0, target: '', fromAgreement: true }])
  assert.deepEqual(takeAgreedGoals(own, agreed, true, 100).map((g) => g.name), ['OEE auf 85 %', 'Schulungen', 'Eigenes'])
  const o = selfOpenPoints(selfStateFrom(null, member, names(de), NOW))
  assert.deepEqual(o, { goals: true, noComment: 5, strengths: true, development: true, measures: true, wishes: true, feedback: true })
})

// N2b: eine Prüfung der Pflichtangaben für das Abschicken und die Markierung am Abschnitt Angaben, dieselben Bedingungen wie vorher
test('Pflichtangaben der Selbstreflexion: erst der Name, ohne Mitarbeiter-Eintrag dann die Firmen-Adresse der Führungskraft', () => {
  assert.equal(selfMissingRequired({ employee: '', managerEmail: '' }, true), 'name') // Name zuerst, wie beim Abschicken
  assert.equal(selfMissingRequired({ employee: '   ' }, false), 'name')
  assert.equal(selfMissingRequired({}, false), 'name')
  assert.equal(selfMissingRequired({ employee: 'David Muster' }, false), null) // am Mitarbeiter-Eintrag zählt die Adresse nicht
  assert.equal(selfMissingRequired({ employee: 'David Muster', managerEmail: '' }, true), 'manager')
  assert.equal(selfMissingRequired({ employee: 'David Muster', managerEmail: 'fk@example.com' }, true), 'manager') // keine Firmen-Adresse
  assert.equal(selfMissingRequired({ employee: 'David Muster', managerEmail: '  Test.FK@NiederwieserGroup.com ' }, true), null)
  // frischer Bogen am Mitarbeiter-Eintrag: der Name ist vorbelegt
  assert.equal(selfMissingRequired(selfStateFrom(null, member, names(de), NOW).formData, false), null)
})

const backup = process.env.NW_SICHERUNG
test('Sicherung: jede Selbstreflexion öffnen und unverändert bauen', { skip: !backup || !existsSync(backup) ? 'NW_SICHERUNG nicht gesetzt' : false }, () => {
  const data = JSON.parse(readFileSync(backup as string, 'utf8')) as { teamMembers: Record<string, unknown>[]; teamAppraisals: Record<string, unknown>[] }
  const members = new Map(data.teamMembers.map((m) => [String(m.id || m._id), m]))
  // Vergleich ohne Rücksicht auf die Reihenfolge der Schlüssel
  const norm = (v: unknown): unknown => (Array.isArray(v) ? v.map(norm) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v as object).sort().map((k) => [k, norm((v as Record<string, unknown>)[k])])) : v)
  const same = (a: unknown, b: unknown) => JSON.stringify(norm(a) ?? null) === JSON.stringify(norm(b) ?? null)
  let n = 0, changed = 0, gpsDiff = 0
  const why = { fd: 0, goals: 0, list: 0, type: 0, period: 0, scores: 0 }
  for (const raw of data.teamAppraisals) {
    if (!/^self_assessment/.test(String(raw.type || ''))) continue
    n++
    const ex = { ...raw, id: String(raw.id || raw._id) } as AppraisalDoc
    const m = ex.employeeId ? (members.get(String(ex.employeeId)) as { id?: string } | undefined) : undefined
    const mem = m ? { ...m, id: String(ex.employeeId) } : null
    const s = selfStateFrom(ex, mem, names(de), NOW)
    const d = buildSelfDoc({ mode: ex.type === 'self_assessment' && mem ? 'member' : 'standalone', member: mem, user: { uid: String(ex.createdByUid || ''), email: String(ex.employeeEmail || '') } }, s, ex.status === 'completed' ? 'completed' : 'draft', ex.period, NOW)
    const fd = (ex.formData || {}) as Record<string, unknown>, nd = d.formData as Record<string, unknown>
    const fdKept = Object.keys(fd).every((k) => same(nd[k], fd[k]))
    const goalsKept = !Array.isArray(ex.goals) || ex.goals.length === 0 || same(d.goals, ex.goals)
    const listKept = !Array.isArray(ex.coreList) || ex.coreList.length === 0 || same(d.coreList, ex.coreList)
    why.fd += fdKept ? 0 : 1; why.goals += goalsKept ? 0 : 1; why.list += listKept ? 0 : 1; why.type += d.type !== ex.type ? 1 : 0; why.period += same(d.period, ex.period) ? 0 : 1; why.scores += same(d.selfCoreScores, ex.selfCoreScores ?? d.selfCoreScores) ? 0 : 1
    if (!fdKept || !goalsKept || !listKept || d.type !== ex.type || !same(d.period, ex.period) || !same(d.selfCoreScores, ex.selfCoreScores ?? d.selfCoreScores)) changed++
    if (ex.status === 'completed' && Math.abs(Number(d.finalGPS) - Number(ex.finalGPS)) > 0.005) gpsDiff++
  }
  console.log(`Sicherung: ${n} Selbstreflexionen geöffnet und neu gebaut; Inhalt verändert: ${changed}; Ergebnis anders berechnet als gespeichert: ${gpsDiff}`)
  if (changed) console.log('Sicherung, Gründe:', JSON.stringify(why))
  assert.equal(changed, 0)
})

test('Laufende Selbstreflexion: ein alter Entwurf ohne Anlagedatum aus dem Vorjahr wird nicht als die diesjährige weitergeführt', () => {
  const cur = currentCycleYear(), start = Number(cur)
  // im Januar des laufenden Geschäftsjahres-Beginns begonnen heißt: gehört zum Vorjahr
  const old = { id: 'alt', type: 'self_assessment_standalone', status: 'draft', period: cur, updatedAt: `${start}-01-30T10:00:00.000Z`, formData: { date: `${start}-01-29` } }
  const now = { id: 'neu', type: 'self_assessment_standalone', status: 'draft', period: cur, updatedAt: `${start}-11-05T10:00:00.000Z`, formData: { date: `${start}-11-05` } }
  assert.equal(currentSelfDoc([old], ['self_assessment_standalone']), null)
  assert.equal(currentSelfDoc([old, now], ['self_assessment_standalone'])?.id, 'neu')
})

test('Frühere Fassungen der Selbstreflexion: festhalten, zurückholen, nichts geht verloren', () => {
  const owner = { mode: 'member' as const, member, user }
  const s1 = selfStateFrom(null, member, names(de), NOW)
  s1.formData.strengths1 = 'erste Fassung'; s1.core[0] = { ...s1.core[0], rating: 2 }
  const d1 = buildSelfDoc(owner, s1, 'draft', '2026', NOW)
  // erstes ausdrückliches Speichern: ein Eintrag; dasselbe noch einmal: kein zweiter
  const h1 = nextSelfHistory(undefined, null, d1, NOW)
  assert.equal(h1.length, 1)
  assert.equal(nextSelfHistory(h1, null, d1, NOW).length, 1)
  // geändert und abgeschickt: zweiter Eintrag vorn
  const s2 = selfStateFrom({ ...d1, id: 'x' } as AppraisalDoc, member, names(de), NOW)
  s2.formData.strengths1 = 'zweite Fassung'; s2.core[0] = { ...s2.core[0], rating: 5 }
  const d2 = buildSelfDoc(owner, s2, 'completed', '2026', new Date('2026-11-30T10:00:00.000Z'))
  const h2 = nextSelfHistory(h1, null, d2, new Date('2026-11-30T10:00:00.000Z'))
  assert.deepEqual(h2.map((v) => [v.savedStatus, (v.formData as Record<string, unknown>).strengths1]), [['completed', 'zweite Fassung'], ['draft', 'erste Fassung']])
  // angeboten wird nur, was sich vom Bogen unterscheidet
  assert.deepEqual(otherSelfVersions(h2, d2).map((v) => v.savedAt), [h1[0].savedAt])
  // zurückholen und speichern: erste Fassung steht im Bogen, beide Stände bleiben im Verlauf
  const back = selfStateFromVersion(h2[1], member, names(de))
  assert.deepEqual([back.formData.strengths1, back.core[0].rating, back.formData.employee], ['erste Fassung', 2, 'David Muster'])
  const h3 = nextSelfHistory(h2, null, buildSelfDoc(owner, back, 'completed', '2026', NOW), new Date('2026-12-01T10:00:00.000Z'))
  assert.equal(h3.length, 3)
  assert.equal((h3[2].formData as Record<string, unknown>).strengths1, 'erste Fassung')
  // höchstens 15 Einträge
  let h: unknown = []
  for (let i = 0; i < 20; i++) { const st = selfStateFrom(null, member, names(de), NOW); st.formData.strengths1 = `Stand ${i}`; h = nextSelfHistory(h, null, buildSelfDoc(owner, st, 'draft', '2026', NOW), NOW) }
  assert.equal((h as unknown[]).length, 15)
})

test('Selbstreflexion ohne Verlauf (bestehende Unterlage): Der Stand beim Öffnen wird beim ersten Speichern mit festgehalten', () => {
  const owner = { mode: 'member' as const, member, user }
  const s0 = selfStateFrom(null, member, names(de), NOW); s0.formData.strengths1 = 'von früher'
  const stored = { ...buildSelfDoc(owner, s0, 'completed', '2026', new Date('2026-10-01T08:00:00.000Z')), id: 'alt' } as AppraisalDoc
  const s1 = selfStateFrom(stored, member, names(de), NOW); s1.formData.strengths1 = 'neu'
  const h = nextSelfHistory(stored.versionHistory, stored, buildSelfDoc(owner, s1, 'completed', '2026', NOW), NOW)
  assert.deepEqual(h.map((v) => [(v.formData as Record<string, unknown>).strengths1, v.savedAt]), [['neu', NOW.toISOString()], ['von früher', '2026-10-01T08:00:00.000Z']])
})

// U30: Akte und Suche führen nur dann in den Leser, wenn er den Inhalt zeigt (dieselbe Regel wie TeamSelfReader)
test('selfReadable: abgeschickt liest jeder mit Zugriff, eine begonnene nur HR; ohne Selbstreflexion nichts', () => {
  const doc = (status: string) => ({ id: 's', type: 'self_assessment', status }) as AppraisalDoc
  assert.equal(selfReadable(doc('draft'), false), false)
  assert.equal(selfReadable(doc('draft'), true), true)
  for (const status of ['completed', 'submitted_self']) {
    assert.equal(selfReadable(doc(status), false), true)
    assert.equal(selfReadable(doc(status), true), true)
  }
  // jeder andere Stand gilt wie im Leser als nicht abgeschickt
  assert.equal(selfReadable(doc('in_progress'), false), false)
  assert.equal(selfReadable(doc('in_progress'), true), true)
  assert.equal(selfReadable(null, true), false)
  assert.equal(selfReadable(undefined, false), false)
})
