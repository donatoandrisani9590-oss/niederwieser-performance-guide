// Ziele-Nachtrag Z1: Schalter, Besitzer einer neuen Zielvereinbarung, Name der Führungskraft und Namen für die KI.
// Reine Funktionen ohne Firebase (domain/goalsBackfill.ts).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { memberStatus, type AppraisalDoc } from './placement.ts'
import { buildGoalsDoc, buildReviewDoc, goalsStateFrom, reviewStateFrom, withSaveMeta, type FormContext } from './documents.ts'
import { CO_ASSESSOR_FIX_KINDS, OWNER_FIX_KINDS, coAssessorOf, featureOn, goalsBackfillEntry, goalsFor, goalsRaceCheck, goalsServerCheck, keepEmptyManagerName, kiNames, ownerForNewDoc, ownerNameOf, type OwnerInput } from './goalsBackfill.ts'

const ANNA = 'test.fk.anna@niederwiesergroup.com'
const member = { id: 'tm-clara', name: 'Clara Beispiel', userId: 'uidA', ownerEmail: ANNA }
// HR legt eine neue Zielvereinbarung an, Schalter an; das Profil der Führungskraft hat einen Namen
const base = (extra: Partial<OwnerInput> = {}): OwnerInput => ({
  kind: 'goals', on: true, userUid: 'uidHR', isHr: true, isCoAssessor: false, isNew: true,
  member, profile: { fullName: 'Anna Testleiterin', name: 'anna', email: ANNA }, docs: [], fallbackName: 'HR Test', ...extra,
})
const today = (uid = 'uidHR', name = 'HR Test') => ({ managerId: uid, managerName: name, onBehalf: false, noOwner: false })
const doc = (id: string, extra: Record<string, unknown>): AppraisalDoc =>
  ({ id, employeeId: 'tm-clara', type: 'goals', status: 'completed', period: '2026', managerId: 'uidA', userId: 'uidA', updatedAt: '2026-11-15T09:00:00.000Z', ...extra })

test('Schalter: mit echten Daten nur mit „on“, im Teststand zusätzlich über den Browser-Schlüssel', () => {
  assert.equal(featureOn({ env: 'on', live: true, test: false }), true)
  assert.equal(featureOn({ env: 'on', live: false, test: false }), true)
  assert.equal(featureOn({ env: undefined, live: true, test: true }), false) // Browser-Schlüssel wirkt mit echten Daten nie
  assert.equal(featureOn({ env: '', live: true, test: false }), false)
  assert.equal(featureOn({ env: 'off', live: true, test: true }), false)
  assert.equal(featureOn({ env: 'ON', live: true, test: false }), false) // nur genau „on“
  assert.equal(featureOn({ env: undefined, live: false, test: true }), true)
  assert.equal(featureOn({ env: undefined, live: false, test: false }), false) // Standard aus, auch im Teststand
})

test('Besitzer: HR legt neu an, die Führungskraft der Person besitzt die Zielvereinbarung und steht im Bogen', () => {
  // Besitzer Beurteilung B1 (Test angepasst): 'review' kommt hinter demselben Schalter dazu, nur für HR
  assert.deepEqual([...OWNER_FIX_KINDS], ['goals', 'review'])
  assert.deepEqual([...CO_ASSESSOR_FIX_KINDS], ['goals'])
  assert.deepEqual(ownerForNewDoc(base()), { managerId: 'uidA', managerName: 'Anna Testleiterin', onBehalf: true, noOwner: false })
  // HR steht zusätzlich in der Teilen-Liste: zählt als HR
  assert.deepEqual(ownerForNewDoc(base({ isCoAssessor: true })), { managerId: 'uidA', managerName: 'Anna Testleiterin', onBehalf: true, noOwner: false })
  // Leerraum in der Kennung am Team-Eintrag zählt nicht
  assert.equal(ownerForNewDoc(base({ member: { ...member, userId: ' uidA ' } })).managerId, 'uidA')
})

test('Besitzer: ohne Schalter, bei vorhandener Unterlage, für die Führungskraft selbst und für andere Arten wie heute', () => {
  assert.deepEqual(ownerForNewDoc(base({ on: false })), today())
  // vorhandene Unterlage (auch eine Alt-Unterlage ohne userId und managerId): nie korrigiert
  assert.deepEqual(ownerForNewDoc(base({ isNew: false })), today())
  // HR besitzt den Team-Eintrag selbst
  assert.deepEqual(ownerForNewDoc(base({ member: { ...member, userId: 'uidHR' } })), today())
  // die Führungskraft legt an
  assert.deepEqual(ownerForNewDoc(base({ isHr: false, userUid: 'uidA', fallbackName: 'Anna Testleiterin' })), today('uidA', 'Anna Testleiterin'))
  // weder HR noch Mitbeurteilender (kommt über managesMember nicht vor, bleibt trotzdem wie heute)
  assert.deepEqual(ownerForNewDoc(base({ isHr: false, userUid: 'uidX', fallbackName: 'X Y' })), today('uidX', 'X Y'))
  // Besitzer Beurteilung B1 (Test angepasst): Die Zeile „Beurteilungen bleiben wie heute“ entfällt; Beurteilungen prüft
  // der eigene Block unten (für HR korrigiert, für Mitbeurteilende wie heute)
})

