// Inhalte der Kompetenz-Erklärungen (Definition, fünf Verhaltensanker, Beispiele) aus der bisherigen App übernehmen.
// Die Texte bleiben Wort für Wort gleich; die neue App pflegt keine zweite Fassung von Hand.
//   node scripts/content-from-old-app.mjs          schreibt src/content/competencies.<sprache>.json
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
  for (const n of ['APP_DATA', 'APP_DATA_PRODUCTION']) new Function('s', `with (s) { ${grab(n)} }`)(box)
  const shape = (list) => list.map((c) => ({
    id: String(c.id), category: String(c.category || ''), title: String(c.title), definition: String(c.definition || ''),
    levels: [1, 2, 3, 4, 5].map((n) => ({ level: n, text: String(c.levels?.[n]?.text || ''), example: String(c.levels?.[n]?.example || '') })),
  }))
  const out = {}
  for (const lang of ['de', 'it', 'en']) out[lang] = { standard: shape(box.APP_DATA[lang].competencies), production: shape(box.APP_DATA_PRODUCTION[lang].competencies) }
  return out
}

if (process.argv[1] === path('./content-from-old-app.mjs')) {
  const content = readContent()
  let stale = 0
  for (const [lang, data] of Object.entries(content)) {
    const file = path(`../src/content/competencies.${lang}.json`)
    const text = JSON.stringify(data, null, 1) + '\n'
    if (process.argv.includes('--check')) { let cur = ''; try { cur = readFileSync(file, 'utf8') } catch {} if (cur !== text) { stale++; console.error('weicht ab: ' + file) } }
    else { writeFileSync(file, text); console.log(`${lang}: ${data.standard.length} + ${data.production.length} Kompetenzen`) }
  }
  if (stale) { console.error('Inhalte passen nicht mehr zur bisherigen App. Neu erzeugen: node scripts/content-from-old-app.mjs'); process.exit(1) }
  if (process.argv.includes('--check')) console.log('Inhalte stimmen mit der bisherigen App überein.')
}
