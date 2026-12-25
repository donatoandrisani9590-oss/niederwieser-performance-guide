import { test } from 'node:test'
import assert from 'node:assert/strict'
import { handoverCsv, handoverFile, handoverRows, type HandoverRow } from './handover.ts'
import type { AppraisalDoc, MemberDoc } from './placement.ts'
import { readCopy } from './reviewChanges.ts'

const NAMES = { core: ['Fach', 'Komm', 'Problem', 'Anpassung', 'Orga'], lead: ['Führen', 'Strategie', 'Entscheiden', 'Umsetzen', 'Beteiligte'], career: ['Zufrieden', 'Fachkarriere', 'Führungskarriere'] }
const D = 'niederwiesergroup.com'
const clara: MemberDoc = { id: 'm1', name: 'Clara Beispiel', email: `C.Beispiel@${D} `, position: 'Einkauf', userId: 'u1', accessCode: 'GEHEIM-CODE' }
const users = [{ id: 'u1', uid: 'u1', email: `Anna@${D}`, fullName: 'Anna Leitung' }]
const CORE = { fach: 4, komm: 3, prob: 4, adapt: 3, orga: 5 }
const LEAD = { lead: 4, strat: 3, decide: 4, exec: 3, stake: 4 }

// Alles, was nie hinausgehen darf, trägt in den Testdaten das Wort VERBOTEN oder die Zahl 77123
// Freigegeben heißt: Die Lese-Fassung der Person (sharedSnapshot) ist der Stand der Unterlage
const review = (x: Record<string, unknown> = {}): AppraisalDoc => { const d = unreleased(x); return { ...d, sharedWithEmployee: true, sharedSnapshot: readCopy(d), ...x } }
const unreleased = (x: Record<string, unknown> = {}): AppraisalDoc => ({
  id: 'r1', type: 'review', status: 'completed', period: '2026', employeeId: 'm1', employeeName: 'Clara Beispiel', position: 'Einkauf', managerId: 'u1', managerName: 'Anna Leitung', userId: 'u1',
  createdAt: '2026-11-01T08:00:00.000Z', updatedAt: '2026-11-20T09:00:00.000Z',
  goals: [{ id: 1, name: 'Lieferanten', weight: 60, target: '3 neue', achievement: 110, comment: 'übertroffen', privateNote: 'VERBOTEN' }, { id: 2, name: 'Durchlauf', weight: '40', achievement: '90' }, { id: 3, name: ' ', weight: 0 }],
  coreScores: CORE, coreComments: { fach: 'sehr sicher' }, leaderScores: LEAD, leaderComments: { lead: 'klar' }, includeLeadership: false,
  wasScore: 3.6, wieCoreScore: 3.8, gpsScore: 3.7, totalBonus: 77123, totalPayout: 77123,
  formData: {
    employee: 'Clara Beispiel', position: 'Einkauf', manager: 'Anna Leitung', date: '2026-11-18', strengths1: 'Verhandeln', strengths2: 'ruhig', careerComment: 'will wachsen', wishesNextYear: 'mehr Verantwortung',
    plannedBonus: '77123', bonusTopUp: 77123, bonusTopUpReason: 'VERBOTEN Begründung', feedbackQ1: 'VERBOTEN 1', feedbackQ2: 'VERBOTEN 2', feedbackQ6: 'VERBOTEN 6', feedbackQ7: 77123, feedbackManager: 'VERBOTEN Feedback', futureField: 'VERBOTEN künftig',
  },
  careerChecks: [false, true], devPlan: [{ id: 1, measure: 'Schulung', responsible: 'HR', deadline: '2027-03-31', cost: 77123 }, { id: 2, measure: '' }],
  versionHistory: [{ formData: { bonusTopUpReason: 'VERBOTEN' } }], internalNote: 'VERBOTEN', ...x,
})
const goalsDoc = (x: Record<string, unknown> = {}): AppraisalDoc => ({
  id: 'g1', type: 'goals', status: 'completed', period: '2027', employeeId: 'm1', employeeName: 'Clara Beispiel', position: 'Einkauf', managerId: 'u1', updatedAt: '2026-12-01T09:00:00.000Z', createdAt: '2026-12-01T09:00:00.000Z',
  goals: [{ id: 1, name: 'Kosten', weight: 100, target: '-5 %', achievement: 0 }], devGoals: [{ id: 1, name: 'Englisch', category: 'skill', target: 'B2', deadline: '2027-06-30' }], gpsScore: 0, coreScores: CORE,
  formData: { plannedBonus: '77123', date: '2026-12-01', feedbackQ1: 'VERBOTEN' }, ...x,
})
const selfDoc = (x: Record<string, unknown> = {}): AppraisalDoc => ({
  id: 's1', type: 'self_assessment', status: 'completed', period: '2026', employeeId: 'm1', employeeName: 'Clara Beispiel', employeePosition: 'Einkauf', managerId: 'u1', createdAt: '2026-10-01T08:00:00.000Z', updatedAt: '2026-10-05T08:00:00.000Z',
  goals: [{ id: 1, name: 'Lieferanten', weight: 100, achievement: 105, comment: 'gut' }], selfCoreScores: CORE, selfCoreComments: { komm: 'offen' }, selfLeaderScores: null, isManager: false, finalGPS: 3.9, gpsScore: 1,
  formData: { strengths1: 'Druck', development1: 'Englisch', development2: 'Excel', wishesNextYear: 'Projekt', feedbackManager: 'VERBOTEN', feedbackQ3: 'VERBOTEN', feedbackQ7: 77123, plannedBonus: '77123' }, careerChecks: [true], devPlan: [], ...x,
})
const run = (docs: AppraisalDoc[], members: MemberDoc[] = [clara]) => handoverRows({ docs, members, users, names: NAMES })
const one = (d: AppraisalDoc, members?: MemberDoc[]): HandoverRow => run([d], members)[0]

