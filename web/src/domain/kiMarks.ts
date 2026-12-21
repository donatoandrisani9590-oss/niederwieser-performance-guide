// KI-Assistent: Zeilen, die die KI ans Ende einer Antwort setzt und aus denen die App Knöpfe oder Hinweise macht
// (Seite öffnen, Anschlussfragen, Formulierung für ein Ziel, Tipp zur Schreibhilfe, Gesprächstermin). Reine Funktionen.
// Die KI löst damit nie selbst etwas aus: Erst ein Klick der Person bewirkt etwas. Im sichtbaren Text stehen die
// Zeilen nie, auch nicht, solange die Antwort noch läuft.
import { splitTermin, type KiTermin } from './kiTermin.ts'

export interface KiGoalDraft { name: string; target: string }
export interface KiMarks { clean: string; termin: KiTermin | null; pages: string[]; next: string[]; goal: KiGoalDraft | null; tip: string }
export interface KiPage { href: string; label: string }

const values = (text: string, tag: string) => [...text.matchAll(new RegExp(`@@${tag}\\|([^@\\n]*)@@`, 'g'))].map((m) => m[1].trim()).filter(Boolean)
const oneLine = (v: string | undefined) => String(v || '').replace(/\s+/g, ' ').trim()

/** Trennt die Zeilen für die App vom sichtbaren Text. Eine halbe Zeile (Antwort läuft noch) bleibt verborgen. */
export function splitMarks(text: string): KiMarks {
  const goal = values(text, 'ZIEL')[0]?.split('|')
  const clean = text
    .replace(/[ \t]*@@[A-ZÄÖÜ]+\|[^@\n]*@@[ \t]*/g, '')
    .replace(/@@[^\n]*$/, '').replace(/@$/, '')
    .replace(/\n{3,}/g, '\n\n').trimEnd()
  return {
    clean,
    termin: splitTermin(text).termin,
    pages: [...new Set(values(text, 'SEITE'))].slice(0, 2),
    next: [...new Set(values(text, 'WEITER').map(oneLine))].filter((q) => q.length <= 90).slice(0, 3),
    goal: goal && oneLine(goal[0]) ? { name: oneLine(goal[0]), target: oneLine(goal.slice(1).join(', ')) } : null,
    tip: oneLine(values(text, 'TIPP')[0]),
  }
}

/** Liste der Seiten, die diese Person öffnen darf, als Kontext für die KI. Die Überschrift steht so in der Anweisung. */
export const pagesText = (pages: KiPage[]) => (pages.length === 0 ? '' : `Seiten für diese Person:\n${pages.map((p) => `${p.href} = ${p.label}`).join('\n')}`)
/** Nur Seiten aus der Liste werden zu einem Verweis; alles andere, was die KI nennt, fällt weg. */
export const allowedPages = (hrefs: string[], pages: KiPage[]): KiPage[] => hrefs.flatMap((h) => pages.filter((p) => p.href === h).slice(0, 1))

/** Text mit **fett** in Stücke zerlegt (nie als HTML ausgeführt). Ein offenes ** am Ende (Antwort läuft) verschwindet. */
export function boldParts(line: string): { text: string; bold: boolean }[] {
  const out: { text: string; bold: boolean }[] = []
  line.split(/\*\*(.+?)\*\*/).forEach((part, i) => { const text = part.replace(/\*\*/g, ''); if (text) out.push({ text, bold: i % 2 === 1 }) })
  return out
}
