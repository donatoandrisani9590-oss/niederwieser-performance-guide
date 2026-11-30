// Rechenkern: Zielerreichung → Stufe, WAS, WIE, GPS. Reine Funktionen ohne Oberfläche.
// Sie müssen für dieselben Eingaben dieselben Ergebnisse liefern wie die bisherige App (index.html);
// das prüft src/domain/gps.test.ts mit den Originalfunktionen.

/** Umrechnung Zielerreichung in % → Stufe 1–5. Lückenlos: die untere Grenze entscheidet. */
export const LEVEL_RANGES = [
  { min: 131, level: 5 },
  { min: 111, level: 4 },
  { min: 90, level: 3 },
  { min: 70, level: 2 },
  { min: 0, level: 1 },
] as const

/** Einordnung des Ergebnisses (GPS) in fünf Bänder; Grenzen wie in der bisherigen App. */
export const RESULT_BANDS = [
  { min: 4.51, max: 5.0, level: 5 },
  { min: 3.51, max: 4.5, level: 4 },
  { min: 2.51, max: 3.5, level: 3 },
  { min: 1.51, max: 2.5, level: 2 },
  { min: 0, max: 1.5, level: 1 },
] as const

export function achievementToLevel(percent: unknown): number {
  const p = Number(percent)
  if (!Number.isFinite(p)) return 1
  const range = LEVEL_RANGES.find((r) => p >= r.min)
  return range ? range.level : 1
}

export interface WeightedGoal { weight: unknown; achievement: unknown }
export interface WeightedRating { weight: unknown; rating: number }

/** WAS: gewichteter Mittelwert der Stufen aller Ziele mit Gewicht > 0. Ohne solche Ziele 0. */
export function wasScore(goals: WeightedGoal[]): number {
  let sum = 0, weight = 0
  for (const g of goals) {
    const w = parseFloat(String(g.weight)) || 0
    if (w > 0) { sum += achievementToLevel(g.achievement) * (w / 100); weight += w }
  }
  return weight > 0 ? sum / (weight / 100) : 0
}

/** WIE: gewichteter Mittelwert der Kompetenz-Stufen. */
export function wieScore(list: WeightedRating[]): number {
  let sum = 0, weight = 0
  for (const i of list) {
    const w = parseFloat(String(i.weight)) || 0
    sum += i.rating * (w / 100)
    weight += w
  }
  return weight > 0 ? sum / (weight / 100) : 0
}

/** GPS: Ziele 50 %, Kompetenzen 50 % (mit Führung 25 % + 25 %). Ohne Ziele zählen nur die Kompetenzen. */
export function gpsScore(input: { goals: WeightedGoal[]; core: WeightedRating[]; lead?: WeightedRating[]; isLeader: boolean }): { was: number; wieCore: number; wieLead: number; gps: number; hasGoals: boolean } {
  const was = wasScore(input.goals)
  const wieCore = wieScore(input.core)
  const wieLead = wieScore(input.lead || [])
  const totalWeight = input.goals.reduce((s, g) => s + (parseFloat(String(g.weight)) || 0), 0)
  const hasGoals = input.goals.length > 0 && totalWeight > 0
  const gps = !hasGoals
    ? (input.isLeader ? wieCore * 0.5 + wieLead * 0.5 : wieCore)
    : (input.isLeader ? was * 0.5 + wieCore * 0.25 + wieLead * 0.25 : was * 0.5 + wieCore * 0.5)
  return { was, wieCore, wieLead, gps, hasGoals }
}

/** Kennungen der Kompetenzen, unter denen Stufen und Kommentare in einer Beurteilung gespeichert sind. */
export const CORE_IDS = ['fach', 'komm', 'prob', 'adapt', 'orga'] as const
export const LEAD_IDS = ['lead', 'strat', 'decide', 'exec', 'stake'] as const

/**
 * Bonus je Ziel (wie in der bisherigen App): Anteil = geplanter Bonus × Gewicht; ausgezahlt wird nach Zielerreichung,
 * höchstens 100 % je Ziel.
 */
export function bonusPayout(goals: { name?: unknown; weight?: unknown; achievement?: unknown }[], plannedBonus: unknown) {
  const planned = parseFloat(String(plannedBonus)) || 0
  const rows = goals.map((g) => {
    const weight = parseFloat(String(g.weight)) || 0, achievement = parseFloat(String(g.achievement)) || 0
    const share = planned * (weight / 100), factor = Math.min(achievement / 100, 1)
    return { name: String(g.name || ''), weight, achievement, share, factor, payout: share * factor }
  })
  const total = rows.reduce((sum, r) => sum + r.payout, 0)
  return { planned, rows, total, percent: planned > 0 ? (total / planned) * 100 : 0 }
}
