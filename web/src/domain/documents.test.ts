// Unterlagen bauen: dieselbe Form wie die bisherige App. Mit NW_SICHERUNG=<pfad> zusätzlich ein Rundlauf über die
// echte Sicherung (öffnen und unverändert wieder bauen); Ausgabe sind nur Zahlen.
process.env.TZ = 'Europe/Rome'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { AppraisalDoc } from './placement.ts'
import { CORE_IDS, LEAD_IDS } from './gps.ts'
import {
  agreementGoalsAsRows, buildGoalsDoc, buildReviewDoc, completionCheck, displayNameOf, goalsStateFrom, nextVersionHistory, reviewStateFrom, reviewStateFromVersion,
  scheduleFromForm, withSaveMeta, type FormContext, cleanReason, reviewContentChanged, devGoalsFromMeasures, missingMeasures, latestReview, measuresOf } from './documents.ts'
import { ownerForNewDoc } from './goalsBackfill.ts'

const NOW = new Date('2026-11-29T10:00:00.000Z')
const member = { id: 'm1', name: 'Clara Beispiel', position: 'Einkauf' }
const ctx = (existing: AppraisalDoc | null, extra: Partial<FormContext> = {}): FormContext =>
  ({ employee: member, period: '2027', appraisalId: existing?.id || 'goal_1', existing, managerId: 'uidA', managerName: 'Anna Testleiterin', ...extra })

test('Kennungen der Kompetenzen stimmen mit der bisherigen App überein', () => {
  const src = readFileSync(fileURLToPath(new URL('../../../index.html', import.meta.url)), 'utf8')
  const ids = (name: string) => { const a = src.indexOf(`const ${name} = [`); return [...src.slice(a, src.indexOf('];', a)).matchAll(/id: '([a-z]+)'/g)].map((m) => m[1]) }
  assert.deepEqual([...CORE_IDS], ids('CORE_COMPETENCIES_CALC'))
  assert.deepEqual([...LEAD_IDS], ids('LEADERSHIP_COMPETENCIES_CALC'))
})

test('Neue Zielvereinbarung: Vorbelegung und gespeicherte Form wie in der bisherigen App', () => {
  const s = goalsStateFrom(ctx(null), NOW)
  assert.deepEqual(s.formData, { employee: 'Clara Beispiel', position: 'Einkauf', manager: 'Anna Testleiterin', date: '2026-11-29', plannedBonus: '' })
  assert.deepEqual(s.goals.map((g) => [g.id, g.weight, g.type]), [[101, 60, 'performance'], [102, 40, 'performance']])
  s.goals[0].name = 'Lieferanten erweitern'
  const doc = buildGoalsDoc(ctx(null), s, 'draft', NOW)
  assert.deepEqual(Object.keys(doc).sort(), ['createdAt', 'devGoals', 'devPlan', 'employeeId', 'employeeName', 'formData', 'goals', 'gpsScore', 'id', 'managerId', 'managerName', 'period', 'position', 'status', 'type', 'updatedAt', 'wasScore', 'wieCoreScore', 'wieLeaderScore'])
  assert.deepEqual([doc.id, doc.type, doc.employeeId, doc.period, doc.status, doc.managerId, doc.managerName, doc.gpsScore], ['goal_1', 'goals', 'm1', '2027', 'draft', 'uidA', 'Anna Testleiterin', 0])
  assert.equal(doc.createdAt, NOW.toISOString())
})

test('Bestehende Zielvereinbarung: Anlagedatum, Führungskraft und unbekannte Felder der Ziele bleiben', () => {
  const stored: AppraisalDoc = { id: 'goal_9', type: 'goals', status: 'completed', period: '2026', employeeId: 'm1', employeeName: 'Clara B.', position: 'Alt', createdAt: '2026-01-10T09:00:00.000Z', updatedAt: '2026-01-12T09:00:00.000Z',
    managerId: 'uidB', managerName: 'Bernd', goals: [{ id: 7, name: 'A', weight: '100', target: 'x', type: 'performance', extra: 'bleibt' }], devGoals: [], devPlan: [], formData: { manager: 'Bernd T.', plannedBonus: '3000' } }
  const c = ctx(stored, { period: '2026' })
  const s = goalsStateFrom(c, NOW)
  assert.deepEqual([s.formData.employee, s.formData.position, s.formData.manager, s.formData.date, s.formData.plannedBonus], ['Clara B.', 'Alt', 'Bernd T.', '2026-01-12', '3000'])
  assert.equal(s.devGoals.length, 1) // leere Liste wird zur einen leeren Zeile
  const doc = buildGoalsDoc(c, s, 'completed', NOW)
  assert.deepEqual([doc.createdAt, doc.managerId, doc.managerName, doc.period], ['2026-01-10T09:00:00.000Z', 'uidB', 'Bernd', '2026'])
  assert.deepEqual(doc.goals, stored.goals)
})