test('Vollständige Beurteilung ist bereit und enthält genau die erlaubten Angaben', () => {
  const r = one(review())
  assert.deepEqual([r.state, r.gaps, r.kind, r.year, r.memberId], ['ready', [], 'review', '2026', 'm1'])
  const { version, ...e } = r.entry!
  assert.match(version, /^v[0-9a-f]{14}$/)
  assert.deepEqual(e, {
    documentId: 'r1', kind: 'review', year: '2026', date: '2026-11-18', changedAt: '2026-11-20T09:00:00.000Z',
    employee: { email: `c.beispiel@${D}`, name: 'Clara Beispiel', position: 'Einkauf' }, manager: { email: `anna@${D}`, name: 'Anna Leitung' },
    goals: [{ name: 'Lieferanten', target: '3 neue', weight: 60, achievement: 110, comment: 'übertroffen' }, { name: 'Durchlauf', target: '', weight: 40, achievement: 90, comment: '' }],
    competences: [['fach', 'Fach', 4, 'sehr sicher'], ['komm', 'Komm', 3, ''], ['prob', 'Problem', 4, ''], ['adapt', 'Anpassung', 3, ''], ['orga', 'Orga', 5, '']].map(([id, name, level, comment]) => ({ id, name, area: 'core', level, comment })),
    overall: 3.7, strengths: { professional: 'Verhandeln', personal: 'ruhig' },
    development: { fields: [], goals: [], measures: [{ measure: 'Schulung', responsible: 'HR', deadline: '2027-03-31' }] },
    career: { choices: ['Fachkarriere'], comment: 'will wachsen', wishes: 'mehr Verantwortung' },
  })
})

