// Zwillings-Prüfung der Platz-Logik: gleiche Unterlagen, gleicher Platz wie in der bisherigen App.
// Die Originalfunktionen werden direkt aus index.html gelesen. Mit NW_SICHERUNG=<pfad/firestore_readable.json>
// läuft derselbe Vergleich zusätzlich über die echte Sicherung (nur lokal, Ausgabe sind nur Zahlen).
process.env.TZ = process.env.NW_TZ || 'Europe/Rome'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { cycleYear, docYear, memberStatus, reviewYears, yearRange, yearWindow, type AppraisalDoc, type MemberDoc } from './placement.ts'
import { buildGoalsDoc, goalsStateFrom, withSaveMeta, type FormContext } from './documents.ts'
import { ownerForNewDoc } from './goalsBackfill.ts'

const src = readFileSync(fileURLToPath(new URL('../../../index.html', import.meta.url)), 'utf8')
function cut(name: string): string {
  const m = new RegExp('\\n[ \\t]*const ' + name + ' = ').exec(src)
  if (!m) throw new Error('nicht gefunden: ' + name)
  let i = m.index + 1, depth = 0
  const start = i
  while (i < src.length) {
    const c = src[i], n = src[i + 1]
    if (c === '/' && n === '/') { i = src.indexOf('\n', i); continue }
    if (c === '/' && n === '*') { i = src.indexOf('*/', i + 2) + 2; continue }
    if (c === '"' || c === "'" || c === '`') { i++; while (i < src.length && src[i] !== c) { if (src[i] === '\\') i++; i++ } i++; continue }
    if (c === '(' || c === '{' || c === '[') depth++
    else if (c === ')' || c === '}' || c === ']') depth--
    else if (c === ';' && depth === 0) return src.slice(start, i + 1)
    i++
  }
  throw new Error('kein Ende: ' + name)
}
const NAMES = ['nwDocYear', 'nwDateCycleYear', 'nwIsGoalDoc', 'nwCycleYear', 'nwCurrentCycleYear', 'nwDocCycle', 'nwBeurteilungsjahre', 'nwMemberStatus']
const old = vm.runInNewContext(`(function () { let teamAppraisals = [];\n${NAMES.map(cut).join('\n')}\nreturn { ${NAMES.join(', ')} }; })()`,
  { Date, String, Number, Math, Object, Array, JSON, RegExp, Set, isNaN }) as {
    nwDocYear: (a: unknown) => string; nwCycleYear: (a: unknown) => string
    nwMemberStatus: (m: unknown, y: string, s: unknown[]) => Record<string, unknown>
    nwBeurteilungsjahre: (s: unknown[]) => string[]
  }

const SLOTS = ['self', 'selfDigital', 'selfPdf', 'review', 'reviewDigital', 'reviewPdf', 'goals', 'goalsDigital', 'goalsPdf', 'goalsForReview'] as const
const FLAGS = ['goalsForReviewCount', 'meetingDone', 'meetingDoneAt', 'goalMeetingDone', 'goalMeetingDoneAt', 'scheduledAt'] as const
function compare(members: MemberDoc[], docs: AppraisalDoc[]): { checked: number; diffs: string[] } {
  const diffs: string[] = []
  const years = new Set<string>()
  for (const a of docs) {
    if (docYear(a) !== old.nwDocYear(a)) diffs.push(`Jahr ${a.id}`)
    if (cycleYear(a) !== old.nwCycleYear(a)) diffs.push(`Zyklus ${a.id}`)
    const y = Number(cycleYear(a))
    if (y) { years.add(String(y - 1)); years.add(String(y)); years.add(String(y + 1)) }
  }
  if (JSON.stringify(reviewYears(docs)) !== JSON.stringify(old.nwBeurteilungsjahre(docs))) diffs.push('Jahresliste')
  let checked = 0
  for (const m of members) for (const y of years) {
    const a = memberStatus(m, y, docs) as unknown as Record<string, unknown>, b = old.nwMemberStatus(m, y, docs)
    for (const s of SLOTS) { checked++; if (((a[s] as AppraisalDoc | undefined)?.id || null) !== ((b[s] as AppraisalDoc | undefined)?.id || null)) diffs.push(`${m.id}|${y}|${s}`) }
    for (const f of FLAGS) { checked++; if (JSON.stringify(a[f] ?? null) !== JSON.stringify(b[f] ?? null)) diffs.push(`${m.id}|${y}|${f}`) }
  }
  return { checked, diffs }
}

