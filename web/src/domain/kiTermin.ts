// KI-Assistent: Gesprächstermin aus dem Chat. Die KI speichert nichts. Sie hängt an ihre Antwort nur eine Marke;
// die App zeigt dazu einen Knopf, und erst der Klick der Person speichert den Termin (dieselben Felder wie
// „Termin planen“ unter Mein Team).
import { mentionedMembers, type KiMember } from './kiText.ts'

export interface KiTermin { name: string; at: Date }
const MARK = /@@TERMIN\|([^|@\n]{1,120})\|(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})@@/

/** Trennt die Marke vom sichtbaren Text. Eine halbe Marke (Antwort läuft noch) wird nicht angezeigt. */
export function splitTermin(text: string): { clean: string; termin: KiTermin | null } {
  const m = MARK.exec(text)
  const clean = text.replace(new RegExp(MARK.source, 'g'), '').replace(/@@[^\n]*$/, '').replace(/@$/, '').trimEnd()
  if (!m) return { clean, termin: null }
  const [y, mo, d, h, mi] = m.slice(2).map(Number)
  const at = new Date(y, mo - 1, d, h, mi)
  // nur ein Datum, das es gibt (kein 31.02., keine 25 Uhr)
  const real = at.getFullYear() === y && at.getMonth() === mo - 1 && at.getDate() === d && at.getHours() === h && at.getMinutes() === mi
  return { clean, termin: real ? { name: m[1].trim(), at } : null }
}

/** Die Person aus dem eigenen Team, die gemeint ist: genauer Name, sonst nur ein eindeutiger Treffer. */
export function terminMember(name: string, team: KiMember[]): KiMember | null {
  const wanted = name.trim().toLowerCase()
  const exact = team.filter((m) => m.name.trim().toLowerCase() === wanted)
  if (exact.length === 1) return exact[0]
  if (exact.length > 1) return null
  const hits = mentionedMembers(name, team, 2)
  return hits.length === 1 ? hits[0] : null
}

/** Zeile für die KI, damit sie „morgen“ oder „nächsten Dienstag“ ausrechnen kann. */
export function todayLine(now = new Date()): string {
  const day = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'][now.getDay()]
  const p = (n: number) => String(n).padStart(2, '0')
  return `Heute: ${day}, ${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`
}
