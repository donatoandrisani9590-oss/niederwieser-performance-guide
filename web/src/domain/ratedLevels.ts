// „Noch nicht bewertet“ (Januar-Paket, 24.12.2026, F11): Alle Kompetenzen stehen in einer neuen Beurteilung auf Stufe 3.
// Ob diese 3 gewählt oder nur vorbelegt ist, war nicht zu erkennen. Neue Beurteilungen merken sich deshalb, welche Stufen
// jemand angeklickt hat. Stufen, Berechnung und Prüfungen bleiben unverändert: Was nicht bewertet ist, zählt weiter als 3.
//
// Neues, optionales Feld an teamAppraisals: ratedLevels = Liste der gewählten Stufen („core:fach“, „lead:…“). Es entsteht
// nur mit dem Schalter NEXT_PUBLIC_NW_NICHT_BEWERTET und nur an neuen Beurteilungen. Fehlt es (alle bisherigen
// Unterlagen), gilt jede Stufe wie bisher, und auch beim Speichern kommt es nicht dazu.
import type { Rated, ReviewState } from './documents.ts'

export type LevelGroup = 'core' | 'lead'
/** Vorbelegte Stufe. Jede andere hat jemand eingetragen, auch in der bisherigen App. */
const PRESET = 3
const key = (group: LevelGroup, id: string) => `${group}:${id}`

/** Gespeicherte Liste der gewählten Stufen; undefined, wenn die Unterlage das Feld nicht (oder nicht als Liste) trägt. */
export const storedLevels = (v: unknown): string[] | undefined => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : undefined)

export const isUnrated = (chosen: string[] | undefined, group: LevelGroup, c: Rated): boolean => !!chosen && Number(c.rating) === PRESET && !chosen.includes(key(group, c.id))

/** Eine Stufe wurde angeklickt. Ohne Liste (alte Unterlage, Schalter aus) bleibt es dabei. */
export const chooseLevel = (chosen: string[] | undefined, group: LevelGroup, id: string): string[] | undefined => (chosen && !chosen.includes(key(group, id)) ? [...chosen, key(group, id)] : chosen)

/** Seit dem Öffnen gewählte Stufen, für den Vermerk „eingetragen von“ (dieselben Schlüssel wie in domain/authors). */
export const newlyChosen = (before: string[] | undefined, after: string[] | undefined): string[] => (after || []).filter((k) => !(before || []).includes(k))

/** Wie viele Kompetenzen noch nicht bewertet sind; Führungskompetenzen nur mit Führungsverantwortung. */
export const unratedCount = (s: Pick<ReviewState, 'core' | 'lead' | 'isLeader' | 'chosen'>): number =>
  s.core.filter((c) => isUnrated(s.chosen, 'core', c)).length + (s.isLeader ? s.lead.filter((c) => isUnrated(s.chosen, 'lead', c)).length : 0)