test('SCHUTZ: Bonus, Sonderaufstockung, Feedback, Notizen, Verlauf, Zugangscode und künftige Felder stehen nie in Vorschau, JSON oder Tabelle', () => {
  const rows = run([review(), review({ id: 'r2', employeeId: 'm2', includeLeadership: true }), goalsDoc(), selfDoc()], [clara, { ...clara, id: 'm2', email: `zwei@${D}` }])
  assert.deepEqual(rows.map((r) => r.state), ['ready', 'ready', 'ready', 'ready'])
  const csv = handoverCsv(rows, CSV, false), json = JSON.stringify(handoverFile(rows, new Date('2026-12-22T10:00:00Z')))
  for (const text of [JSON.stringify(rows), json, csv]) {
    for (const bad of ['VERBOTEN', '77123', 'GEHEIM', 'onus', 'Payout', 'feedback', 'versionHistory', 'sharedSnapshot', 'accessCode', 'futureField']) assert.ok(!text.includes(bad), bad)
    assert.ok(text.includes('Lieferanten'))
  }
})

test('SCHUTZ: Sonderaufstockung im Freitext sperrt die Unterlage, in allen drei Sprachen; Wörter zu Geld geben nur einen Hinweis', () => {
  for (const word of ['Die Sonderaufstockung war verdient', 'sonder-aufstockung', 'integrazione straordinaria', 'a special top-up', 'Bonus-Aufstockung']) {
    const r = one(review({ coreComments: { fach: word } }))
    assert.deepEqual([r.state, r.gaps], ['open', ['topUpText']], word)
  }
  for (const word of ['Bonus voll verdient', 'möchte mehr Gehalt', 'Prämie', 'premio', 'salary']) {
    const r = one(review({ goals: [{ id: 1, name: 'A', weight: 100, achievement: 100, comment: word }] }))
    assert.deepEqual([r.state, r.hints.includes('moneyText')], ['ready', true], word)
  }
  assert.ok(!one(review({ coreComments: { fach: 'gehaltvolle Beiträge, belohnt Offenheit' } })).hints.includes('moneyText'))
})

test('Führungskompetenzen nur, wenn sie Teil der Beurteilung sind', () => {
  const r = one(review({ includeLeadership: true }))
  assert.equal(r.entry!.competences.length, 10)
  assert.deepEqual(r.entry!.competences[5], { id: 'lead', name: 'Führen', area: 'leadership', level: 4, comment: 'klar' })
  assert.deepEqual(one(review({ includeLeadership: true, leaderScores: { ...LEAD, exec: 0 } })).gaps, ['leadMissing'])
})

test('Zielvereinbarung: Jahr der Vereinbarung, ohne Zielerreichung, Kompetenzen und Gesamtwert, mit Entwicklungszielen', () => {
  const r = one(goalsDoc())
  assert.deepEqual([r.state, r.kind, r.year], ['ready', 'goals', '2027'])
  assert.deepEqual(r.entry!.goals, [{ name: 'Kosten', target: '-5 %', weight: 100, achievement: null, comment: '' }])
  assert.deepEqual([r.entry!.competences, r.entry!.overall], [[], null])
  assert.deepEqual(r.entry!.development.goals, [{ name: 'Englisch', category: 'skill', target: 'B2', deadline: '2027-06-30' }])
  assert.deepEqual(one(goalsDoc({ goals: [{ name: '', weight: 100 }] })).gaps, ['noGoals'])
  assert.deepEqual(one(goalsDoc({ goals: [{ name: 'A', weight: 70 }] })).gaps, ['weights'])
  assert.deepEqual(one(goalsDoc({ goals: [{ name: 'A', weight: 33.33 }, { name: 'B', weight: '33,33' }, { name: 'C', weight: 33.34 }] })).gaps, [])
})