test('Beurteilung: Stufen, Kennzahlen und Versionsverlauf', () => {
  const c = ctx(null, { period: '2026', appraisalId: 'appr_1' })
  const s = reviewStateFrom(c, NOW)
  assert.deepEqual(s.core.map((x) => x.rating), [3, 3, 3, 3, 3])
  assert.deepEqual(s.careerChecks, [false, false, false, false, false])
  s.goals = [{ id: 1, name: 'A', weight: 60, achievement: 115 }, { id: 2, name: 'B', weight: 40, achievement: 95 }]
  s.core = s.core.map((x, i) => ({ ...x, rating: [4, 3, 4, 3, 4][i], comment: i === 0 ? 'sicher' : '' }))
  const doc = buildReviewDoc(c, s, 'completed', NOW)
  assert.deepEqual([doc.wasScore, doc.wieCoreScore, doc.gpsScore].map((n) => Number(n).toFixed(2)), ['3.60', '3.60', '3.60'])
  assert.deepEqual(doc.coreScores, { fach: 4, komm: 3, prob: 4, adapt: 3, orga: 4 })
  assert.deepEqual((doc.coreComments as Record<string, string>).fach, 'sicher')
  assert.deepEqual(doc.versionHistory, [])
  assert.equal(doc.includeLeadership, false)
  // zweites Speichern: der bisherige Stand wandert in den Verlauf
  const c2 = ctx({ ...doc, userId: 'uidA' }, { period: '2026', appraisalId: 'appr_1' })
  const s2 = reviewStateFrom(c2, NOW)
  assert.deepEqual(s2.goals, s.goals)
  s2.isLeader = true
  const doc2 = buildReviewDoc(c2, s2, 'completed', NOW)
  const hist = doc2.versionHistory as Record<string, unknown>[]
  assert.equal(hist.length, 1)
  assert.deepEqual([hist[0].savedStatus, Number(hist[0].gpsScore).toFixed(2)], ['completed', '3.60'])
  assert.equal(Number(doc2.gpsScore).toFixed(2), '3.45') // 0,5 × 3,6 + 0,25 × 3,6 + 0,25 × 3,0
  // unverändert erneut gespeichert: kein weiterer Eintrag
  assert.equal(nextVersionHistory({ ...doc2 }, NOW).length, 2)
  assert.equal(nextVersionHistory({ ...doc, versionHistory: [hist[0]] }, NOW).length, 1)
})

test('Abschluss-Prüfung: Gewichte ungleich 100 % sperren, Lücken werden genannt', () => {
  const g = (name: string, weight: number, achievement?: number) => ({ id: 1, name, weight, achievement })
  assert.equal(completionCheck('goals', [g('A', 60), g('B', 30)], [{ name: 'x' }]).blockedTotal, 90)
  assert.equal(completionCheck('goals', [g('', 60), g('', 40)], [{ name: '' }]).blockedTotal, null) // ohne benannte Ziele nicht gesperrt
  const r = completionCheck('review', [g('A', 60, 110), g('B', 40), g('', 0)], [{ measure: '' }])
  assert.deepEqual([r.blockedTotal, r.noGoals, r.unnamedWeighted, r.noAchievement, r.named, r.noDevelopment], [null, false, 0, 1, 2, true])
  assert.equal(completionCheck('goals', [g('A', 100)], null).noDevelopment, false)
})