test('Besitzer: Mitbeurteilende legen eine Zielvereinbarung im Namen der Führungskraft an, nie mit dem eigenen Namen', () => {
  const co = base({ isHr: false, isCoAssessor: true, userUid: 'uidA', fallbackName: 'Anna Testleiterin', member: { id: 'tm-frieda', userId: 'uidB', ownerEmail: 'test.fk.bernd@niederwiesergroup.com', sharedWith: [ANNA] }, profile: { fullName: 'Bernd Testmann' } })
  assert.deepEqual(ownerForNewDoc(co), { managerId: 'uidB', managerName: 'Bernd Testmann', onBehalf: true, noOwner: false })
  // Name aus einer Unterlage, die der Mitbeurteilende selbst getippt hat: übersprungen, dann die Adresse
  const typed = { ...co, profile: null, docs: [doc('g1', { employeeId: 'tm-frieda', managerId: 'uidB', formData: { manager: 'anna testleiterin ' } })] }
  assert.equal(ownerForNewDoc(typed).managerName, 'Test Fk Bernd')
  // Beurteilungen: Mitbeurteilende bleiben wie heute (auch wenn B1 'review' für HR ergänzt)
  assert.deepEqual(ownerForNewDoc({ ...co, kind: 'review' }), today('uidA', 'Anna Testleiterin'))
  // Altbestand ohne verknüpfte Führungskraft: wie heute
  assert.deepEqual(ownerForNewDoc({ ...co, member: { id: 'tm-frieda', sharedWith: [ANNA] } }), today('uidA', 'Anna Testleiterin'))
})

test('Besitzer: Altbestand ohne verknüpfte Führungskraft bleibt bei HR, Name leer mit Hinweis, nie der HR-Name', () => {
  for (const userId of [undefined, '', null, '   ']) {
    assert.deepEqual(ownerForNewDoc(base({ member: { id: 'tm-alt', userId, ownerEmail: ANNA } as OwnerInput['member'] })), { managerId: 'uidHR', managerName: '', onBehalf: true, noOwner: true })
  }
})

test('Name der Führungskraft: Profil, dann Unterlagen, dann Adresse, sonst leer', () => {
  const name = (extra: Partial<OwnerInput>) => ownerForNewDoc(base(extra)).managerName
  assert.equal(name({}), 'Anna Testleiterin')
  assert.equal(name({ profile: { fullName: '  ', name: 'Anna T.' } }), 'Anna T.')
  // Profil ohne Namen: jüngste eigene Unterlage dieser Führungskraft, Feld „Führungskraft“ vor managerName
  const docs = [
    doc('g1', { formData: { manager: 'Anna Alt' }, updatedAt: '2025-11-15T09:00:00.000Z' }),
    doc('r1', { type: 'review', formData: { manager: 'Anna Neu' }, updatedAt: '2026-11-20T09:00:00.000Z' }),
    doc('b1', { managerId: 'uidB', formData: { manager: 'Bernd Testmann' }, updatedAt: '2027-01-01T09:00:00.000Z' }), // andere Führungskraft
  ]
  assert.equal(name({ profile: { email: ANNA }, docs }), 'Anna Neu')
  assert.equal(name({ profile: null, docs: [doc('x', { type: undefined, formData: {}, managerName: 'Anna Ohne Typ' })] }), 'Anna Ohne Typ')
  // nur die Adresse (Profil, sonst am Team-Eintrag)
  assert.equal(name({ profile: { email: ANNA } }), 'Test Fk Anna')
  assert.equal(name({ profile: null }), 'Test Fk Anna')
  assert.equal(name({ profile: { email: 'lea.leitung@test.local' } }), 'Lea Leitung')
  // nichts bekannt
  assert.equal(name({ profile: null, member: { id: 'tm-clara', userId: 'uidA' } }), '')
})

