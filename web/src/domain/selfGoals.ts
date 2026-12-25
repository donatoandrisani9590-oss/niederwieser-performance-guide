// UX U12: Selbsteinschätzung der Ziele den Zielen der Beurteilung zuordnen. Reine Anzeige, die Eingaben werden nie verändert.
// Zugeordnet wird nur über den gleichen Zielnamen (ohne Groß- und Kleinschreibung und doppelte Leerzeichen). Steht derselbe
// Name mehrmals da, gilt die Reihenfolge. Was kein Gegenstück hat, geht nicht verloren, sondern bleibt im Sammelkasten.

type Row = Record<string, unknown>
const key = (v: unknown) => String(v ?? '').trim().replace(/\s+/g, ' ').toLowerCase()

/** matched: je Ziel der Beurteilung (gleiche Reihenfolge) das Gegenstück oder undefined; rest: Ziele nur in der Selbstreflexion */
export function matchSelfGoals(goals: { name?: unknown }[], self: Row[]): { matched: (Row | undefined)[]; rest: Row[] } {
  const free = self.filter((g) => key(g.name) !== '')
  const matched = goals.map((g) => {
    const name = key(g.name)
    const at = name ? free.findIndex((x) => key(x.name) === name) : -1
    return at < 0 ? undefined : free.splice(at, 1)[0]
  })
  return { matched, rest: free }
}

/** Erreichung in Prozent, wie sie in der Selbstreflexion steht (leer oder unlesbar gilt wie im Bogen als 0) */
export const selfPercent = (g: Row): number => Number(g.achievement) || 0