test('Speichern: Eigentümer bleibt, Termin nur im laufenden Jahr und nicht über einen von Hand gesetzten', () => {
  const doc = buildGoalsDoc(ctx(null), goalsStateFrom(ctx(null), NOW), 'draft', NOW)
  assert.equal(withSaveMeta(doc, null, { uid: 'uidX', email: 'x@y' }, NOW).userId, 'uidA') // Führungskraft aus dem Bogen
  assert.equal(withSaveMeta(doc, { id: 'goal_1', userId: 'uidOwner' }, { uid: 'uidX' }, NOW).userId, 'uidOwner')
  assert.equal(withSaveMeta({ ...doc, managerId: null }, null, { uid: 'uidX' }, NOW).managerId, 'uidX')
  assert.equal(displayNameOf({ email: 'd.andrisani@niederwiesergroup.com' }), 'D Andrisani')
  const real = Date
  // „heute“ festhalten: das laufende Beurteilungsjahr hängt am Datum
  globalThis.Date = class extends real { constructor(...a: unknown[]) { if (a.length) super(...(a as [string])); else super(NOW.getTime()) } static now() { return NOW.getTime() } } as DateConstructor
  try {
    const cur = { ...doc, period: '2027', formData: { ...(doc.formData as object), date: '2026-12-05' } } // Ziele 2027 gehören zum Beurteilungsjahr 2026
    assert.equal(scheduleFromForm(cur, null, { id: 'm1' }, NOW), new real('2026-12-05T10:00:00').toISOString())
    assert.equal(scheduleFromForm(cur, cur, { id: 'm1', scheduledAt: '2026-12-01T09:00:00.000Z', scheduledSource: 'manual' }, NOW), null) // Datum unverändert, Termin von Hand
    assert.equal(scheduleFromForm({ ...cur, period: '2025' }, null, { id: 'm1' }, NOW), null) // anderes Jahr
    assert.equal(scheduleFromForm({ ...cur, formData: { date: '' } }, null, { id: 'm1' }, NOW), null)
  } finally { globalThis.Date = real }
})

test('Ziele-Nachtrag Z1: HR legt eine Zielvereinbarung an, gespeichert gehört sie der Führungskraft; vorhandene Besitzer bleiben', () => {
  const hr = { uid: 'uidHR', email: 'hr@test.local' }
  const input = { kind: 'goals' as const, on: true, userUid: 'uidHR', isHr: true, isCoAssessor: false, isNew: true, member: { ...member, userId: 'uidA' }, profile: { fullName: 'Anna Testleiterin' }, docs: [], fallbackName: 'HR Test' }
  const owner = ownerForNewDoc(input)
  const c = ctx(null, { managerId: owner.managerId, managerName: owner.managerName, onBehalf: owner.onBehalf, noOwner: owner.noOwner })
  const s = goalsStateFrom(c, NOW)
  assert.equal(s.formData.manager, 'Anna Testleiterin')
  const doc = buildGoalsDoc(c, s, 'draft', NOW)
  // Laufzeit-Angaben des Bogens werden nie gespeichert; die Form bleibt die der bisherigen App
  assert.equal('onBehalf' in doc, false)
  assert.equal('noOwner' in doc, false)
  assert.deepEqual(Object.keys(doc).sort(), Object.keys(buildGoalsDoc(ctx(null), goalsStateFrom(ctx(null), NOW), 'draft', NOW)).sort())
  const saved = withSaveMeta(doc, null, hr, NOW)
  assert.deepEqual([saved.userId, saved.managerId, saved.managerName, (saved.formData as Record<string, unknown>).manager, saved.lastEditedBy], ['uidA', 'uidA', 'Anna Testleiterin', 'Anna Testleiterin', 'hr@test.local'])
  // gespeichert und danach von jemand anderem geändert: der gespeicherte Besitzer bleibt
  assert.equal(withSaveMeta({ ...doc, managerId: 'uidA' }, { id: doc.id, userId: 'uidX' }, hr, NOW).userId, 'uidX')
  // Altbestand ohne verknüpfte Führungskraft: Besitz bei HR wie heute, Feld „Führungskraft“ und managerName leer
  const alt = ownerForNewDoc({ ...input, member: { ...member } })
  const ca = ctx(null, { managerId: alt.managerId, managerName: alt.managerName, onBehalf: alt.onBehalf, noOwner: alt.noOwner })
  const sa = goalsStateFrom(ca, NOW)
  assert.equal(sa.formData.manager, '')
  const da = withSaveMeta(buildGoalsDoc(ca, sa, 'draft', NOW), null, hr, NOW)
  assert.deepEqual([da.userId, da.managerId, da.managerName], ['uidHR', 'uidHR', ''])
  // trägt HR den Namen selbst ein, steht er wie bisher auch in managerName
  const typed = withSaveMeta(buildGoalsDoc(ca, { ...sa, formData: { ...sa.formData, manager: 'Lea Leitung' } }, 'draft', NOW), null, hr, NOW)
  assert.deepEqual([typed.userId, typed.managerName], ['uidHR', 'Lea Leitung'])
  // vorhandene Alt-Unterlage ohne userId und managerId (isNew false): keine Korrektur, gespeichert wie heute
  const old: AppraisalDoc = { id: 'goal_7', type: 'goals', status: 'draft', period: '2027', employeeId: 'm1', managerName: 'Testleitung', goals: [], formData: {} }
  const kept = ownerForNewDoc({ ...input, isNew: false })
  assert.deepEqual(kept, { managerId: 'uidHR', managerName: 'HR Test', onBehalf: false, noOwner: false })
  const co = ctx(old, { period: '2027', managerId: kept.managerId, managerName: kept.managerName })
  const dOld = withSaveMeta(buildGoalsDoc(co, goalsStateFrom(co, NOW), 'draft', NOW), old, hr, NOW)
  assert.deepEqual([dOld.userId, dOld.managerId, dOld.managerName], ['uidHR', 'uidHR', 'Testleitung'])
  // ohne Schalter: genau wie heute
  const off = ownerForNewDoc({ ...input, on: false })
  const coff = ctx(null, { managerId: off.managerId, managerName: off.managerName })
  const doff = withSaveMeta(buildGoalsDoc(coff, goalsStateFrom(coff, NOW), 'draft', NOW), null, hr, NOW)
  assert.deepEqual([doff.userId, doff.managerId, doff.managerName], ['uidHR', 'uidHR', 'HR Test'])
})