test('Erfundene Unterlagen: Jahr, Zyklus und jedes Feld der Team-Übersicht wie in der bisherigen App', () => {
  const members: MemberDoc[] = [
    { id: 'm1', scheduledAt: '2026-11-20T10:00:00.000Z', meetingDone: true, meetingDoneAt: '2026-01-20T10:00:00.000Z' },
    { id: 'm2', meetingsByYear: { '2026': { reviewDone: true, reviewDoneAt: '2026-11-25', goalDone: false } }, goalMeetingDone: true },
    { id: 'm3' },
  ]
  const d = (id: string, employeeId: string, type: string | undefined, status: string, period: string, createdAt: string, extra: Record<string, unknown> = {}): AppraisalDoc =>
    ({ id, employeeId, type, status, period, createdAt, updatedAt: createdAt, ...extra })
  const docs: AppraisalDoc[] = [
    d('r1', 'm1', 'review', 'completed', '2026', '2026-01-20T09:00:00.000Z'), // im Januar geführt: gehört zu 2025
    d('r2', 'm1', 'review', 'draft', '2026', '2026-11-10T09:00:00.000Z'),
    d('r3', 'm1', 'review', 'draft', '2026', '2026-11-12T09:00:00.000Z'), // zwei Entwürfe: der neuere zählt
    d('g1', 'm1', 'goals', 'completed', '2026', '2026-01-20T09:00:00.000Z', { goals: [{ name: 'A' }, { name: ' ' }, { name: 'B' }] }),
    d('g2', 'm1', 'goals', 'draft', '2027', '2026-11-15T09:00:00.000Z'),
    d('s1', 'm1', 'self_assessment', 'completed', '2026', '2026-11-01T09:00:00.000Z'),
    d('s2', 'm1', 'self_assessment', 'draft', '2026', '2026-11-05T09:00:00.000Z'), // abgeschlossen schlägt Entwurf
    d('p1', 'm2', 'review_pdf', 'pdf_uploaded', '2025', '2025-12-01T09:00:00.000Z', { isPdfUpload: true }),
    d('p2', 'm2', 'self_pdf', 'pdf_uploaded', '2025', '2025-12-02T09:00:00.000Z', { isPdfUpload: true }),
    d('p3', 'm2', 'goals_pdf', 'pdf_uploaded', '2026', '2025-12-03T09:00:00.000Z', { isPdfUpload: true }),
    d('x1', 'm2', undefined, 'completed', '2025', '2025-11-30T09:00:00.000Z'), // alt, ohne Typ: Beurteilung
    d('j1', 'm3', 'review', 'completed', '2026', '2026-06-30T21:30:00.000Z'), // Jahresgrenze: 30.6. 23:30 Ortszeit
    d('j2', 'm3', 'review', 'completed', '2026', '2026-06-30T22:30:00.000Z'), // Jahresgrenze: 1.7. 00:30 Ortszeit
    d('n1', 'm3', 'self', 'draft', '', ''), // ohne Datum und Jahr
    d('o1', 'weg', 'review', 'completed', '2024', '2024-12-01T09:00:00.000Z'), // Mitarbeiter fehlt
  ]
  const r = compare(members, docs)
  assert.deepEqual(r.diffs, [])
  assert.ok(r.checked > 100)
  assert.equal(cycleYear(docs[0]), '2025')
  assert.equal(cycleYear(docs[3]), '2026')
  assert.equal(memberStatus(members[0], '2026', docs).reviewDigital?.id, 'r3')
  assert.equal(memberStatus(members[0], '2026', docs).selfDigital?.id, 's1')
  assert.equal(memberStatus(members[0], '2026', docs).goalsForReviewCount, 2)
  assert.deepEqual([cycleYear(docs[11]), cycleYear(docs[12])], ['2025', '2026'])
})

