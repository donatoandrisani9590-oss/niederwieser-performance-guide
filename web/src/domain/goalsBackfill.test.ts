// Ziele-Nachtrag Z1: Schalter, Besitzer einer neuen Zielvereinbarung, Name der Führungskraft und Namen für die KI.
// Reine Funktionen ohne Firebase (domain/goalsBackfill.ts).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { AppraisalDoc } from './placement.ts'
import { CO_ASSESSOR_FIX_KINDS, OWNER_FIX_KINDS, coAssessorOf, featureOn, kiNames, ownerForNewDoc, ownerNameOf, type OwnerInput } from './goalsBackfill.ts'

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
