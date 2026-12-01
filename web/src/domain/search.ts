// Suche (Strg K): Seiten, Personen, deren Unterlagen und Fachbegriffe in einer Liste. Reine Auswahl und Reihenfolge; nur lesen.
import type { FileYear } from './personFile.ts'
import type { CellState } from './teamView.ts'

export type SearchKind = 'page' | 'person' | 'action' | 'term'
export interface SearchItem {
  kind: SearchKind; label: string; hint: string; href: string
  /** Zusätzliche Suchwörter (andere Bezeichnungen, Inhalte der Seite); werden nicht angezeigt */
  keywords?: string
}

/** Kleinschreibung ohne Akzente; Umlaute und ihre Umschrift gelten als gleich („Müller“ = „Mueller“ = „Muller“). */
export const norm = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ß/g, 'ss').replace(/([aou])e/g, '$1')
const words = (s: string) => norm(s).split(/[^a-z0-9]+/).filter(Boolean)

/** Tippfehler: Abstand höchstens `max` (einfügen, löschen, ersetzen, zwei Nachbarn vertauscht). */
function near(a: string, b: string, max: number): boolean {
  if (Math.abs(a.length - b.length) > max) return false
  let prev2: number[] = [], prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1)
      cur.push(v)
    }
    prev2 = prev; prev = cur
  }
  return prev[b.length] <= max
}

/** Rang eines Suchworts in einem Eintrag: 0 Beginn der Bezeichnung … 5 Tippfehler; -1 kein Treffer. */
function tokenRank(token: string, label: string, labelWords: string[], extra: string, keyWords: string[], first: boolean): number {
  if (first && label.startsWith(token)) return 0
  if (labelWords.some((w) => w.startsWith(token))) return 1
  if (label.includes(token)) return 2
  if (extra.includes(token)) return 3
  // Zahlen (Jahre) müssen genau stimmen
  const max = /[0-9]/.test(token) ? 0 : token.length >= 8 ? 2 : token.length >= 5 ? 1 : 0
  if (max === 0) return -1
  // Vertippt: gegen den gleich langen Anfang jedes Wortes (so findet „beurteilng“ auch „Beurteilung 2026“)
  const close = (w: string) => near(token, w.slice(0, token.length), max) || near(token, w.slice(0, token.length + 1), max)
  if (labelWords.some(close)) return 4
  // im Zusatz nur gegen die Suchwörter, nicht gegen Erklärtexte (sonst trifft fast jedes kurze Wort irgendetwas)
  return keyWords.some(close) ? 5 : -1
}

/**
 * Jedes Suchwort muss treffen (Bezeichnung, Zusatz oder Suchwörter). Reihenfolge: Summe der Ränge
 * (Beginn der Bezeichnung, Beginn eines Wortes, irgendwo in der Bezeichnung, im Zusatz, Tippfehler),
 * dann Seiten vor Personen vor Unterlagen vor Begriffen, dann nach Alphabet. Ohne Eingabe: nur die Seiten.
 */
export function searchItems(items: SearchItem[], query: string, max = 8): SearchItem[] {
  const q = norm(query.trim())
  const order: Record<SearchKind, number> = { page: 0, person: 1, action: 2, term: 3 }
  if (!q) return items.filter((i) => i.kind === 'page').slice(0, max)
  const tokens = q.split(/\s+/).filter(Boolean)
  const rank = (i: SearchItem) => {
    const label = norm(i.label), extra = norm(`${i.hint} ${i.keywords || ''}`)
    const lw = words(i.label), ew = words(i.keywords || '')
    // die ganze Eingabe am Beginn der Bezeichnung schlägt alles
    if (label.startsWith(q)) return 0
    let sum = 0
    for (let k = 0; k < tokens.length; k++) {
      const r = tokenRank(tokens[k], label, lw, extra, ew, k === 0)
      if (r < 0) return -1
      sum += r
    }
    return tokens.length > 1 ? sum + 0.5 : sum
  }
  // Unterlagen bleiben in der gelieferten Reihenfolge (je Person das neueste Jahr zuerst), alles andere nach Alphabet
  return items.map((i, n) => ({ i, n, r: rank(i) })).filter((x) => x.r >= 0)
    .sort((a, b) => a.r - b.r || order[a.i.kind] - order[b.i.kind] || (a.i.kind === 'action' ? a.n - b.n : a.i.label.localeCompare(b.i.label, 'de'))).slice(0, max).map((x) => x.i)
}