test('Besitzer Beurteilung B1 (Absicherung, schon vor B1 grün): neue Beurteilung im Namen der Führungskraft; vorhandene Besitzer bleiben', () => {
  const hr = { uid: 'uidHR', email: 'hr@test.local' }
  // So liefert useFormContext eine neue Beurteilung, die HR mit Schalter anlegt
  const c = ctx(null, { appraisalId: 'appr_1', period: '2026', managerId: 'uidA', managerName: 'Anna Testleiterin', onBehalf: true })
  const s = reviewStateFrom(c, NOW)
  assert.equal(s.formData.manager, 'Anna Testleiterin')
  const doc = buildReviewDoc(c, s, 'draft', NOW)
  assert.deepEqual([doc.managerId, doc.managerName], ['uidA', 'Anna Testleiterin'])
  // Laufzeit-Angaben des Bogens werden nie gespeichert; die Form bleibt die der bisherigen App
  assert.equal('onBehalf' in doc, false)
  assert.equal('noOwner' in doc, false)
  const plain = ctx(null, { appraisalId: 'appr_1', period: '2026' })
  assert.deepEqual(Object.keys(doc).sort(), Object.keys(buildReviewDoc(plain, reviewStateFrom(plain, NOW), 'draft', NOW)).sort())
  // HR speichert zum ersten Mal: Besitzer ist die Führungskraft; danach bleibt der gespeicherte Besitzer
  assert.equal(withSaveMeta(doc, null, hr, NOW).userId, 'uidA')
  assert.equal(withSaveMeta(doc, { id: doc.id, userId: 'uidX' }, hr, NOW).userId, 'uidX')
  // vorhandene Beurteilung mit Besitzer: bleibt, auch wenn ctx die Führungskraft nennt
  const ex: AppraisalDoc = { id: 'appr_9', type: 'review', status: 'draft', period: '2026', employeeId: 'm1', userId: 'uidY', managerId: 'uidY', managerName: 'Alt', goals: [], formData: { manager: 'Alt' } }
  const ce = ctx(ex, { managerId: 'uidA', managerName: 'Anna Testleiterin', onBehalf: true })
  const de = withSaveMeta(buildReviewDoc(ce, reviewStateFrom(ce, NOW), 'draft', NOW), ex, hr, NOW)
  assert.deepEqual([de.userId, de.managerId, de.managerName, (de.formData as Record<string, unknown>).manager], ['uidY', 'uidY', 'Alt', 'Alt'])
  // vorhandene Alt-Beurteilung ohne managerId und userId: useFormContext liefert dann (isNew false) die HR-Kennung,
  // gespeichert wird wie heute mit HR. Deshalb greift die Korrektur nur bei neuer Unterlage.
  const old: AppraisalDoc = { id: 'appr_8', type: 'review', status: 'draft', period: '2026', employeeId: 'm1', managerName: 'Testleitung', goals: [], formData: {} }
  const co = ctx(old, { managerId: 'uidHR', managerName: 'HR Test' })
  const dOld = withSaveMeta(buildReviewDoc(co, reviewStateFrom(co, NOW), 'draft', NOW), old, hr, NOW)
  assert.deepEqual([dOld.userId, dOld.managerId, dOld.managerName], ['uidHR', 'uidHR', 'Testleitung'])
})