test('Name der Führungskraft: reparierte Unterlagen, Selbstreflexionen, PDFs und der eigene Name zählen nicht', () => {
  const name = (docs: AppraisalDoc[], fallbackName = 'HR Test') => ownerForNewDoc(base({ profile: null, member: { id: 'tm-clara', userId: 'uidA' }, docs, fallbackName })).managerName
  // (j) von der bisherigen App umgeschrieben (v94): trägt den HR-Namen
  assert.equal(name([doc('g1', { formData: { manager: 'HR Test' }, _autoRepairedAt: '2026-11-20T09:00:00.000Z', _autoRepairedBy: 'system_auto_repair_v94' })]), '')
  // (k) umgeschrieben mit dem Namen der früheren Führungskraft
  assert.equal(name([doc('g1', { formData: { manager: 'Frühere Leitung' }, _autoRepairedBy: 'manager_fallback_query' })]), '')
  assert.equal(name([doc('g1', { managerName: 'Frühere Leitung', _autoRepairedAt: '2026-11-20T09:00:00.000Z' })]), '')
  // (l) Selbstreflexion: dort steht, was die Person eingetippt hat; PDF-Ablage
  assert.equal(name([doc('s1', { type: 'self_assessment', formData: { manager: 'Selbst getippt' } })]), '')
  assert.equal(name([doc('p1', { type: 'goals_pdf', isPdfUpload: true, managerName: 'PDF Ablage' })]), '')
  assert.equal(name([doc('p2', { type: 'review', isPdfUpload: true, managerName: 'PDF Ablage' })]), '')
  // (m) Kandidat gleich dem eigenen Namen (Groß- und Kleinschreibung, Leerraum egal): übersprungen, der nächste zählt
  assert.equal(name([doc('g1', { formData: { manager: ' hr test' }, managerName: 'Anna Testleiterin' })]), 'Anna Testleiterin')
  assert.equal(name([doc('g2', { formData: { manager: 'HR Test' }, updatedAt: '2027-01-01T09:00:00.000Z' }), doc('g1', { formData: { manager: 'Anna Testleiterin' } })]), 'Anna Testleiterin')
  // nie der eigene Name, auch nicht aus Profil oder Adresse
  assert.equal(ownerForNewDoc(base({ profile: { fullName: 'HR Test', email: 'hr.test@test.local' } })).managerName, '')
  assert.equal(ownerNameOf({ owner: 'uidA', profile: null, member: { ownerEmail: 'hr.test@test.local' }, docs: [], ownName: 'HR Test' }), '')
  assert.equal(ownerNameOf({ owner: 'uidA', profile: { fullName: 'Anna Testleiterin' }, member: {}, docs: [], ownName: '' }), 'Anna Testleiterin')
})

test('Mitbeurteilender: in der Teilen-Liste des Team-Eintrags und nicht selbst dessen Besitzer', () => {
  const m = { userId: 'uidB', sharedWith: ['Test.FK.Anna@niederwiesergroup.com'] }
  assert.equal(coAssessorOf(m, { uid: 'uidA', email: ANNA }), true)
  assert.equal(coAssessorOf(m, { uid: 'uidB', email: ANNA }), false) // Besitzer
  assert.equal(coAssessorOf(m, { uid: 'uidC', email: 'andere@test.local' }), false)
  assert.equal(coAssessorOf(m, { uid: 'uidA', email: null }), false)
  assert.equal(coAssessorOf({ userId: 'uidB', sharedWith: ANNA }, { uid: 'uidA', email: ANNA }), false) // keine Liste
  assert.equal(coAssessorOf({ userId: 'uidB' }, { uid: 'uidA', email: ANNA }), false)
})

test('KI-Namen: im Namen der Führungskraft wird zusätzlich der eigene Name ersetzt', () => {
  assert.deepEqual(kiNames({ employeeName: 'Clara Beispiel', managerName: 'Anna Testleiterin' }), ['Clara Beispiel', 'Anna Testleiterin'])
  assert.deepEqual(kiNames({ employeeName: 'Clara Beispiel', managerName: 'Anna Testleiterin', onBehalf: false, ownName: 'HR Test' }), ['Clara Beispiel', 'Anna Testleiterin'])
  assert.deepEqual(kiNames({ employeeName: 'Clara Beispiel', managerName: 'Anna Testleiterin', onBehalf: true, ownName: 'HR Test' }), ['Clara Beispiel', 'Anna Testleiterin', 'HR Test'])
  assert.deepEqual(kiNames({ employeeName: 'Clara Beispiel', managerName: '', onBehalf: true, ownName: 'HR Test' }), ['Clara Beispiel', '', 'HR Test'])
  assert.deepEqual(kiNames({ employeeName: 'Clara Beispiel', managerName: 'Anna Testleiterin', onBehalf: true, ownName: '' }), ['Clara Beispiel', 'Anna Testleiterin'])
})

// Besitzer Beurteilung B1 (Entscheidung des Auftraggebers vom 08.12.2026, Antwort 1): Legt HR eine NEUE Beurteilung an,
// gehört sie der Führungskraft der Person (teamMembers.userId), Name über dieselbe Kette. Nur HR, nur neu, nur mit
// Schalter; Mitbeurteilende bleiben bei Beurteilungen wie heute (Interview Runde 1, Antwort 3 gilt nur für die ZV).
const BERND = 'test.fk.bernd@niederwiesergroup.com'
const review = (extra: Partial<OwnerInput> = {}) => base({ kind: 'review', ...extra })