test('Selbstreflexion: eigene Einschätzung, Entwicklungsfelder, Wünsche; ältere Formen (Liste statt Stufen, gpsScore, Typ self) ebenso', () => {
  const r = one(selfDoc())
  assert.deepEqual([r.state, r.kind, r.year, r.entry!.overall], ['ready', 'self', '2026', 3.9])
  assert.deepEqual([r.entry!.development.fields, r.entry!.career, r.entry!.competences[1].comment, r.entry!.employee.position], [['Englisch', 'Excel'], { choices: ['Zufrieden'], comment: '', wishes: 'Projekt' }, 'offen', 'Einkauf'])
  const old = one(selfDoc({ type: 'self', finalGPS: undefined, gpsScore: 3.2, selfCoreScores: null, coreList: Object.entries(CORE).map(([id, rating]) => ({ id, rating, comment: 'x' })) }))
  assert.deepEqual([old.state, old.entry!.overall, old.entry!.competences.length, old.entry!.competences[0].comment], ['ready', 3.2, 5, 'x'])
  // Gewichte der eigenen Einschätzung sperren nicht, sie fallen nur auf
  const w = one(selfDoc({ goals: [{ name: 'A', weight: 50, achievement: 100 }] }))
  assert.deepEqual([w.state, w.hints.includes('weights')], ['ready', true])
})

test('Person: ohne Eintrag, ohne E-Mail, fremde Adresse oder Adresse in mehreren Einträgen ist nichts bereit; der Name hilft nie', () => {
  assert.deepEqual(one(review(), []).gaps, ['noPerson'])
  assert.deepEqual(one(review({ employeeId: 'x' })).gaps, ['noPerson'])
  assert.deepEqual(one(review(), [{ ...clara, email: ' ' }]).gaps, ['noEmail'])
  assert.deepEqual(one(review(), [{ ...clara, email: 'clara@gmail.com' }]).gaps, ['foreignEmail'])
  assert.deepEqual(one(review(), [clara, { ...clara, id: 'm9', email: `c.beispiel@${D}` }]).gaps, ['emailTwice'])
  assert.equal(one(review(), []).entry!.employee.email, '')
})

test('Mehrere abgeschlossene Unterlagen derselben Art, Person und desselben Jahres: keine davon ist bereit', () => {
  const rows = run([review(), review({ id: 'r2' }), review({ id: 'r3', createdAt: '2025-11-01T08:00:00.000Z' }), goalsDoc()])
  assert.deepEqual(Object.fromEntries(rows.map((r) => [r.id, r.gaps])), { r1: ['docTwice'], r2: ['docTwice'], r3: [], g1: [] })
})

test('Fehlender Gesamtwert, fehlende Kompetenzstufe, fehlende Zielerreichung sperren; mehrere Gründe stehen zusammen', () => {
  assert.deepEqual(one(review({ gpsScore: 0, coreScores: { ...CORE, orga: undefined } })).gaps, ['noGps', 'coreMissing'])
  assert.deepEqual(one(review({ coreScores: { ...CORE, orga: 9 } })).gaps, ['coreMissing'])
  assert.deepEqual(one(review({ goals: [{ name: 'A', weight: 100, achievement: '' }] })).gaps, ['achievement'])
  // Beurteilung ohne Ziele („Keine Ziele vereinbart“) ist erlaubt
  assert.deepEqual(one(review({ goals: [] })).gaps, [])
})