/** Stellen in der Bezeichnung, die ein Suchwort trifft (zum Hervorheben). Bereiche überlappen nicht. */
export function matchRanges(label: string, query: string): [number, number][] {
  const tokens = norm(query.trim()).split(/\s+/).filter(Boolean)
  // Zeichen für Zeichen normalisieren, damit die Stellen zur angezeigten Bezeichnung passen
  const map: number[] = []
  let flat = ''
  for (let i = 0; i < label.length; i++) {
    const n = label[i].normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ß/g, 'ss')
    // wie norm(): ein „e“ nach a, o, u zählt nicht (Mueller = Muller), bleibt aber Teil der markierten Stelle
    for (const ch of n) { if (ch === 'e' && /[aou]$/.test(flat)) continue; flat += ch; map.push(i) }
  }
  const hits: [number, number][] = []
  for (const tok of tokens) {
    const at = flat.indexOf(tok)
    if (at >= 0) hits.push([map[at], map[at + tok.length - 1] + 1])
  }
  hits.sort((a, b) => a[0] - b[0])
  return hits.filter((h, i) => i === 0 || h[0] >= hits[i - 1][1])
}

export interface ActionTexts {
  review: (y: string) => string; self: (y: string) => string; goals: (y: string) => string; progress: string
  state: (s: CellState, kind: 'review' | 'self' | 'goals') => string; gps: (n: number) => string
}
/** Unterlagen einer Person als direkte Sprungziele („Clara Beispiel · Beurteilung 2026“). Höchstens die drei jüngsten Jahre. */
export function personActions(member: { id: string; name?: unknown }, years: FileYear[], t: ActionTexts, currentYear: string): SearchItem[] {
  const name = String(member.name || '').trim()
  if (!name) return []
  const id = encodeURIComponent(member.id)
  const form = (kind: 'ziele' | 'beurteilung', year: string, docId?: string) => `/team/${kind}?m=${id}&jahr=${year}${docId ? `&id=${encodeURIComponent(docId)}` : ''}`
  const out: SearchItem[] = []
  const add = (label: string, hint: string, href: string, keywords = '') => { if (!out.some((o) => o.href === href)) out.push({ kind: 'action', label: `${name} · ${label}`, hint, href, keywords }) }
  for (const y of years.slice(0, 3)) {
    const s = y.status
    if (!(s.reviewPdf && !s.reviewDigital)) add(t.review(y.year), t.state(y.review, 'review') + (y.gps !== null ? ' · ' + t.gps(y.gps) : ''), form('beurteilung', y.year, s.reviewDigital?.id), 'bewertung gps review valutazione')
    if (s.selfDigital) add(t.self(y.year), t.state(y.self, 'self'), `/team/selbst?m=${id}&jahr=${y.year}`, 'selbsteinschätzung self autovalutazione')
    if (!(s.goalsPdf && !s.goalsDigital)) add(t.goals(y.nextYear), t.state(y.goalsNext, 'goals'), form('ziele', y.nextYear, s.goalsDigital?.id), 'ziele goals obiettivi')
    if (s.goalsForReview && !s.goalsForReview.isPdfUpload) add(t.goals(y.year), t.state(y.goalsThis, 'goals'), form('ziele', y.year, s.goalsForReview.id), 'ziele goals obiettivi')
    if (y.year === currentYear && s.goalsForReview) add(t.progress, '', `/team/zwischenstand?m=${id}`, 'check-in stand maßnahmen ampel')
  }
  return out
}