test('Besitzer Beurteilung B1: HR legt eine neue Beurteilung an, sie gehört der Führungskraft der Person', () => {
  // (a) Schalter an, HR, neu, Führungskraft mit Profilnamen
  assert.deepEqual(ownerForNewDoc(review()), { managerId: 'uidA', managerName: 'Anna Testleiterin', onBehalf: true, noOwner: false })
  // (b) Schalter aus: wie heute
  assert.deepEqual(ownerForNewDoc(review({ on: false })), today())
  // (i) vorhandene Unterlage (auch eine Alt-Unterlage ohne userId und managerId): wie heute
  assert.deepEqual(ownerForNewDoc(review({ isNew: false })), today())
  // (c) die Führungskraft selbst legt an
  assert.deepEqual(ownerForNewDoc(review({ isHr: false, userUid: 'uidA', fallbackName: 'Anna Testleiterin' })), today('uidA', 'Anna Testleiterin'))
  // (c) Mitbeurteilende mit fremder member.userId: bei Beurteilungen wie heute (eigenes Konto, eigener Name)
  const co = { isHr: false, isCoAssessor: true, userUid: 'uidA', fallbackName: 'Anna Testleiterin', member: { id: 'tm-frieda', userId: 'uidB', ownerEmail: BERND, sharedWith: [ANNA] }, profile: { fullName: 'Bernd Testmann' } }
  assert.deepEqual(ownerForNewDoc(review(co)), today('uidA', 'Anna Testleiterin'))
  // (d) HR besitzt den Team-Eintrag selbst
  assert.deepEqual(ownerForNewDoc(review({ member: { ...member, userId: 'uidHR' } })), today())
  // (e) Altbestand ohne verknüpfte Führungskraft: Besitz bei HR, Name leer, Hinweis (Interview Runde 3, Antwort 11)
  for (const userId of [undefined, '', null, '  ']) {
    assert.deepEqual(ownerForNewDoc(review({ member: { id: 'tm-alt', userId, ownerEmail: ANNA } as OwnerInput['member'] })), { managerId: 'uidHR', managerName: '', onBehalf: true, noOwner: true })
  }
  // (g) Profil leer, keine Unterlagen, keine Adresse: leer, nie der HR-Name
  assert.deepEqual(ownerForNewDoc(review({ profile: null, member: { id: 'tm-clara', userId: 'uidA' } })), { managerId: 'uidA', managerName: '', onBehalf: true, noOwner: false })
  assert.deepEqual(ownerForNewDoc(review({ profile: {}, docs: [], member: { id: 'tm-clara', userId: 'uidA', ownerEmail: '' } })).managerName, '')
})

test('Besitzer Beurteilung B1: gleiche Eingaben ergeben für Zielvereinbarung und Beurteilung dasselbe (HR)', () => {
  // (f) für HR und die Führungskraft selbst ist das Ergebnis unabhängig von der Art
  const docs = [doc('g1', { formData: { manager: 'Anna Alt' } }), doc('r1', { type: 'review', formData: { manager: 'HR Test' }, _autoRepairedBy: 'system_auto_repair_v94' })]
  const variants: Partial<OwnerInput>[] = [
    {}, { on: false }, { isNew: false }, { profile: null }, { profile: { name: 'Anna T.' } }, { profile: null, docs }, { profile: { email: ANNA } },
    { profile: null, member: { id: 'tm-clara', userId: 'uidA' } }, { member: { id: 'tm-alt' } }, { member: { ...member, userId: 'uidHR' } },
    { isCoAssessor: true }, { isHr: false, userUid: 'uidA', fallbackName: 'Anna Testleiterin' },
  ]
  for (const v of variants) assert.deepEqual(ownerForNewDoc(review(v)), ownerForNewDoc(base({ ...v, kind: 'goals' })), JSON.stringify(v))
  // die einzige Ausnahme laut Entscheidung: Mitbeurteilende (nicht HR) nur bei der Zielvereinbarung
  const co = { isHr: false, isCoAssessor: true, userUid: 'uidA', fallbackName: 'Anna Testleiterin', member: { id: 'tm-frieda', userId: 'uidB', sharedWith: [ANNA] }, profile: { fullName: 'Bernd Testmann' } }
  assert.equal(ownerForNewDoc(base(co)).managerId, 'uidB')
  assert.equal(ownerForNewDoc(review(co)).managerId, 'uidA')
})

