// Suche (Strg K): Seiten, Personen, deren Unterlagen und Fachbegriffe in einer Liste. Reine Auswahl und Reihenfolge; nur lesen.
import type { FileYear } from './personFile.ts'
import { selfReadable } from './selfDoc.ts'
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
function tokenRank(token: string, label: string, labelWords: string[], extra: string, keyWords: string[], first: boolean, initials: string): number {
  if (first && label.startsWith(token)) return 0
  if (labelWords.some((w) => w.startsWith(token))) return 1
  // Anfangsbuchstaben einer Person („cb“ findet Clara Beispiel)
  if (initials && token.length >= 2 && initials.startsWith(token)) return 1.5
  if (label.includes(token)) return 2
  // Wortform: die Eingabe ist länger als das Wort („beurteilungen“ findet „Beurteilung“)
  const form = (w: string) => w.length >= 5 && token.length > w.length && token.length - w.length <= 3 && token.startsWith(w)
  if (labelWords.some(form)) return 2.5
  if (extra.includes(token)) return 3
  if (keyWords.some(form)) return 3.5
  // Zahlen (Jahre) müssen genau stimmen
  const max = /[0-9]/.test(token) ? 0 : token.length >= 8 ? 2 : token.length >= 5 ? 1 : 0
  if (max === 0) return -1
  // Vertippt: gegen den gleich langen Anfang jedes Wortes (so findet „beurteilng“ auch „Beurteilung 2026“)
  const close = (w: string) => near(token, w.slice(0, token.length), max) || near(token, w.slice(0, token.length + 1), max)
  if (labelWords.some(close)) return 4
  // im Zusatz nur gegen die Suchwörter, nicht gegen Erklärtexte (sonst trifft fast jedes kurze Wort irgendetwas)
  return keyWords.some(close) ? 5 : -1
}

// Füllwörter zählen nicht („beurteilung von clara“, „obiettivi di clara“, „review for clara“)
const STOP = new Set(['der', 'die', 'das', 'den', 'dem', 'des', 'von', 'vom', 'fur', 'und', 'mit', 'zu', 'zur', 'zum', 'im', 'in', 'di', 'del', 'della', 'dei', 'per', 'il', 'la', 'lo', 'con', 'of', 'the', 'for', 'and', 'to'])
const ORDER: Record<SearchKind, number> = { page: 0, person: 1, action: 2, term: 3 }

/** Ein Eintrag, einmal für die Suche aufbereitet (Kleinschreibung, Wörter, Anfangsbuchstaben). */
export interface Prepared { i: SearchItem; n: number; label: string; extra: string; lw: string[]; ew: string[]; ini: string }
/** Bereitet die Liste einmal auf; danach kostet jeder Tastendruck nur noch den Vergleich. */
export function prepare(items: SearchItem[]): Prepared[] {
  return items.map((i, n) => {
    const lw = words(i.label)
    return { i, n, label: norm(i.label), extra: norm(`${i.hint} ${i.keywords || ''}`), lw, ew: words(i.keywords || ''), ini: i.kind === 'person' && lw.length > 1 ? lw.map((w) => w[0]).join('') : '' }
  })
}

/**
 * Alle Treffer, bester zuerst. Jedes Suchwort muss treffen (Bezeichnung, Zusatz oder Suchwörter); Füllwörter zählen nicht.
 * Reihenfolge: Summe der Ränge (Beginn der Bezeichnung, Beginn eines Wortes, Anfangsbuchstaben, irgendwo in der
 * Bezeichnung, Wortform, im Zusatz, Tippfehler), dann Seiten vor Personen vor Unterlagen vor Begriffen, dann nach Alphabet.
 */
export function rankAll(prep: Prepared[], query: string): SearchItem[] {
  const q = norm(query.trim())
  if (!q) return []
  const all = q.split(/\s+/).filter(Boolean)
  const kept = all.filter((tok) => !STOP.has(tok))
  const tokens = kept.length ? kept : all
  const rank = (p: Prepared) => {
    // die ganze Eingabe am Beginn der Bezeichnung schlägt alles
    if (p.label.startsWith(q)) return 0
    let sum = 0
    for (let k = 0; k < tokens.length; k++) {
      const r = tokenRank(tokens[k], p.label, p.lw, p.extra, p.ew, k === 0, p.ini)
      if (r < 0) return -1
      sum += r
    }
    return tokens.length > 1 ? sum + 0.5 : sum
  }
  // Unterlagen bleiben in der gelieferten Reihenfolge (je Person das neueste Jahr zuerst), alles andere nach Alphabet
  return prep.map((p) => ({ p, r: rank(p) })).filter((x) => x.r >= 0)
    .sort((a, b) => a.r - b.r || ORDER[a.p.i.kind] - ORDER[b.p.i.kind] || (a.p.i.kind === 'action' ? a.p.n - b.p.n : a.p.i.label.localeCompare(b.p.i.label, 'de'))).map((x) => x.p.i)
}

