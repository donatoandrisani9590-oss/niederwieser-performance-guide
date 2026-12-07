'use client'
import { useCallback, useState, type ReactNode } from 'react'
import { useTexts } from '@/i18n'
import { Icon } from '@/ui/components/Icon'

// „Vorjahr“: zeigt direkt am Feld, was im Jahr davor an derselben Stelle stand. Nur zum Lesen, ruhig gesetzt,
// lange Texte zunächst gekürzt. Ohne Inhalt erscheint nichts.
// UX U5: Eingeblendete Hinweise (Vorjahr, Selbstreflexion) stehen nicht im Druck, wie im PDF, das nur den Bogen zeigt.
// print: für Kästen, die immer dastehen und nicht an den Schaltern hängen (vereinbarte Entwicklungsziele); sie bleiben im Druck.
export function LastYear({ label, text, children, testid, print = false }: { label: string; text?: unknown; children?: ReactNode; testid?: string; print?: boolean }) {
  const t = useTexts().form.lastYear
  const [all, setAll] = useState(false)
  const value = String(text ?? '').trim()
  if (!value && !children) return null
  const long = value.length > 220 || value.split('\n').length > 3
  return (
    <div data-testid={testid || 'last-year'} className={`${print ? '' : 'no-print '}mt-1.5 flex items-start gap-2 rounded-lg border border-line-2 bg-panel/70 px-3 py-2 text-sm text-ink-60`}>
      <Icon name="history" size={14} className="mt-0.5 shrink-0 text-nw-blue" />
      <div className="min-w-0 flex-1">
        <div className="text-xs font-semibold text-nw-blue">{label}</div>
        {value && <p className={`mt-0.5 whitespace-pre-wrap break-words text-ink ${long && !all ? 'max-h-[4.5em] overflow-hidden' : ''}`}>{value}</p>}
        {value && long && <button type="button" onClick={() => setAll((v) => !v)} className="mt-1 rounded-sm text-xs font-medium text-nw-blue underline-offset-2 hover:underline">{all ? t.less : t.more}</button>}
        {children}
      </div>
    </div>
  )
}

// Umschalter je Abschnitt (Wunsch des Auftraggebers vom 07.12.2026): blendet die Vorjahres-Hinweise oder die Hinweise aus der
// Selbstreflexion nur in diesem Abschnitt ein oder aus. Gedrückt: blaue Fläche und Auge statt des Symbols (nicht nur Farbe).
// Der Name nennt den Abschnitt, damit Vorleser die gleichnamigen Knöpfe der Abschnitte unterscheiden.
// title: kurzer Hinweis beim Überfahren, was der Knopf tut (je nach Stand ein- oder ausblenden)
export function HintToggle({ kind, on, onChange, label, where, title }: { kind: HintKind; on: boolean; onChange: (next: boolean) => void; label: string; where: string; title: { show: string; hide: string } }) {
  return (
    <button type="button" aria-pressed={on} aria-label={`${label}: ${where}`} title={on ? title.hide : title.show} data-testid={`hint-${kind}`} onClick={() => onChange(!on)}
      className={`inline-flex h-7 shrink-0 select-none items-center gap-1.5 whitespace-nowrap rounded-[7px] border px-2.5 text-xs font-medium leading-none transition-colors duration-150 max-sm:min-h-11 ${on ? 'border-nw-blue bg-nw-blue-06 text-nw-blue' : 'border-line bg-white text-ink-60 hover:border-nw-blue-25 hover:text-nw-blue'}`}>
      <Icon name={on ? 'eye' : kind === 'prev' ? 'history' : 'user'} size={14} />{label}
    </button>
  )
}

export type HintKind = 'prev' | 'self'

// Welche Hinweise in welchem Abschnitt zu sehen sind. Beim Öffnen ist alles aus (keine Informationsflut); der Schalter oben
// setzt alle Abschnitte auf einmal, die Knöpfe je Abschnitt nur ihren. Nur Anzeige, nichts davon wird gespeichert.
export function useSectionHints(sections: number[]) {
  const [on, setOn] = useState<Record<string, boolean>>({})
  const key = (kind: HintKind, n: number) => `${kind}:${n}`
  const shown = useCallback((kind: HintKind, n: number) => !!on[key(kind, n)], [on])
  const set = useCallback((kind: HintKind, n: number, v: boolean) => setOn((m) => ({ ...m, [key(kind, n)]: v })), [])
  const setAll = useCallback((kind: HintKind, v: boolean) => setOn((m) => ({ ...m, ...Object.fromEntries(sections.map((n) => [key(kind, n), v])) })), [sections])
  // ns: die Abschnitte, in denen es für diese Art etwas zu zeigen gibt (sonst zählten Abschnitte ohne Knopf mit)
  const all = (kind: HintKind, ns: number[] = sections) => ns.length > 0 && ns.every((n) => !!on[key(kind, n)])
  return { shown, set, setAll, all }
}
