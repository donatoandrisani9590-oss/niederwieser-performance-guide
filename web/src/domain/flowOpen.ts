// U16: Welche Abschnitte eines Bogens noch offen sind, für die Markierung „noch offen“ in Schrittleiste und Gliederung.
// Bewusst keine eigene Regel: Die Funktionen ordnen nur die vorhandenen Prüfungen (Pflichtangaben beim Abschicken,
// selfOpenPoints, completionCheck) den Abschnitten zu. So sagen Gliederung und Abschluss-Dialog immer dasselbe.
// Abschnitte ohne eigene Prüfung bleiben neutral (false), auch wenn sie leer sind.
import type { CompletionCheck } from './documents.ts'
import type { selfOpenPoints } from './selfDoc.ts'

/**
 * Selbstreflexion, sechs Abschnitte: 1 Angaben, 2 Ziele, 3 Kompetenzen, 4 Stärken und Entwicklungsfelder,
 * 5 Karriere und Wünsche, 6 Feedback.
 * aboutMissing: Name fehlt oder (ohne Mitarbeiter-Eintrag) die Adresse der Führungskraft, wie beim Abschicken.
 * goalsUnrated: vorbelegte Ziele ohne eingetragene Erreichung, wie im Abschluss-Dialog.
 */
export function selfOpenSteps(open: ReturnType<typeof selfOpenPoints>, extra: { aboutMissing: boolean; goalsUnrated: boolean }): boolean[] {
  return [
    extra.aboutMissing,
    open.goals || extra.goalsUnrated,
    open.noComment > 0,
    open.strengths || open.development || open.measures,
    open.wishes,
    open.feedback,
  ]
}

/** Beurteilung, sechs Abschnitte: 2 (Ziele) und 4 (Stärken und Entwicklung) haben eine Prüfung, 3 (Kompetenzen) nur, wenn
 *  sich die Beurteilung die gewählten Stufen merkt (unrated, domain/ratedLevels). */
export function reviewOpenSteps(c: CompletionCheck): boolean[] {
  return [false, c.noGoals || c.unnamedWeighted > 0 || c.noAchievement > 0 || c.blockedTotal !== null, (c.unrated || 0) > 0, c.noDevelopment, false, false]
}

/** Zielvereinbarung, drei Abschnitte: 2 (Ziele) und 3 (Entwicklungsziele) haben eine Prüfung. */
export function goalsOpenSteps(c: CompletionCheck): boolean[] {
  return [false, c.noGoals || c.unnamedWeighted > 0 || c.blockedTotal !== null, c.noDevelopment]
}