test('Ziele übernehmen: Zeilen aus der Vereinbarung, bewertete gleichnamige Ziele behalten ihre Erreichung', () => {
  const agreement: AppraisalDoc = { id: 'g', goals: [{ id: 1, name: 'Ausschuss senken', weight: '70', target: 'x' }, { id: 2, name: ' ', weight: 10 }, { id: 3, name: 'Schulung', weight: 30 }] }
  const rows = agreementGoalsAsRows(agreement, [{ id: 9, name: 'ausschuss senken ', weight: 50, achievement: 120, comment: 'gut' }], 1000)
  assert.deepEqual(rows, [{ id: 1000, name: 'Ausschuss senken', weight: 70, achievement: 120, comment: 'gut' }, { id: 1001, name: 'Schulung', weight: 30, achievement: 0, comment: '' }])
  assert.deepEqual(agreementGoalsAsRows(null, []), [])
})

const backup = process.env.NW_SICHERUNG
test('Sicherung: jede Zielvereinbarung und Beurteilung öffnen und unverändert bauen', { skip: !backup || !existsSync(backup) ? 'NW_SICHERUNG nicht gesetzt' : false }, () => {
  const data = JSON.parse(readFileSync(backup as string, 'utf8')) as { teamMembers: Record<string, unknown>[]; teamAppraisals: Record<string, unknown>[] }
  const members = new Map(data.teamMembers.map((m) => [String(m.id || m._id), m]))
  const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)
  let goals = 0, reviews = 0, content = 0, score = 0, scoreDone = 0
  for (const raw of data.teamAppraisals) {
    const ex = { ...raw, id: String(raw.id || raw._id) } as AppraisalDoc
    const m = members.get(String(ex.employeeId))
    const c: FormContext = { employee: { id: String(ex.employeeId || ''), name: m?.name as string, position: m?.position as string }, period: ex.period as string, appraisalId: ex.id, existing: ex, managerId: null, managerName: '' }
    if (ex.type === 'goals') {
      goals++
      const d = buildGoalsDoc(c, goalsStateFrom(c, NOW), ex.status as 'draft', NOW)
      const keepGoals = !Array.isArray(ex.goals) || ex.goals.length === 0 || same(d.goals, ex.goals)
      const keepDev = !Array.isArray(ex.devGoals) || ex.devGoals.length === 0 || same(d.devGoals, ex.devGoals)
      if (!keepGoals || !keepDev || d.createdAt !== ex.createdAt || !same(d.period, ex.period) || d.employeeId !== ex.employeeId) content++
    } else if (ex.type === 'review') {
      reviews++
      const d = buildReviewDoc(c, reviewStateFrom(c, NOW), ex.status as 'draft', NOW)
      const fd = (ex.formData || {}) as Record<string, unknown>, nd = d.formData as Record<string, unknown>
      const fdKept = Object.keys(nd).every((k) => fd[k] === undefined || ['employee', 'position', 'manager', 'date'].includes(k) || same(nd[k], fd[k]))
      const scoresKept = !ex.coreScores || CORE_IDS.every((id) => (ex.coreScores as Record<string, unknown>)[id] === undefined || (d.coreScores as Record<string, unknown>)[id] === (ex.coreScores as Record<string, unknown>)[id])
      if ((Array.isArray(ex.goals) && !same(d.goals, ex.goals)) || !fdKept || !scoresKept || d.createdAt !== ex.createdAt || !same(d.period, ex.period)) content++
      if (ex.status === 'completed') { scoreDone++; if (Math.abs(Number(d.gpsScore) - Number(ex.gpsScore)) > 0.005) score++ }
    }
  }
  console.log(`Sicherung: ${goals} Zielvereinbarungen und ${reviews} Beurteilungen geöffnet und neu gebaut; Inhalt verändert: ${content}; GPS anders berechnet als gespeichert: ${score} von ${scoreDone} abgeschlossenen`)
  assert.equal(content, 0)
})

