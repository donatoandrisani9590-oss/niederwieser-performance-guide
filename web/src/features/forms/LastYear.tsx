'use client'
import { useCallback, useState, type ReactNode } from 'react'
import { itemOpen, sectionState, toggleItem as flipItem, type HintState, type ItemMap } from '@/domain/sectionHints'
import { useTexts } from '@/i18n'
import { Icon, type IconName } from '@/ui/components/Icon'

// „Vorjahr“: zeigt direkt am Feld, was im Jahr davor an derselben Stelle stand. Nur zum Lesen, ruhig gesetzt,
// lange Texte zunächst gekürzt. Ohne Inhalt erscheint nichts.
// UX U5: Eingeblendete Hinweise (Vorjahr, Selbstreflexion) stehen nicht im Druck, wie im PDF, das nur den Bogen zeigt.
// print: für Kästen, die immer dastehen und nicht an den Schaltern hängen (vereinbarte Entwicklungsziele); sie bleiben im Druck.
// Kompetenz-Karte K1: icon wählt das Symbol (Vorgabe Uhr für das Vorjahr; Person für die Selbstreflexion, UX U13).
export function LastYear({ label, text, children, testid, print = false, icon = 'history' }: { label: string; text?: unknown; children?: ReactNode; testid?: string; print?: boolean; icon?: IconName }) {
  const t = useTexts().form.lastYear
  const [all, setAll] = useState(false)
  const value = String(text ?? '').trim()
  if (!value && !children) return null
  const long = value.length > 220 || value.split('\n').length > 3
  return (
    <div data-testid={testid || 'last-year'} className={`${print ? '' : 'no-print '}mt-1.5 flex items-start gap-2 rounded-lg border border-line-2 bg-panel/70 px-3 py-2 text-sm text-ink-60`}>
      <Icon name={icon} size={14} className="mt-0.5 shrink-0 text-nw-blue" />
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
// Kompetenz-Karte K1: on kann 'mixed' sein (nur ein Teil der Kompetenzen aufgeklappt, aria-pressed="mixed"). Dann öffnet der
// Klick alle; gemischt zeigt der Knopf einen kräftigen blauen Rand, das Symbol der Art und einen Punkt nach dem Text, das Auge
// bleibt dem Stand „alle offen“. Nachbesserung K1: Rand und Punkt heben „gemischt“ von „aus“ unter dem Zeiger ab (nicht nur Farbe).
export function HintToggle({ kind, on, onChange, label, where, title }: { kind: HintKind; on: HintState; onChange: (next: boolean) => void; label: string; where: string; title: { show: string; hide: string } }) {
  const full = on === true
  const look = full ? 'border-nw-blue bg-nw-blue-06 text-nw-blue' : on === 'mixed' ? 'border-nw-blue bg-white text-nw-blue hover:bg-nw-blue-06' : 'border-line bg-white text-ink-60 hover:border-nw-blue-25 hover:text-nw-blue'
  return (
    <button type="button" aria-pressed={on} aria-label={`${label}: ${where}`} title={full ? title.hide : title.show} data-testid={`hint-${kind}`} onClick={() => onChange(!full)}
      className={`inline-flex h-7 shrink-0 select-none items-center gap-1.5 whitespace-nowrap rounded-[7px] border px-2.5 text-xs font-medium leading-none transition-colors duration-150 max-sm:min-h-11 ${look}`}>
      <Icon name={full ? 'eye' : kind === 'prev' ? 'history' : 'user'} size={14} />{label}
      {on === 'mixed' && <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-nw-blue" />}
    </button>
  )
}

export type HintKind = 'prev' | 'self'

// Welche Hinweise in welchem Abschnitt zu sehen sind. Beim Öffnen ist alles aus (keine Informationsflut); der Schalter oben
// setzt alle Abschnitte auf einmal, die Knöpfe je Abschnitt nur ihren. Nur Anzeige, nichts davon wird gespeichert.
// Kompetenz-Karte K1: zusätzlich je Kompetenz einzeln aufklappbar (items). Die Einzelwahl lebt nur hier im Arbeitsspeicher
// (kein Browser-Speicher) und entfällt, sobald alle Kompetenzen des Abschnitts gleich stehen oder ein Knopf den ganzen
// Abschnitt setzt. Ohne Aufrufer von item und toggleItem verhält sich alles wie vorher.
const hintKey = (kind: HintKind, n: number) => `${kind}:${n}`
type HintsState = { on: Record<string, boolean>; items: Record<string, ItemMap> }
const dropItems = (items: Record<string, ItemMap>, keep: (k: string) => boolean) => Object.fromEntries(Object.entries(items).filter(([k]) => keep(k)))

export function useSectionHints(sections: number[]) {
  const [st, setSt] = useState<HintsState>({ on: {}, items: {} })
  // Abschnittswert, unverändert (für Abschnitte ohne Einzelwahl)
  const shown = useCallback((kind: HintKind, n: number) => !!st.on[hintKey(kind, n)], [st])
  // aufgeklappt an dieser Kompetenz (id) im Abschnitt n
  const item = useCallback((kind: HintKind, n: number, id: string) => itemOpen(!!st.on[hintKey(kind, n)], st.items[hintKey(kind, n)], id), [st])
  // Stand des Abschnitts über die Kompetenzen mit Inhalt (ids): true, false oder 'mixed'
  const state = useCallback((kind: HintKind, n: number, ids: string[] = []): HintState => sectionState(!!st.on[hintKey(kind, n)], st.items[hintKey(kind, n)], ids), [st])
  const toggleItem = useCallback((kind: HintKind, n: number, id: string, ids: string[]) => setSt((s) => {
    const k = hintKey(kind, n)
    const r = flipItem(!!s.on[k], s.items[k], id, ids)
    const items = dropItems(s.items, (x) => x !== k)
    return { on: { ...s.on, [k]: r.section }, items: r.items ? { ...items, [k]: r.items } : items }
  }), [])
  const set = useCallback((kind: HintKind, n: number, v: boolean) => setSt((s) => ({ on: { ...s.on, [hintKey(kind, n)]: v }, items: dropItems(s.items, (x) => x !== hintKey(kind, n)) })), [])
  const setAll = useCallback((kind: HintKind, v: boolean) => setSt((s) => ({
    on: { ...s.on, ...Object.fromEntries(sections.map((n) => [hintKey(kind, n), v])) },
    items: dropItems(s.items, (x) => !x.startsWith(`${kind}:`)),
  })), [sections])
  // ns: die Abschnitte, in denen es für diese Art etwas zu zeigen gibt (sonst zählten Abschnitte ohne Knopf mit)
  // idsOf: je Abschnitt die Kompetenzen mit Inhalt; „alle“ gilt nur, wenn jeder dieser Abschnitte ganz offen ist
  const all = (kind: HintKind, ns: number[] = sections, idsOf: Partial<Record<number, string[]>> = {}) =>
    ns.length > 0 && ns.every((n) => state(kind, n, idsOf[n] ?? []) === true)
  // UX U14: Stand über alle Abschnitte für den Schalter oben: an, aus oder „teilweise“ (nur manche Abschnitte oder Kompetenzen)
  const overall = (kind: HintKind, ns: number[] = sections, idsOf: Partial<Record<number, string[]>> = {}): HintState =>
    all(kind, ns, idsOf) ? true : ns.some((n) => state(kind, n, idsOf[n] ?? []) !== false) ? 'mixed' : false
  return { shown, item, state, toggleItem, set, setAll, all, overall }
}
