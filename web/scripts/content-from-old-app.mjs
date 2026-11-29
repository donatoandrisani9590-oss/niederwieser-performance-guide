// Inhalte der Kompetenz-Erklärungen (Definition, fünf Verhaltensanker, Beispiele) aus der bisherigen App übernehmen.
// Die Texte bleiben Wort für Wort gleich; die neue App pflegt keine zweite Fassung von Hand.
//   node scripts/content-from-old-app.mjs          schreibt src/content/competencies.<sprache>.json und form.json
//   node scripts/content-from-old-app.mjs --check  prüft nur, ob die Dateien noch zur bisherigen App passen
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const path = (rel) => fileURLToPath(new URL(rel, import.meta.url))

export function readContent() {
  const src = readFileSync(path('../../index.html'), 'utf8')
  const grab = (name) => {
    const a = src.indexOf(`        const ${name} = {`)
    const b = src.indexOf('\n        };', a)
    if (a < 0 || b < 0) throw new Error('nicht gefunden: ' + name)
    return src.slice(a, b + 11).replace(`const ${name} =`, `${name} =`)
  }
  // Die Quelle nennt Symbole (Icons) als Bezeichner; hier zählt nur der Text
  const box = new Proxy({}, { has: () => true, get: (t, k) => (k in t ? t[k] : typeof k === 'string' ? k : undefined), set: (t, k, v) => { t[k] = v; return true } })
  for (const n of ['APP_DATA', 'APP_DATA_PRODUCTION', 'FORM_TEXT', 'NW_GLOSSARY']) new Function('s', `with (s) { ${grab(n)} }`)(box)
  const shape = (list) => list.map((c) => ({
    id: String(c.id), category: String(c.category || ''), title: String(c.title), definition: String(c.definition || ''),
    levels: [1, 2, 3, 4, 5].map((n) => ({ level: n, text: String(c.levels?.[n]?.text || ''), example: String(c.levels?.[n]?.example || '') })),
  }))
  const out = {}
  for (const lang of ['de', 'it', 'en']) out[lang] = { standard: shape(box.APP_DATA[lang].competencies), production: shape(box.APP_DATA_PRODUCTION[lang].competencies) }
  // Beschriftungen und Kurz-Anker des Beurteilungsbogens (gleicher Wortlaut wie im bisherigen Bogen)
  const KEYS = ['strengthsProfessional', 'strengthsPersonal', 'devIntro', 'careerIntro', 'comments', 'feedbackIntro', 'feedbackQ1', 'feedbackQ2', 'feedbackQ3', 'feedbackQ4', 'feedbackQ5', 'feedbackQ6', 'feedbackQ7']
  const form = {}
  for (const lang of ['de', 'it', 'en']) {
    const t = box.FORM_TEXT[lang] || {}, d = box.FORM_TEXT.de
    form[lang] = {
      ...Object.fromEntries(KEYS.map((k) => [k, String(t[k] ?? d[k] ?? '')])),
      careerOptions: (t.careerOptions || d.careerOptions).map(String),
      anchors: Object.fromEntries(Object.entries(t.barsCompetency || d.barsCompetency).map(([id, levels]) => [id, [1, 2, 3, 4, 5].map((n) => String(levels[n] || ''))])),
    }
  }
  // Glossar: dieselben Begriffe und Erklärungen wie in der bisherigen App
  const glossary = {}
  for (const lang of ['de', 'it', 'en']) glossary[lang] = Object.entries(box.NW_GLOSSARY).map(([key, g]) => ({ key, title: String(g.title[lang] || g.title.de), text: String(g.text[lang] || g.text.de) }))
  return { competencies: out, form, glossary }
}

if (process.argv[1] === path('./content-from-old-app.mjs')) {
  const { competencies, form, glossary } = readContent()
  let stale = 0
  const files = [...Object.entries(competencies).map(([lang, data]) => [`competencies.${lang}.json`, data, `${lang}: ${data.standard.length} + ${data.production.length} Kompetenzen`]), ['form.json', form, 'Beschriftungen des Beurteilungsbogens'], ['glossary.json', glossary, `Glossar: ${glossary.de.length} Begriffe`]]
  for (const [name, data, note] of files) {
    const file = path(`../src/content/${name}`)
    const text = JSON.stringify(data, null, 1) + '\n'
    if (process.argv.includes('--check')) { let cur = ''; try { cur = readFileSync(file, 'utf8') } catch {} if (cur !== text) { stale++; console.error('weicht ab: ' + file) } }
    else { writeFileSync(file, text); console.log(note) }
  }
  if (stale) { console.error('Inhalte passen nicht mehr zur bisherigen App. Neu erzeugen: node scripts/content-from-old-app.mjs'); process.exit(1) }
  if (process.argv.includes('--check')) console.log('Inhalte stimmen mit der bisherigen App überein.')
}