test('Maßnahmen aus der letzten Beurteilung als Entwicklungsziele', () => {
  const docs = [{ id: 'a', type: 'review', createdAt: '2025-01-01', devPlan: [{ id: 1, measure: 'alt', responsible: '', deadline: '' }] }, { id: 'b', type: 'review', createdAt: '2026-01-01', devPlan: [{ id: 1, measure: 'Schulung', responsible: 'HR', deadline: '2026-03-31' }, { id: 2, measure: '', responsible: '', deadline: '' }] }, { id: 'c', type: 'goals', createdAt: '2027-01-01' }]
  const r = latestReview(docs)
  assert.equal(r?.id, 'b')
  assert.deepEqual(measuresOf(r).map((d) => d.measure), ['Schulung'])
  assert.deepEqual(devGoalsFromMeasures([{ id: 301, name: '', target: '', deadline: '', category: 'skill' }, { id: 5, name: 'Bleibt', target: 't', deadline: '', category: 'leadership' }], measuresOf(r), 1000),
    [{ id: 5, name: 'Bleibt', target: 't', deadline: '', category: 'leadership' }, { id: 1000, name: 'Schulung', target: '', deadline: '2026-03-31', category: 'skill' }])
  assert.equal(latestReview([]), null)
  assert.deepEqual(measuresOf(null), [])
})

test('HR ändert eine abgeschlossene Beurteilung: nur inhaltliche Änderungen zählen; die Begründung steht am gesicherten Stand', () => {
  const ex = { id: 'r', type: 'review', status: 'completed', gpsScore: 3.5, goals: [{ id: 1, name: 'A', weight: 100, achievement: 100 }], coreScores: { fach: 4 }, coreComments: { fach: 'gut', komm: '' }, formData: { employee: 'Clara', strengths1: '' }, careerChecks: [false, false], devPlan: [{ id: 201, measure: '', responsible: '', deadline: '' }] }
  // geöffnet und unverändert gespeichert: ergänzte Leerwerte und Zeilen-Nummern sind keine Änderung
  const reopened = { ...ex, goals: [{ id: 99, name: 'A', weight: '100', achievement: 100, comment: '' }], coreComments: { fach: 'gut' }, leaderScores: {}, leaderComments: {}, formData: { employee: 'Clara', strengths1: '', strengths2: '', feedbackQ7: 0 }, careerChecks: [false, false, false], devPlan: [] }
  assert.equal(reviewContentChanged(ex, reopened), false)
  assert.equal(reviewContentChanged(ex, { ...reopened, coreComments: { fach: 'sehr gut' } }), true)
  assert.equal(reviewContentChanged(ex, { ...reopened, careerChecks: [false, true] }), true)
  assert.deepEqual([cleanReason('  zu kurz '), cleanReason('  Tippfehler   im Ziel korrigiert ')], [null, 'Tippfehler im Ziel korrigiert'])
  const h = nextVersionHistory({ ...ex, versionHistory: [{ gpsScore: 3.5, goals: ex.goals, coreScores: ex.coreScores }] }, NOW, { reason: 'Tippfehler im Ziel korrigiert', by: 'hr@x' }) as Record<string, unknown>[]
  assert.equal(h.length, 2) // ohne Begründung wäre der gleiche Stand nicht noch einmal gesichert worden
  assert.deepEqual([h[0].changeReason, h[0].changedBy, h[0].changedByRole, h[1].changeReason], ['Tippfehler im Ziel korrigiert', 'hr@x', 'hr', undefined])
})

