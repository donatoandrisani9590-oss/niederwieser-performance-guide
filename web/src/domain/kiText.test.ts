import { test } from 'node:test'
import assert from 'node:assert/strict'
import { docText, recordNames, recordsText, type KiTextLabels } from './kiText.ts'

const L: KiTextLabels = {
  kinds: { self: 'Selbstreflexion', goals: 'Zielvereinbarung', review: 'Beurteilung' }, draft: 'Entwurf', done: 'abgeschlossen', pdf: 'Als PDF hochgeladen.', year: 'Jahr', none: 'Keine Unterlagen.', cut: 'Ältere Unterlagen fehlen.',
  goals: 'Ziele', target: 'Zielwert', weight: 'Gewicht', achievement: 'Erreichung', selfAchievement: 'Eigene Einschätzung', comment: 'Kommentar', comps: 'Kompetenzen', level: 'Stufe', measures: 'Maßnahmen', result: 'GPS',
  fields: { strengths1: 'Fachliche Stärken' }, core: ['Fachkompetenz', 'Kommunikation', 'Problemlösung', 'Anpassung', 'Selbstorganisation'], lead: ['Führung', 'Strategie', 'Entscheidung', 'Umsetzung', 'Stakeholder'],
}

test('Unterlage als Text: Inhalte mit Beschriftung, nie Bonus, Adressen, Namen-Felder oder Kennungen', () => {
  const t = docText({ id: 'geheim-1', employeeId: 'tm-1', type: 'review', status: 'completed', period: '2025', gpsScore: 3.4, userId: 'uid-9',
    goals: [{ name: 'Lieferanten', target: '5 neue', weight: 60, achievement: 110, comment: 'gut' }, { name: '' }],
    coreScores: { fach: 4, komm: 3 }, coreComments: { fach: 'sehr genau' }, leaderScores: {},
    formData: { employee: 'Clara Beispiel', manager: 'Anna Leiterin', managerEmail: 'a@x.y', date: '2025-11-20', plannedBonus: '5000', strengths1: 'Zuverlässig', eigenesFeld: 'bleibt lesbar', feedbackQ7: 4 },
    devPlan: [{ id: 1, measure: 'Excel-Kurs', responsible: 'Anna Leiterin' }, { id: 2, measure: '' }] }, L)
  assert.match(t, /^## Beurteilung 2025 \(abgeschlossen\)/)
  assert.match(t, /1\. Lieferanten \| Zielwert: 5 neue \| Gewicht: 60 % \| Erreichung: 110 % \| Kommentar: gut/)
  assert.match(t, /- Fachkompetenz: Stufe 4\. Kommentar: sehr genau/)
  assert.match(t, /- Kommunikation: Stufe 3/)
  assert.match(t, /Fachliche Stärken: Zuverlässig/)
  assert.match(t, /eigenesFeld: bleibt lesbar/)
  assert.match(t, /- Excel-Kurs/)
  assert.match(t, /GPS: 3\.40/)
  for (const hidden of ['5000', 'Clara', 'Anna', 'a@x.y', 'geheim-1', 'tm-1', 'uid-9', '2025-11-20']) assert.ok(!t.includes(hidden), hidden)
})

test('Selbstreflexion und PDF: eigene Felder werden gelesen, ein PDF wird nur genannt', () => {
  const s = docText({ id: 's', type: 'self_assessment', status: 'draft', period: '2025', updatedAt: '2025-11-05T10:00:00.000Z', selfCoreScores: { fach: 3 }, selfCoreComments: { fach: 'solide' }, formData: { strengths1: 'Ruhe' } }, L)
  assert.match(s, /^## Selbstreflexion \d{4} \(Entwurf\)/)
  assert.match(s, /- Fachkompetenz: Stufe 3\. Kommentar: solide/)
  assert.equal(docText({ id: 'p', type: 'goals_pdf', period: '2024', isPdfUpload: true }, L), '## Zielvereinbarung 2024 (Entwurf)\nAls PDF hochgeladen.')
})

test('Mehrere Unterlagen: neuestes Jahr zuerst, Grenze mit Hinweis, Namen für die Platzhalter', () => {
  const docs = [{ id: 'a', type: 'goals', status: 'completed', period: '2024', goals: [{ name: 'Alt' }], employeeName: 'Clara Beispiel', managerName: 'Anna Leiterin' }, { id: 'b', type: 'goals', status: 'completed', period: '2026', goals: [{ name: 'Neu' }], employeeName: 'Clara Beispiel' }]
  const all = recordsText(docs, L)
  assert.ok(all.indexOf('2026') < all.indexOf('2024'))
  const cut = recordsText(docs, L, 60)
  assert.match(cut, /Neu/); assert.doesNotMatch(cut, /Alt/); assert.match(cut, /Ältere Unterlagen fehlen\./)
  assert.equal(recordsText([], L), 'Keine Unterlagen.')
  assert.deepEqual(recordNames(docs), ['Clara Beispiel', 'Anna Leiterin'])
})

test('Team in der Frage: volle Namen zuerst, Akzente und Großschreibung egal, höchstens drei; Liste mit Rest-Zähler', async () => {
  const { mentionedMembers, rosterText } = await import('./kiText.ts')
  const team = [{ id: '1', name: 'David Muster', position: 'Teamleiter' }, { id: '2', name: 'Clara Beispiel', position: '' }, { id: '3', name: 'Rossi Alessandro', position: 'PM' }, { id: '4', name: 'André Muster', position: '' }]
  assert.deepEqual(mentionedMembers('Wie war die Beurteilung von david muster 2025?', team).map((m) => m.id), ['1', '4'])
  assert.deepEqual(mentionedMembers('Was wünscht sich Andre?', team).map((m) => m.id), ['4'])
  assert.deepEqual(mentionedMembers('Vergleiche Alessandro Rossi und Clara', team).map((m) => m.id), ['3', '2'])
  assert.deepEqual(mentionedMembers('Wie läuft das Jahr?', team), [])
  assert.equal(mentionedMembers('Muster Beispiel Rossi André', team, 3).length, 3)
  const r = rosterText(team, (n) => `und ${n} weitere`, 2)
  assert.equal(r.text, '- David Muster (Teamleiter)\n- Clara Beispiel\nund 2 weitere')
  assert.deepEqual(r.names, ['David Muster', 'Clara Beispiel'])
})

test('Gruß: Vorname aus dem Anzeigenamen, nur vor der ersten Antwort', async () => {
  const { firstName, greetingLine } = await import('./kiText.ts')
  assert.equal(firstName('Anna Muster'), 'Anna')
  assert.equal(firstName('Muster, Anna Maria'), 'Anna')
  assert.equal(firstName('a.muster@niederwiesergroup.com'), '')
  assert.equal(firstName(''), '')
  assert.equal(greetingLine('Anna Muster', false), 'Begrüßung: erste Nachricht des Gesprächs, Vorname Anna')
  assert.equal(greetingLine('Anna Muster', true), '')
  assert.equal(greetingLine('', false), '')
})

test('Namen zum Ersetzen: nur was im Text vorkommt, auch Genitiv, Umschreibung und umgedrehte Schreibweise; keine Obergrenze, die still Namen weglässt', async () => {
  const { namesIn, mentionedMembers } = await import('./kiText.ts')
  const known = ['David Muster', 'Clara Beispiel', 'Müller, Jörg', 'Anna-Maria Groß', 'Clara Zweite', undefined, '', 'Li']
  assert.deepEqual(namesIn('Claras Ziele stehen fest.', known), ['Clara Beispiel'])
  assert.deepEqual(namesIn('Was sagt Joerg Mueller dazu?', known), ['Müller, Jörg'])
  assert.deepEqual(namesIn('beispiel clara und Maria', known), ['Clara Beispiel', 'Anna-Maria Groß'])
  assert.deepEqual(namesIn('Frau Gross', known), ['Anna-Maria Groß'])
  assert.deepEqual(namesIn('Niemand Bekanntes', known), [])
  // auch bei einem sehr großen Team fehlt kein Name, der im Text steht
  const many = Array.from({ length: 300 }, (_, i) => `Vor${String.fromCharCode(97 + (i % 26))}${i} Nach${i}`)
  assert.equal(namesIn(many.slice(0, 120).join(', '), many).length, 120)
  assert.deepEqual(namesIn('Nach299 war im Urlaub', many), [many[299]])
  assert.deepEqual(mentionedMembers('Was steht in Davids Zielen?', [{ id: '1', name: 'David Muster', position: '' }]).map((m) => m.id), ['1'])
})