test('Freigabe: Eine Beurteilung ist erst bereit, wenn die Person genau diese Fassung lesen kann', () => {
  const state = (d: AppraisalDoc) => { const r = one(d); return [r.state, r.gaps, handoverFile([r]).documents.length] }
  assert.deepEqual(state(review()), ['ready', [], 1])
  // Nie freigegeben, Freigabe zurückgenommen, „freigegeben“ ohne Lese-Fassung (die Person sieht dann nichts)
  assert.deepEqual(state(unreleased()), ['open', ['notShared'], 0])
  assert.deepEqual(state(review({ sharedWithEmployee: false, sharedRevokedAt: '2026-12-01T08:00:00.000Z' })), ['open', ['notShared'], 0])
  assert.deepEqual(state(review({ sharedSnapshot: null })), ['open', ['notShared'], 0])
  // Nach der Freigabe geändert: Die Person kennt eine andere Fassung. Erneut freigegeben: wieder bereit
  const changed = { ...review(), gpsScore: 3.2 }
  assert.deepEqual(state(changed), ['open', ['changedSinceShared'], 0])
  assert.deepEqual(state({ ...changed, sharedSnapshot: readCopy(changed) }), ['ready', [], 1])
  // Nur neu gespeichert, ohne Änderung am Inhalt: bleibt bereit
  assert.deepEqual(state({ ...review(), updatedAt: '2026-12-10T08:00:00.000Z', lastModifiedBy: 'x' }), ['ready', [], 1])
  // Ältere Beurteilung ohne Art: dieselbe Regel
  assert.deepEqual(state(unreleased({ type: undefined })), ['open', ['notShared'], 0])
  // Fehlt noch etwas, stehen alle Gründe da. Zielvereinbarung und Selbstreflexion brauchen keine Freigabe
  assert.deepEqual(one(unreleased({ gpsScore: 0 })).gaps, ['noGps', 'notShared'])
  assert.deepEqual([one(goalsDoc()).gaps, one(selfDoc()).gaps], [[], []])
})

test('Hinweise: abweichender GPS, Führungskraft ohne Adresse, Kompetenz ohne Namen (sie geht nicht verloren)', () => {
  assert.deepEqual(one(review({ gpsScore: 2 })).hints.includes('gpsDiffers'), true)
  assert.deepEqual(one(review({ managerId: 'weg' })).hints.includes('noManager'), true)
  const x = one(review({ coreScores: { ...CORE, '0.12': 4 }, coreComments: { '0.12': 'eigene' } }))
  assert.deepEqual([x.state, x.hints.includes('extraCompetence'), x.entry!.competences.at(-1)], ['ready', true, { id: '0.12', name: '', area: 'core', level: 4, comment: 'eigene' }])
})

test('GPS stimmt: kein Hinweis auf Abweichung', () => {
  // WAS: 110 % und 90 %; WIE-Kern 3,8. Der gespeicherte Wert ist derselbe wie im Bogen (reviewScores)
  const r = one(review()), again = one(review({ gpsScore: r.recalculated }))
  assert.ok(r.recalculated! > 1)
  assert.equal(again.hints.includes('gpsDiffers'), false)
})

test('Version: gleicher Inhalt gleiche Version, auch nach erneutem Speichern oder Änderung am Bonus; geänderter Inhalt neue Version', () => {
  const v = (x: Record<string, unknown> = {}) => one(review(x)).entry!.version
  assert.equal(v(), v({ updatedAt: '2027-01-01T00:00:00.000Z', lastEditedAt: 'x', versionHistory: [] }))
  assert.equal(v(), v({ formData: { ...(review().formData as object), plannedBonus: '1', bonusTopUpReason: 'anders' } }))
  assert.notEqual(v(), v({ gpsScore: 3.71 }))
  assert.notEqual(v(), v({ coreComments: { fach: 'sehr sicher.' } }))
  assert.notEqual(one(review(), [{ ...clara, email: `neu@${D}` }]).entry!.version, v())
  assert.notEqual(one(review({ id: 'r9' })).entry!.version, v())
})

test('Entwürfe zählen nicht, PDFs stehen getrennt und haben keine Übergabe', () => {
  const rows = run([review({ status: 'draft' }), { id: 'p1', type: 'review_pdf', status: 'pdf_uploaded', employeeId: 'm1', employeeName: 'Clara Beispiel', period: '2026', isPdfUpload: true, createdAt: '2026-11-01T08:00:00.000Z' } as AppraisalDoc, { id: 'p2', type: 'goals_pdf', status: 'completed', employeeId: 'm1', period: '2027', isPdfUpload: true } as AppraisalDoc])
  assert.deepEqual(rows.map((r) => [r.id, r.state, r.kind, r.year, r.entry]), [['p2', 'pdf', 'goals', '2027', null], ['p1', 'pdf', 'review', '2026', null]])
})