/** Die besten Treffer als eine Liste. Ohne Eingabe: nur die Seiten. */
export function searchItems(items: SearchItem[], query: string, max = 8): SearchItem[] {
  if (!query.trim()) return items.filter((i) => i.kind === 'page').slice(0, max)
  return rankAll(prepare(items), query).slice(0, max)
}

export interface SearchGroup { kind: SearchKind; items: SearchItem[] }
const CAP: Record<SearchKind, number> = { page: 4, person: 5, action: 6, term: 3 }
/**
 * Treffer nach Art gruppiert. Die Gruppe mit dem besten Treffer steht oben, innerhalb der Gruppe bleibt die Reihenfolge.
 * Ohne Filter je Art nur die besten (damit jede Art sichtbar bleibt), mit Filter bis zu 30 dieser Art.
 */
export function groupResults(ranked: SearchItem[], only: SearchKind | 'all'): SearchGroup[] {
  const groups: SearchGroup[] = []
  for (const item of ranked) {
    if (only !== 'all' && item.kind !== only) continue
    let g = groups.find((x) => x.kind === item.kind)
    if (!g) { g = { kind: item.kind, items: [] }; groups.push(g) }
    if (g.items.length < (only === 'all' ? CAP[item.kind] : 30)) g.items.push(item)
  }
  return groups
}
/** Zahl der Treffer je Art (für die Filter-Knöpfe). */
export function countKinds(ranked: SearchItem[]): Record<SearchKind, number> {
  const out: Record<SearchKind, number> = { page: 0, person: 0, action: 0, term: 0 }
  for (const i of ranked) out[i.kind]++
  return out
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
  /** N4: Zusatz, wenn ein Eintrag in die Akte statt in die Unterlage führt („öffnet die Akte“) */
  toFile: string
}
/** Unterlagen einer Person als direkte Sprungziele („Clara Beispiel · Beurteilung 2026“). Höchstens die drei jüngsten Jahre.
 *  `isHr`: sucht HR? Nur HR liest eine begonnene Selbstreflexion (U30). */
export function personActions(member: { id: string; name?: unknown }, years: FileYear[], t: ActionTexts, currentYear: string, isHr: boolean): SearchItem[] {
  const name = String(member.name || '').trim()
  if (!name) return []
  const id = encodeURIComponent(member.id)
  const form = (kind: 'ziele' | 'beurteilung', year: string, docId?: string) => `/team/${kind}?m=${id}&jahr=${year}${docId ? `&id=${encodeURIComponent(docId)}` : ''}`
  const out: SearchItem[] = []
  // Doppelt ist ein Eintrag mit demselben Ziel und derselben Bezeichnung (dieselbe Zielvereinbarung als Folgejahr und als
  // laufendes Jahr). Begonnene Selbstreflexionen mehrerer Jahre führen alle in die Akte und bleiben je Jahr stehen (U30).
  const add = (label: string, hint: string, href: string, keywords = '') => { const full = `${name} · ${label}`; if (!out.some((o) => o.href === href && o.label === full)) out.push({ kind: 'action', label: full, hint, href, keywords }) }
  for (const y of years.slice(0, 3)) {
    const s = y.status
    if (!(s.reviewPdf && !s.reviewDigital)) add(t.review(y.year), t.state(y.review, 'review') + (y.gps !== null ? ' · ' + t.gps(y.gps) : ''), form('beurteilung', y.year, s.reviewDigital?.id), 'bewertung gps review valutazione')
    // U28: Eine begonnene Selbstreflexion hieß bis U26 „Entwurf“; die alte Eingabe trifft weiter, in allen drei Sprachen.
    // „Begonnen“ (it „Iniziata“, en „Started“) trifft über den Zusatz.
    // U30: Den Inhalt einer begonnenen Selbstreflexion zeigt der Leser nur HR (selfReadable). Alle anderen führt der
    // Eintrag in die Akte der Person, wo der Stand „Begonnen“ steht, statt in die Sperre.
    // N4: Führt der Eintrag in die Akte, sagt der Zusatz das (sichtbar und für Vorleser), damit das Ziel vorhersehbar ist.
    if (s.selfDigital) { const readable = selfReadable(s.selfDigital, isHr); add(t.self(y.year), t.state(y.self, 'self') + (readable ? '' : ' · ' + t.toFile), readable ? `/team/selbst?m=${id}&jahr=${y.year}` : `/team/akte?m=${id}`, 'selbsteinschätzung self autovalutazione' + (y.self === 'draft' ? ' entwurf bozza draft' : '')) }
    if (!(s.goalsPdf && !s.goalsDigital)) add(t.goals(y.nextYear), t.state(y.goalsNext, 'goals'), form('ziele', y.nextYear, s.goalsDigital?.id), 'ziele goals obiettivi')
    if (s.goalsForReview && !s.goalsForReview.isPdfUpload) add(t.goals(y.year), t.state(y.goalsThis, 'goals'), form('ziele', y.year, s.goalsForReview.id), 'ziele goals obiettivi')
    if (y.year === currentYear && s.goalsForReview) add(t.progress, '', `/team/zwischenstand?m=${id}`, 'check-in stand maßnahmen ampel')
  }
  return out
}