test('Ziele-Nachtrag Z1: eine Zielvereinbarung, die HR im Namen der Führungskraft anlegt, steht in beiden Apps am selben Platz', () => {
  // nachträglich angelegt (März 2027) für das Jahr 2026; daneben ein PDF für dasselbe Jahr und die Beurteilung 2026
  const now = new Date('2027-03-01T10:00:00.000Z')
  const m: MemberDoc = { id: 'm9', name: 'Clara Beispiel', userId: 'uidA', ownerEmail: 'test.fk.anna@niederwiesergroup.com' }
  const owner = ownerForNewDoc({ kind: 'goals', on: true, userUid: 'uidHR', isHr: true, isCoAssessor: false, isNew: true, member: m, profile: { fullName: 'Anna Testleiterin' }, docs: [], fallbackName: 'HR Test' })
  const c: FormContext = { employee: m, period: '2026', appraisalId: 'goal_' + now.getTime(), existing: null, managerId: owner.managerId, managerName: owner.managerName, onBehalf: owner.onBehalf, noOwner: owner.noOwner }
  const s = goalsStateFrom(c, now)
  s.goals[0].name = 'Lieferzeiten halten'
  const zv = withSaveMeta(buildGoalsDoc(c, s, 'draft', now), null, { uid: 'uidHR', email: 'hr@test.local' }, now)
  assert.deepEqual([zv.userId, zv.managerId, zv.employeeId, zv.type, zv.period], ['uidA', 'uidA', 'm9', 'goals', '2026'])
  const pdf: AppraisalDoc = { id: 'p9', employeeId: 'm9', type: 'goals_pdf', status: 'pdf_uploaded', period: '2026', createdAt: '2025-12-03T09:00:00.000Z', isPdfUpload: true, userId: 'uidHR' }
  const review: AppraisalDoc = { id: 'r9', employeeId: 'm9', type: 'review', status: 'draft', period: '2026', createdAt: '2026-11-10T09:00:00.000Z', userId: 'uidA', managerId: 'uidA' }
  const docs = [zv, pdf, review]
  const r = compare([m], docs)
  assert.deepEqual(r.diffs, [])
  assert.equal(cycleYear(zv), '2026') // das Anlagedatum spielt für eine Zielvereinbarung keine Rolle
  assert.equal(memberStatus(m, '2025', docs).goalsDigital?.id, zv.id) // Zyklus 2025, Spalte „Zielvereinbarung 2026“
  assert.equal(memberStatus(m, '2025', docs).goalsPdf?.id, 'p9') // das PDF bleibt an seinem Platz
  assert.equal(memberStatus(m, '2026', docs).goalsForReview?.id, zv.id) // in der Beurteilung 2026
  assert.equal(memberStatus(m, '2026', docs).goalsForReviewCount, 1)
  assert.equal(memberStatus(m, '2026', docs).reviewDigital?.id, 'r9')
})

const backup = process.env.NW_SICHERUNG
test('Sicherung: jede Unterlage und jedes Feld der Team-Übersicht wie in der bisherigen App', { skip: !backup || !existsSync(backup) ? 'NW_SICHERUNG nicht gesetzt' : false }, () => {
  const data = JSON.parse(readFileSync(backup as string, 'utf8')) as { teamMembers: Record<string, unknown>[]; teamAppraisals: Record<string, unknown>[] }
  const members = data.teamMembers.map((m) => ({ ...m, id: String(m.id || m._id) })) as MemberDoc[]
  const docs = data.teamAppraisals.map((a) => ({ ...a, id: String(a.id || a._id) })) as AppraisalDoc[]
  const r = compare(members, docs)
  console.log(`Sicherung: ${docs.length} Unterlagen, ${members.length} Mitarbeiter-Einträge, ${r.checked} Felder verglichen, ${r.diffs.length} Abweichungen`)
  assert.equal(r.diffs.length, 0)
})

test('Jahres-Leiste: lückenlos bis zum laufenden Jahr, künftige Jahre mit Unterlagen dabei; Ausschnitt um das gewählte Jahr', () => {
  assert.deepEqual(yearRange(['2023', '2025'], '2026'), ['2023', '2024', '2025', '2026'])
  assert.deepEqual(yearRange(['2027'], '2026'), ['2026', '2027'])
  assert.deepEqual(yearRange([], '2026'), ['2026'])
  assert.deepEqual(yearRange(['x', ''], '2026'), ['2026'])
  const long = yearRange(['2020'], '2030')
  assert.deepEqual(yearWindow(long, '2030'), ['2026', '2027', '2028', '2029', '2030'])
  assert.deepEqual(yearWindow(long, '2020'), ['2020', '2021', '2022', '2023', '2024'])
  assert.deepEqual(yearWindow(long, '2025'), ['2023', '2024', '2025', '2026', '2027'])
  assert.deepEqual(yearWindow(['2025', '2026'], '2026'), ['2025', '2026'])
})