test('Unvollständige oder fremde Formen stürzen nicht ab', () => {
  const odd = [{ id: 'o1', status: 'completed', employeeId: 'm1' }, { id: 'o2', type: 'review', status: 'completed', goals: [null, 'x', { name: 5 }], coreScores: 'x', formData: null, devPlan: {}, careerChecks: 'nein' }] as unknown as AppraisalDoc[]
  const rows = run(odd)
  assert.equal(rows.length, 2)
  assert.ok(rows.every((r) => r.state === 'open' && r.entry))
  // Unbekannte Art: nicht als Beurteilung ausgeben
  assert.equal(run([{ id: 'n1', type: 'notiz', status: 'completed' } as AppraisalDoc]).length, 0)
})

const CSV = { headers: ['Kennung', 'Version', 'Art', 'Jahr', 'E-Mail', 'Name', 'Bereich', 'Bezeichnung', 'Gewicht in %', 'Messgröße oder Frist', 'Wert', 'Text'], kinds: { goals: 'Zielvereinbarung', review: 'Beurteilung', self: 'Selbstreflexion' }, sections: { goal: 'Ziel', core: 'Kompetenz', leadership: 'Führungskompetenz', overall: 'Gesamtwert (GPS)', strengthPro: 'Fachliche Stärke', strengthPersonal: 'Persönliche Stärke', devField: 'Entwicklungsfeld', devGoal: 'Entwicklungsziel', measure: 'Maßnahme', career: 'Zielvorstellung', wishes: 'Wünsche', about: 'Angaben' }, fields: { position: 'Stelle', manager: 'Führungskraft', managerEmail: 'E-Mail der Führungskraft', date: 'Datum im Bogen', changed: 'Zuletzt geändert' } }
test('Datei: nur bereite Unterlagen, mit Format und Stand; die Tabelle trägt dieselben Angaben und ist gegen Formeln gesichert', () => {
  const rows = run([review(), goalsDoc({ goals: [{ name: '=HYPERLINK("x")', weight: 100, target: 'a;b' }] }), selfDoc({ employeeId: 'x' })])
  const f = handoverFile(rows, new Date('2026-12-22T10:00:00Z'))
  assert.deepEqual([f.format, f.formatVersion, f.createdAt, f.documents.map((d) => d.documentId)], ['performance-handover', 1, '2026-12-22T10:00:00.000Z', ['g1', 'r1']])
  const lines = handoverCsv(rows, CSV, false).split('\r\n')
  assert.equal(lines[0], '\ufeffKennung;Version;Art;Jahr;E-Mail;Name;Bereich;Bezeichnung;Gewicht in %;Messgröße oder Frist;Wert;Text')
  const v = f.documents[1].version, head = `r1;${v};Beurteilung;2026;c.beispiel@${D};Clara Beispiel;`
  // Alles, was die Vorschau zeigt, steht auch in der Tabelle
  for (const x of ['Stelle;;;;Einkauf', 'Führungskraft;;;;Anna Leitung', `E-Mail der Führungskraft;;;;anna@${D}`, 'Datum im Bogen;;;;2026-11-18', 'Zuletzt geändert;;;;2026-11-20T09:00:00.000Z']) assert.ok(lines.includes(head + 'Angaben;' + x), x)
  assert.ok(lines.includes(head + 'Ziel;Lieferanten;60;3 neue;110;übertroffen'))
  assert.ok(lines.includes(head + 'Kompetenz;Fach;;;4;sehr sicher'))
  assert.ok(lines.includes(head + 'Gesamtwert (GPS);;;;3,7;'))
  assert.ok(lines.includes(head + 'Maßnahme;Schulung;;2027-03-31;;HR'))
  assert.ok(lines.some((l) => l.includes(`"'=HYPERLINK(""x"")";100;"a;b";;`)))
  assert.ok(!lines.some((l) => l.startsWith('s1')))
})