test('Besitzer Beurteilung B1: Name aus den Unterlagen ohne reparierte Unterlagen, ohne Selbstreflexionen, ohne den eigenen Namen', () => {
  const name = (docs: AppraisalDoc[]) => ownerForNewDoc(review({ profile: null, member: { id: 'tm-emil', userId: 'uidA', ownerEmail: ANNA }, docs })).managerName
  // (j) Beurteilung von der bisherigen App umgeschrieben (v94), dort steht noch der HR-Name: übersprungen, Name aus der Adresse
  assert.equal(name([doc('r1', { type: 'review', formData: { manager: 'HR Test' }, _autoRepairedBy: 'system_auto_repair_v94' })]), 'Test Fk Anna')
  // (k) umgeschriebene Unterlage mit dem Namen einer früheren Führungskraft: übersprungen
  assert.equal(name([doc('r1', { type: 'review', formData: { manager: 'Frühere Leitung' }, managerName: 'Frühere Leitung', _autoRepairedAt: '2026-11-20T09:00:00.000Z' })]), 'Test Fk Anna')
  // (l) nur eine Selbstreflexion mit managerId und managerName: übersprungen
  assert.equal(name([doc('s1', { type: 'self_assessment', managerName: 'Selbst getippt', formData: { manager: 'Selbst getippt' } })]), 'Test Fk Anna')
  // (m) Kandidat gleich dem eigenen Namen übersprungen; ein anderer, älterer Kandidat zählt
  assert.equal(name([
    doc('r2', { type: 'review', formData: { manager: ' hr test ' }, managerName: 'HR Test', updatedAt: '2027-01-01T09:00:00.000Z' }),
    doc('r1', { type: 'review', formData: { manager: 'Anna Testleiterin' }, updatedAt: '2025-11-20T09:00:00.000Z' }),
  ]), 'Anna Testleiterin')
})

test('Besitzer Beurteilung B1: KI-Namen der Beurteilung', () => {
  // (h) wie bei der Zielvereinbarung: im Namen der Führungskraft zusätzlich der eigene Name (HR), sonst wie bisher
  const own = ownerForNewDoc(review())
  assert.deepEqual(kiNames({ employeeName: 'Emil Probe', managerName: own.managerName, onBehalf: own.onBehalf, ownName: 'HR Test' }), ['Emil Probe', 'Anna Testleiterin', 'HR Test'])
  const off = ownerForNewDoc(review({ on: false }))
  assert.deepEqual(kiNames({ employeeName: 'Emil Probe', managerName: off.managerName, onBehalf: off.onBehalf, ownName: 'HR Test' }), ['Emil Probe', 'HR Test'])
})

// Besitzer Beurteilung B1, Nachbesserung nach Prüfung: Die Builder speichern managerName = gespeicherter Name || Name im
// Bogen (ctx) || Feld „Führungskraft“. Öffnet HR (bei der ZV auch ein Mitbeurteilender) später eine VORHANDENE Unterlage
// mit leerem managerName, bleibt der Name im Bogen leer, sonst käme beim Speichern der eigene Name hinein.
type KeepInput = Parameters<typeof keepEmptyManagerName>[0]
const keep = (extra: Partial<KeepInput> = {}): KeepInput => ({
  kind: 'review', on: true, userUid: 'uidHR', isHr: true, isCoAssessor: false, member: { id: 'tm-ohne' }, existing: { id: 'appr_1', managerName: '' }, ...extra,
})

test('Besitzer Beurteilung B1: vorhandene Unterlage mit leerem Namen bekommt beim Speichern nie den eigenen Namen', () => {
  // HR bei Altbestand ohne verknüpfte Führungskraft (noOwner): leer, bei Beurteilung und Zielvereinbarung
  assert.equal(keepEmptyManagerName(keep()), true)
  assert.equal(keepEmptyManagerName(keep({ kind: 'goals' })), true)
  // HR, Führungskraft verknüpft, Name beim Anlegen leer geblieben (leere Namenskette): leer
  assert.equal(keepEmptyManagerName(keep({ member: { id: 'tm-clara', userId: 'uidA' } })), true)
  // fehlender, leerer, nur aus Leerzeichen bestehender oder fremd typisierter Name zählt als leer
  for (const managerName of [undefined, null, '', '   ', 0]) assert.equal(keepEmptyManagerName(keep({ existing: { id: 'appr_1', managerName } })), true, String(managerName))
  // Mitbeurteilende: bei der Zielvereinbarung leer, bei der Beurteilung wie heute
  const co = { isHr: false, isCoAssessor: true, userUid: 'uidA', member: { id: 'tm-frieda', userId: 'uidB', sharedWith: [ANNA] } }
  assert.equal(keepEmptyManagerName(keep({ ...co, kind: 'goals' })), true)
  assert.equal(keepEmptyManagerName(keep({ ...co, kind: 'review' })), false)
})