test('Frühere Fassung zurückholen: Bogen zeigt die Fassung, der Stand davor bleibt im Verlauf, nichts geht verloren', () => {
  // erste Fassung speichern, dann ändern und wieder speichern
  const s1 = reviewStateFrom(ctx(null, { appraisalId: 'rev_1' }), NOW)
  s1.goals = [{ id: 1, name: 'Umsatz', weight: 100, achievement: 80 }]
  s1.core[0] = { ...s1.core[0], rating: 2, comment: 'erste Sicht' }
  s1.formData.strengths1 = 'Ausdauer'
  const d1 = buildReviewDoc(ctx(null, { appraisalId: 'rev_1' }), s1, 'draft', NOW)
  const s2 = reviewStateFrom(ctx(d1), NOW)
  s2.goals = [{ id: 1, name: 'Umsatz', weight: 100, achievement: 120 }]
  s2.core[0] = { ...s2.core[0], rating: 5, comment: 'zweite Sicht' }
  s2.formData.strengths1 = 'Tempo'
  const d2 = buildReviewDoc(ctx(d1), s2, 'draft', new Date('2026-11-30T10:00:00.000Z'))
  const hist = d2.versionHistory as Record<string, unknown>[]
  assert.equal(hist.length, 1)
  // zurückholen: Der Bogen trägt wieder die erste Fassung, Führungs-Schalter und Stammdaten bleiben
  const back = reviewStateFromVersion(ctx(d2), reviewStateFrom(ctx(d2), NOW), hist[0])
  assert.equal(back.goals[0].achievement, 80)
  assert.deepEqual([back.core[0].rating, back.core[0].comment, back.formData.strengths1], [2, 'erste Sicht', 'Ausdauer'])
  assert.equal(back.formData.employee, 'Clara Beispiel')
  assert.notEqual(back.goals, hist[0].goals) // Kopie, der Verlauf wird nicht mitverändert
  // speichern: Der Stand vor dem Zurückholen steht vorn im Verlauf und trägt den Vermerk; die alte Fassung bleibt
  const d3 = buildReviewDoc(ctx(d2), back, 'draft', new Date('2026-12-01T10:00:00.000Z'), undefined, String(hist[0].savedAt))
  const h3 = d3.versionHistory as Record<string, unknown>[]
  assert.equal(h3.length, 2)
  assert.equal(h3[0].replacedByVersionOf, hist[0].savedAt)
  assert.deepEqual((h3[0].coreScores as Record<string, unknown>)[s1.core[0].id], 5)
  assert.deepEqual(h3[1], hist[0])
  assert.equal((d3.coreScores as Record<string, unknown>)[s1.core[0].id], 2)
  // auch wenn sich nur ein Text unterscheidet, bleibt der Stand davor erhalten
  const onlyText = reviewStateFrom(ctx(d3), NOW); onlyText.formData.strengths1 = 'nur Text'
  const d4 = buildReviewDoc(ctx(d3), onlyText, 'draft', NOW)
  const d5 = buildReviewDoc(ctx(d4), reviewStateFromVersion(ctx(d4), reviewStateFrom(ctx(d4), NOW), h3[1]), 'draft', NOW, undefined, String(h3[1].savedAt))
  assert.equal(((d5.versionHistory as Record<string, unknown>[])[0].formData as Record<string, unknown>).strengths1, 'nur Text')
})

test('Frühere Fassung ohne Karriere und Maßnahmen (ältere Einträge): diese Teile bleiben, wie sie im Bogen stehen', () => {
  const s = reviewStateFrom(ctx(null, { appraisalId: 'rev_2' }), NOW)
  s.careerChecks = [true, false, false, false, false]; s.devPlan = [{ id: 201, measure: 'Kurs', responsible: 'HR', deadline: '' }]
  const back = reviewStateFromVersion(ctx(null, { appraisalId: 'rev_2' }), s, { savedAt: NOW.toISOString(), goals: [{ id: 1, name: 'Alt', weight: 100, achievement: 100 }], coreScores: { [s.core[0].id]: 4 }, careerChecks: null, devPlan: null })
  assert.deepEqual(back.careerChecks, [true, false, false, false, false])
  assert.equal(back.devPlan[0].measure, 'Kurs')
  assert.equal(back.goals[0].name, 'Alt')
  assert.equal(back.core[0].rating, 4)
})

test('„Alle übernehmen“: nur Maßnahmen, die noch nicht als Entwicklungsziel dastehen', () => {
  const m = [{ id: 1, measure: 'Schulung', responsible: '', deadline: '' }, { id: 2, measure: ' Coaching ', responsible: '', deadline: '' }, { id: 3, measure: '', responsible: '', deadline: '' }]
  assert.deepEqual(missingMeasures([], m).map((d) => d.id), [1, 2])
  assert.deepEqual(missingMeasures([{ id: 9, name: 'schulung ', target: '', deadline: '', category: 'skill' }], m).map((d) => d.id), [2])
  assert.deepEqual(missingMeasures([{ id: 9, name: 'Schulung', target: '', deadline: '', category: 'skill' }, { id: 8, name: 'Coaching', target: '', deadline: '', category: 'skill' }], m), [])
})
