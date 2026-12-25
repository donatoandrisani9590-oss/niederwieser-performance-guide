import { test } from 'node:test'
import assert from 'node:assert/strict'
import { de } from '../i18n/de.ts'
import { it } from '../i18n/it.ts'
import { en } from '../i18n/en.ts'
import { hrPages, isCurrent, openSubPages, pageTitles, showHrAreas } from '../features/shell/nav.ts'

// U08: Die HR-Unterseiten kommen aus einer Quelle (Werkzeug-Karten auf /hr und Unter-Navigation der Seitenleiste).

const HREFS = ['/hr/auswertungen', '/hr/versionen', '/hr/protokoll', '/hr/benutzer', '/hr/zugaenge', '/hr/zuordnung', '/hr/teams', '/hr/sicherung', '/hr/papierkorb']

test('HR-Unterseiten: drei Gruppen in fester Reihenfolge, Texte und Symbole wie bisher auf den Karten', () => {
  const groups = hrPages(de)
  assert.deepEqual(groups.map((g) => g.group), ['Auswerten und nachvollziehen', 'Personen und Zugänge', 'Daten sichern'])
  assert.deepEqual(groups.map((g) => g.items.length), [3, 4, 2])
  assert.deepEqual(groups.flatMap((g) => g.items.map((p) => p.href)), HREFS)
  assert.deepEqual(groups.flatMap((g) => g.items.map((p) => p.label)), ['Auswertungen', 'Versionen', 'Protokoll', 'Benutzer', 'Zugänge vorbereiten', 'Berichtslinien', 'Teams der Führungskräfte', 'Sicherung laden', 'Papierkorb'])
  assert.deepEqual(groups.flatMap((g) => g.items.map((p) => p.icon)), ['sliders', 'history', 'shield-check', 'users', 'user-plus', 'network', 'users', 'upload', 'trash'])
})

test('HR-Unterseiten: jede hat in allen drei Sprachen einen Seitentitel; nur „Sicherung“ weicht von der Karte ab', () => {
  for (const t of [de, it, en]) {
    const titles = pageTitles(t)
    const items = hrPages(t).flatMap((g) => g.items)
    assert.deepEqual(items.map((p) => p.href), HREFS)
    for (const p of items) assert.ok(titles[p.href], `${t.locale}: Titel für ${p.href}`)
    assert.deepEqual(items.filter((p) => titles[p.href] !== p.label).map((p) => p.href), ['/hr/sicherung'], t.locale)
    assert.deepEqual(hrPages(t).map((g) => g.group), [t.hr.toolGroups.analyse, t.hr.toolGroups.people, t.hr.toolGroups.data])
  }
  assert.deepEqual([pageTitles(de)['/hr/sicherung'], pageTitles(it)['/hr/sicherung'], pageTitles(en)['/hr/sicherung']], ['Sicherung', 'Backup', 'Backup'])
})

test('Abgleich mit dem Personalsystem: nur mit Schalter, dann als letzter Punkt bei „Personen und Zugänge“, sonst alles wie bisher', () => {
  for (const t of [de, it, en]) {
    assert.deepEqual(hrPages(t, false), hrPages(t))
    const withSync = hrPages(t, true).flatMap((g) => g.items.map((p) => p.href))
    assert.deepEqual(withSync.filter((h) => h !== '/hr/abgleich'), HREFS)
    assert.equal(hrPages(t, true)[1].items.at(-1)?.href, '/hr/abgleich')
    assert.equal(pageTitles(t)['/hr/abgleich'], t.hr.sync.title)
  }
})

test('Name der Unter-Navigation: eigener Name, der den Namen der Hauptnavigation nicht enthält (Tests suchen als Teilstring)', () => {
  assert.deepEqual([de.nav.hrAreas, it.nav.hrAreas, en.nav.hrAreas], ['HR-Bereiche', 'Aree HR', 'HR areas'])
  for (const t of [de, it, en]) {
    assert.ok(!t.nav.hrAreas.includes(t.nav.label) && !t.nav.label.includes(t.nav.hrAreas), t.locale)
    assert.ok(!t.nav.hrAreas.includes(t.nav.tabs) && !t.nav.hrAreas.includes(t.nav.here), t.locale)
  }
})

test('Unter-Navigation nur für HR und nur auf einer HR-Unterseite', () => {
  assert.equal(showHrAreas(['hr'], '/hr/benutzer'), true)
  assert.equal(showHrAreas(['manager', 'hr'], '/hr/protokoll'), true)
  assert.equal(showHrAreas(['hr'], '/hr'), false) // auf /hr stehen die Karten
  assert.equal(showHrAreas(['hr'], '/hr/'), true)
  assert.equal(showHrAreas(['hr'], '/team'), false)
  assert.equal(showHrAreas(['hr'], '/hrx/benutzer'), false)
  assert.equal(showHrAreas(['manager'], '/hr/benutzer'), false)
  assert.equal(showHrAreas(['employee'], '/hr/papierkorb'), false)
  assert.equal(showHrAreas([], '/hr/benutzer'), false)
})

test('Aktueller Unterpunkt: genau die Seite oder ein tieferer Pfad darunter, kein Namensanfang', () => {
  assert.equal(isCurrent('/hr/teams', '/hr/teams'), true)
  assert.equal(isCurrent('/hr/teams', '/hr/teams/x'), true)
  assert.equal(isCurrent('/hr/teams', '/hr/teamsx'), false)
  assert.equal(isCurrent('/hr/teams', '/hr'), false)
  assert.equal(HREFS.filter((h) => isCurrent(h, '/hr/benutzer')).length, 1)
})

test('Übergabe: nur mit Schalter, dann als letzter Punkt bei „Daten sichern“; Suche und KI-Assistent nennen sie nur HR', () => {
  for (const t of [de, it, en]) {
    assert.deepEqual(hrPages(t, false, false), hrPages(t))
    const groups = hrPages(t, false, true)
    assert.deepEqual(groups.flatMap((g) => g.items.map((p) => p.href)), [...HREFS, '/hr/uebergabe'])
    assert.equal(groups[2].items.at(-1)?.label, pageTitles(t)['/hr/uebergabe'])
    const open = (hr: boolean, handover: boolean) => openSubPages(pageTitles(t), { hr, team: true, sync: false, handover }).includes('/hr/uebergabe')
    assert.deepEqual([open(true, true), open(true, false), open(false, true)], [true, false, false])
  }
})

test('Alle Personen: nur mit Schalter, dann als erster Punkt bei „Personen und Zugänge“; Suche und KI-Assistent nennen sie nur HR', () => {
  for (const t of [de, it, en]) {
    assert.deepEqual(hrPages(t, false, false, false), hrPages(t))
    const groups = hrPages(t, false, false, true)
    assert.equal(groups[1].items[0].href, '/hr/personen')
    assert.equal(groups[1].items[0].label, pageTitles(t)['/hr/personen'])
    assert.deepEqual(groups.flatMap((g) => g.items.map((p) => p.href)).filter((h) => h !== '/hr/personen'), HREFS)
    const open = (hr: boolean, people?: boolean) => openSubPages(pageTitles(t), { hr, team: true, sync: false, handover: false, people }).includes('/hr/personen')
    assert.deepEqual([open(true, true), open(true, false), open(true), open(false, true)], [true, false, false, false])
  }
})