test('Besitzer Beurteilung B1: vorhandene Unterlage mit leerem Namen, alle Fälle wie heute', () => {
  // Schalter aus
  assert.equal(keepEmptyManagerName(keep({ on: false })), false)
  assert.equal(keepEmptyManagerName(keep({ on: false, kind: 'goals' })), false)
  // neue Unterlage: das regelt ownerForNewDoc
  assert.equal(keepEmptyManagerName(keep({ existing: null })), false)
  // gespeicherter Name vorhanden: bleibt ohnehin (Builder), der Bogen wie heute
  assert.equal(keepEmptyManagerName(keep({ existing: { id: 'appr_1', managerName: 'Lea Leitung' } })), false)
  // die Führungskraft selbst (auch als HR, wenn sie den Team-Eintrag besitzt)
  assert.equal(keepEmptyManagerName(keep({ isHr: false, userUid: 'uidA', member: { id: 'tm-clara', userId: 'uidA' } })), false)
  assert.equal(keepEmptyManagerName(keep({ isHr: false, userUid: 'uidA', member: { id: 'tm-clara', userId: ' uidA ' }, kind: 'goals' })), false)
  assert.equal(keepEmptyManagerName(keep({ member: { id: 'tm-emil', userId: 'uidHR' } })), false)
  // weder HR noch Mitbeurteilender (kommt über managesMember nicht vor)
  assert.equal(keepEmptyManagerName(keep({ isHr: false, userUid: 'uidX' })), false)
  assert.equal(keepEmptyManagerName(keep({ isHr: false, userUid: 'uidX', kind: 'goals' })), false)
})

test('Besitzer Beurteilung B1: erneut geöffnet speichern Beurteilung und Zielvereinbarung den Text im Feld, nie den HR-Namen', () => {
  const hr = { uid: 'uidHR', email: 'hr@test.local' }
  const NOW = new Date('2026-12-09T10:00:00.000Z')
  const emp = { id: 'tm-ohne', name: 'Olga Ohneleitung', position: 'Lageristin' }
  const nameFor = (kind: 'goals' | 'review', existing: AppraisalDoc, on = true) => {
    const owner = ownerForNewDoc({ kind, on, userUid: 'uidHR', isHr: true, isCoAssessor: false, isNew: false, member: { id: 'tm-ohne' }, profile: null, docs: [], fallbackName: 'HR Test' })
    return keepEmptyManagerName({ kind, on, userUid: 'uidHR', isHr: true, isCoAssessor: false, member: { id: 'tm-ohne' }, existing }) ? '' : owner.managerName
  }
  const ctxOf = (existing: AppraisalDoc, managerName: string): FormContext => ({ employee: emp, period: '2026', appraisalId: existing.id, existing, managerId: 'uidHR', managerName })
  const rev: AppraisalDoc = { id: 'appr_1', type: 'review', status: 'draft', period: '2026', employeeId: 'tm-ohne', userId: 'uidHR', managerId: 'uidHR', managerName: '', goals: [], formData: { manager: '' } }
  const cr = ctxOf(rev, nameFor('review', rev))
  const sr = reviewStateFrom(cr, NOW)
  const dr = withSaveMeta(buildReviewDoc(cr, sr, 'draft', NOW), rev, hr, NOW)
  assert.deepEqual([dr.userId, dr.managerId, dr.managerName, (dr.formData as Record<string, unknown>).manager], ['uidHR', 'uidHR', '', ''])
  assert.equal(JSON.stringify(dr).includes('HR Test'), false)
  const typed = withSaveMeta(buildReviewDoc(cr, { ...sr, formData: { ...sr.formData, manager: 'Lea Leitung' } }, 'draft', NOW), rev, hr, NOW)
  assert.deepEqual([typed.userId, typed.managerName], ['uidHR', 'Lea Leitung'])
  const zv: AppraisalDoc = { ...rev, id: 'goal_1', type: 'goals', period: '2027' }
  const cg = ctxOf(zv, nameFor('goals', zv))
  const dg = withSaveMeta(buildGoalsDoc(cg, goalsStateFrom(cg, NOW), 'draft', NOW), zv, hr, NOW)
  assert.deepEqual([dg.userId, dg.managerName, (dg.formData as Record<string, unknown>).manager], ['uidHR', '', ''])
  // ohne Schalter genau wie heute: der eigene Name landet in managerName (bisheriges Verhalten, bleibt so)
  const off = ctxOf(rev, nameFor('review', rev, false))
  assert.equal(withSaveMeta(buildReviewDoc(off, reviewStateFrom(off, NOW), 'draft', NOW), rev, hr, NOW).managerName, 'HR Test')
})

test('Besitzer Beurteilung B1: KI-Namen ersetzen den eigenen Namen auch, wenn der Name der Führungskraft leer bleibt', () => {
  // erneut geöffnet ohne Namen der Führungskraft: bisher stand dort der eigene Name, er wird weiter ersetzt
  assert.deepEqual(kiNames({ employeeName: 'Olga Ohneleitung', managerName: '', onBehalf: false, ownName: 'HR Test' }), ['Olga Ohneleitung', '', 'HR Test'])
  assert.deepEqual(kiNames({ employeeName: 'Olga Ohneleitung', managerName: '  ', ownName: 'HR Test' }), ['Olga Ohneleitung', '  ', 'HR Test'])
  // mit Namen der Führungskraft und nicht im Namen der Führungskraft: wie bisher ohne den eigenen Namen
  assert.deepEqual(kiNames({ employeeName: 'Olga Ohneleitung', managerName: 'Lea Leitung', onBehalf: false, ownName: 'HR Test' }), ['Olga Ohneleitung', 'Lea Leitung'])
})

