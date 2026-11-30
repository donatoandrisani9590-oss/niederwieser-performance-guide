// Suche (Strg K): Seiten, Personen und Fachbegriffe in einer Liste. Reine Auswahl und Reihenfolge; nur lesen.
export type SearchKind = 'page' | 'person' | 'term'
export interface SearchItem { kind: SearchKind; label: string; hint: string; href: string }

const norm = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
/**
 * Treffer in dieser Reihenfolge: Beginn der Bezeichnung, Beginn eines Wortes, irgendwo in der Bezeichnung, im Zusatz.
 * Bei gleichem Rang: Seiten vor Personen vor Begriffen, dann nach Alphabet. Ohne Eingabe: nur die Seiten.
 */
export function searchItems(items: SearchItem[], query: string, max = 8): SearchItem[] {
  const q = norm(query.trim())
  const order: Record<SearchKind, number> = { page: 0, person: 1, term: 2 }
  if (!q) return items.filter((i) => i.kind === 'page').slice(0, max)
  const rank = (i: SearchItem) => {
    const label = norm(i.label)
    if (label.startsWith(q)) return 0
    if (label.split(/[^a-z0-9]+/).some((w) => w.startsWith(q))) return 1
    if (label.includes(q)) return 2
    return norm(i.hint).includes(q) ? 3 : -1
  }
  return items.map((i) => ({ i, r: rank(i) })).filter((x) => x.r >= 0)
    .sort((a, b) => a.r - b.r || order[a.i.kind] - order[b.i.kind] || a.i.label.localeCompare(b.i.label, 'de')).slice(0, max).map((x) => x.i)
}