// ---------- Ziele-Nachtrag Z2: keine doppelte digitale Zielvereinbarung ----------
// Zielvereinbarung für Jahr Y (period Y) der Person; der Platz kommt aus memberStatus (placement.ts), nicht aus eigener Logik
const zv = (id: string, period: string, extra: Record<string, unknown> = {}): AppraisalDoc =>
  ({ id, employeeId: 'tm-clara', type: 'goals', status: 'completed', period, updatedAt: '2026-11-15T09:00:00.000Z', ...extra })

test('Ziele-Nachtrag Z2: goalsFor findet die digitale Zielvereinbarung der Person für genau dieses Jahr', () => {
  const hit = zv('goal_1', '2027')
  assert.deepEqual(goalsFor([hit], member, '2027'), { digital: hit, pdf: undefined })
  // alte Art „goal“ zählt wie in der Team-Übersicht, das Jahr steht auch als Zahl oder in einem Text
  const legacy = zv('goal_2', '2027', { type: 'goal' })
  assert.equal(goalsFor([legacy], member, '2027').digital, legacy)
  assert.equal(goalsFor([zv('goal_3', 2027 as unknown as string)], member, '2027').digital?.id, 'goal_3')
})

test('Ziele-Nachtrag Z2: goalsFor ohne Treffer bei anderem Jahr, anderer Art, anderer Person und der eigenen Kennung', () => {
  const none = { digital: undefined, pdf: undefined }
  assert.deepEqual(goalsFor([zv('goal_1', '2026'), zv('goal_2', '2028')], member, '2027'), none)
  // Beurteilung und Selbstreflexion desselben Jahres sind keine Zielvereinbarung (Art nie vertauschen)
  assert.deepEqual(goalsFor([zv('appr_1', '2027', { type: 'review', createdAt: '2027-11-01T00:00:00.000Z' }), zv('self_1', '2027', { type: 'self_assessment', createdAt: '2027-11-01T00:00:00.000Z' }), zv('appr_2', '2027', { type: '' })], member, '2027'), none)
  assert.deepEqual(goalsFor([zv('goal_1', '2027', { employeeId: 'tm-david' })], member, '2027'), none)
  // die eigene, noch nicht geschriebene Kennung zählt nicht
  assert.deepEqual(goalsFor([zv('goal_own', '2027')], member, '2027', 'goal_own'), none)
  assert.equal(goalsFor([zv('goal_own', '2027'), zv('goal_other', '2027')], member, '2027', 'goal_own').digital?.id, 'goal_other')
  assert.deepEqual(goalsFor([], member, '2027'), none)
})

test('Ziele-Nachtrag Z2: goalsFor meldet ein PDF getrennt; ein PDF ist keine digitale Zielvereinbarung', () => {
  const pdf = zv('goals_pdf_tm-clara_2027', '2027', { type: 'goals_pdf', isPdfUpload: true, status: 'pdf_uploaded' })
  assert.deepEqual(goalsFor([pdf], member, '2027'), { digital: undefined, pdf })
  // PDF als Upload ohne Art „goals_pdf“ zählt weder als digital noch als PDF der Zielvereinbarung (wie in der Team-Übersicht)
  assert.deepEqual(goalsFor([zv('x', '2027', { isPdfUpload: true })], member, '2027'), { digital: undefined, pdf: undefined })
  const digital = zv('goal_1', '2027')
  assert.deepEqual(goalsFor([pdf, digital], member, '2027'), { digital, pdf })
})

test('Ziele-Nachtrag Z2: goalsFor nimmt bei mehreren die abgeschlossene vor dem Entwurf, sonst die neueste', () => {
  const draft = zv('goal_d', '2027', { status: 'draft', updatedAt: '2026-12-01T00:00:00.000Z' })
  const done = zv('goal_c', '2027', { status: 'completed', updatedAt: '2026-10-01T00:00:00.000Z' })
  assert.equal(goalsFor([draft, done], member, '2027').digital, done)
  const newer = zv('goal_n', '2027', { status: 'draft', updatedAt: '2026-12-02T00:00:00.000Z' })
  assert.equal(goalsFor([draft, newer], member, '2027').digital, newer)
})

test('Ziele-Nachtrag Z2: Prüfung vom Server nur bei der Zielvereinbarung, nur mit Schalter, nur im Namen der Führungskraft', () => {
  const o = { kind: 'goals' as const, on: true, userUid: 'uidHR', isHr: true, isCoAssessor: false, member }
  assert.equal(goalsServerCheck(o), true)
  // HR beim Altbestand ohne verknüpfte Führungskraft legt ebenfalls an: auch dann prüfen
  assert.equal(goalsServerCheck({ ...o, member: { ...member, userId: undefined } }), true)
  // Mitbeurteilende legen eine Zielvereinbarung im Namen der Führungskraft an (Z1): auch dann prüfen
  assert.equal(goalsServerCheck({ ...o, userUid: 'uidB', isHr: false, isCoAssessor: true }), true)
  // Weg der Führungskraft und alles andere unverändert, ohne zusätzliches Lesen
  assert.equal(goalsServerCheck({ ...o, on: false }), false)
  assert.equal(goalsServerCheck({ ...o, userUid: 'uidA', isHr: false }), false)
  assert.equal(goalsServerCheck({ ...o, userUid: 'uidA' }), false) // HR besitzt den Team-Eintrag selbst
  assert.equal(goalsServerCheck({ ...o, userUid: 'uidX', isHr: false }), false)
  assert.equal(goalsServerCheck({ ...o, userUid: 'uidB', isHr: false, isCoAssessor: true, member: { ...member, userId: undefined } }), false)
  // Beurteilung: nie, auch nicht für HR im Namen der Führungskraft (Besitzer Beurteilung B1)
  assert.equal(goalsServerCheck({ ...o, kind: 'review' }), false)
})

test('Ziele-Nachtrag Z2: erneute Prüfung vor dem ersten Schreiben nur bei einer neuen Zielvereinbarung im Namen der Führungskraft', () => {
  assert.equal(goalsRaceCheck({ kind: 'goals', existing: null, onBehalf: true }), true)
  assert.equal(goalsRaceCheck({ kind: 'goals', existing: zv('goal_1', '2027'), onBehalf: true }), false)
  assert.equal(goalsRaceCheck({ kind: 'goals', existing: null, onBehalf: false }), false)
  assert.equal(goalsRaceCheck({ kind: 'goals', existing: null }), false)
  // onBehalf allein löst nie einen ZV-Weg aus: im Beurteilungsbogen nie
  assert.equal(goalsRaceCheck({ kind: 'review', existing: null, onBehalf: true }), false)
})

// ---------- Ziele-Nachtrag Z3: Einstieg „Nachträglich anlegen“ in der Akte ----------
const entry = (extra: Partial<Parameters<typeof goalsBackfillEntry>[0]> = {}) =>
  goalsBackfillEntry({ on: true, isHr: true, readOnly: false, year: '2026', current: '2026', digital: undefined, ...extra })

test('Ziele-Nachtrag Z3: Einstieg nur für HR, nur mit Schalter, nicht in der Leseprobe, nur bis zum laufenden Zyklusjahr', () => {
  assert.equal(entry(), true)
  assert.equal(entry({ year: '2024' }), true) // frühere Jahre: ja (heutige Führungskraft, Z1)
  assert.equal(entry({ on: false }), false) // ohne Schalter wie heute
  assert.equal(entry({ isHr: false }), false) // Führungskraft und Mitbeurteilende: kein Einstieg
  assert.equal(entry({ readOnly: true }), false) // Leseprobe: es ließe sich nichts anlegen
  assert.equal(entry({ year: '2027' }), false) // kommendes Jahr läuft weiter über „Beginnen“
  assert.equal(entry({ year: '' }), false)
  assert.equal(entry({ year: '26' }), false)
  assert.equal(entry({ current: '' }), false)
})

test('Ziele-Nachtrag Z3: eine digitale Zielvereinbarung des Jahres (auch ein Entwurf) verhindert den Einstieg, ein PDF nicht', () => {
  // wie in der Akte: digital = memberStatus(member, Y).goalsForReview (Platz unverändert aus placement.ts)
  const at = (docs: AppraisalDoc[]) => entry({ digital: memberStatus(member, '2026', docs).goalsForReview })
  assert.equal(at([]), true)
  assert.equal(at([zv('goals_pdf_tm-clara_2026', '2026', { type: 'goals_pdf', isPdfUpload: true, status: 'pdf_uploaded' })]), true)
  assert.equal(at([zv('goal_1', '2026')]), false)
  assert.equal(at([zv('goal_1', '2026', { status: 'draft' })]), false)
  assert.equal(at([zv('goal_1', '2026', { type: 'goal' })]), false) // alte Art
  // andere Jahre, andere Person, andere Arten zählen nicht
  assert.equal(at([zv('goal_1', '2025'), zv('goal_2', '2027'), zv('goal_3', '2026', { employeeId: 'tm-david' })]), true)
  assert.equal(at([zv('appr_1', '2026', { type: 'review', createdAt: '2026-11-01T00:00:00.000Z' }), zv('self_1', '2026', { type: 'self_assessment', createdAt: '2026-11-01T00:00:00.000Z' })]), true)
})
