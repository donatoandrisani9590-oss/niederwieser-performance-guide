'use client'
import { useCallback, useId, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { Tooltip } from 'radix-ui'
import { useTexts } from '@/i18n'
import { Icon } from '@/ui/components/Icon'
import { compIcon } from './compIcons'
import { LevelGuidePanel, LevelTipBody, useLevelComp } from './LevelGuide'
import { useReadOnly } from './parts'

// Kompetenz-Karte K4 (Wunsch des Auftraggebers vom 08.12.2026): jede Kompetenz als ruhige weiße Karte. Links Symbol, Name,
// „Stufen erklärt“ und der Kurztext der gewählten Stufe; rechts hinter einer feinen Linie die fünf Stufen mit Legende
// (Selbsteinschätzung und Vorjahr, die Vorjahresstufe steht immer da). Darunter die aufklappbaren Begründungen je
// Kompetenz (Selbst vor Vorjahr, nur mit Inhalt), das eigene Feld und die Fußzeile mit Vermerk und „Kommentieren“.
// Gesamtprüfung: „Kommentieren“ steht in jeder Karte am selben Ort, zuletzt in der Fußzeile (Plan 5.6, U13), nie im Kopf.
// Nur Darstellung: gewählt und gespeichert wird wie bisher nur die Stufe 1 bis 5 über onChange, die Aufklapp-Wahl lebt im
// Bogen (useSectionHints) und wird nie gespeichert.

/** Aufklappbare Zeile einer Karte (Begründung aus der Selbstreflexion bzw. aus dem Vorjahr) */
export interface CardRow { kind: 'self' | 'prev'; label: string; open: boolean; onToggle: () => void; children: ReactNode }

// Ab dieser Inhaltsbreite der Karte (px) stehen die Stufen rechts neben dem Namen, sonst darunter. Gemessen wird die Karte
// selbst, nicht das Fenster: Neben der Selbstreflexion oder mit Seitenleiste ist sie auch am großen Bildschirm schmal.
// Keine CSS-Container-Abfrage: die verschöbe die Beschreibung der Stufe (Tooltip ohne Portal).
const WIDE_FROM = 544

function useWide() {
  // schmal als sicherer Ausgangswert (auch beim Server-Rendern); gemessen wird sofort beim Einhängen, vor dem ersten Bild
  const [wide, setWide] = useState(false)
  const ref = useCallback((el: HTMLLIElement | null) => {
    if (!el) return
    const cs = getComputedStyle(el)
    setWide(el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) >= WIDE_FROM)
    if (typeof ResizeObserver === 'undefined') return
    // Der Wechsel der Fassung ändert nur die Höhe, nicht die Breite: keine Schleife.
    // Kompetenz-Karte, Gesamtprüfung: Ein verborgener Schritt misst 0 px und steht schmal. Beim Schrittwechsel wird die Karte
    // sichtbar; flushSync rendert die breite Fassung noch vor dem nächsten Bild, sonst blitzt kurz die schmale auf.
    const ro = new ResizeObserver(([e]) => { const w = e.contentRect.width >= WIDE_FROM; flushSync(() => setWide(w)) })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [wide, ref] as const
}

export function CompetencyCard({ group, compId, name, anchors, value, onChange, pickerLabel, self = 0, selfLabel, last = 0, lastLabel, rows = [], alert, field, note, mark, unrated = false }: {
  group: 'core' | 'lead'; /** Kennung der Kompetenz (fach, komm, …) */ compId: string; name: string; anchors: readonly string[] | undefined
  value: number; onChange: (n: number) => void; pickerLabel: string
  /** nur Beurteilung: Stufe aus der Selbstreflexion (0 = keine) */
  self?: number; selfLabel?: string
  /** Vorjahresstufe, immer sichtbar (0 = keine) */
  last?: number; lastLabel: string
  /** nur Zeilen mit Inhalt, Reihenfolge Selbst vor Vorjahr */
  rows?: CardRow[]
  /** Abweichung (nur Beurteilung); undefined = keine Live-Hülle */
  alert?: ReactNode
  /** eigenes Feld (Begründung bzw. Kommentar) */
  field: ReactNode
  /** Vermerk und „Kommentieren“ (nur Beurteilung), beide in der Fußzeile */
  note?: ReactNode; mark?: ReactNode
  /** nur Beurteilung: noch keine Stufe gewählt (domain/ratedLevels). Dann ist keine markiert, und ein Satz sagt, dass sie bis dahin als 3 zählt. */
  unrated?: boolean
}) {
  const f = useTexts().form, g = f.levelGuide
  const { comp, set, choose } = useLevelComp(group, compId)
  const [guideOpen, setGuideOpen] = useState(false)
  const [wide, measure] = useWide()
  const uid = useId()
  const panelId = `${uid}-guide`, legendId = `${uid}-legend`, unratedId = `${uid}-unrated`
  const shown = unrated ? 0 : value
  const short = (n: number) => anchors?.[n - 1] || ''
  const ro = useReadOnly()
  const icon = compIcon(compId)
  const legend = self > 0 || last > 0
  const selfText = selfLabel || g.self
  // Kompetenz-Karte, Feinschliff: Zwei Zeilen stehen nur breit nebeneinander, die Panels dann darunter. Sonst folgt jeder
  // Zeile direkt ihr Panel, damit man sieht, was zu welcher Zeile gehört.
  const pair = wide && rows.length > 1
  // Name = sichtbarer Text und Kompetenz (sr-only); kein aria-label (Tests suchen Felder über „Begründung“)
  const rowButton = (r: CardRow) => (
    <button key={r.kind} type="button" data-testid={`row-${r.kind}`} aria-expanded={r.open} aria-controls={`${uid}-${r.kind}`} onClick={r.onToggle}
      className="flex min-h-10 w-full items-center gap-2.5 rounded-lg border border-transparent bg-nw-blue-06 px-3 py-2 text-left text-sm font-medium text-ink transition-colors duration-150 hover:bg-nw-blue-12 aria-expanded:border-nw-blue-25 aria-expanded:text-nw-blue max-sm:min-h-11">
      <Icon name={r.kind === 'self' ? 'user' : 'history'} size={16} className="text-nw-blue" />
      <span className="min-w-0 flex-1">{r.label}<span className="sr-only">: {name}</span></span>
      <Icon name="chevron-right" size={16} className="disclose-chevron text-ink-60" />
    </button>
  )
  const rowPanel = (r: CardRow) => (
    <div key={r.kind} id={`${uid}-${r.kind}`} data-testid={`panel-${r.kind}`}>
      {r.open && <div className="animate-fade-in pt-0.5">{r.children}</div>}
    </div>
  )

  return (
    // Keine transform-, overflow- oder filter-Klasse an der Karte: Die Beschreibung der Stufe (ohne Portal) stünde sonst falsch.
    // Die Gruppe ist benannt (group/card), weil das Feld darin ein eigenes unbenanntes group trägt (KI-Knopf).
    <li ref={measure} data-comp={compId} data-testid="comp-card" data-layout={wide ? 'wide' : 'narrow'}
      className="group/card rounded-xl border border-line bg-white p-4 shadow-card sm:p-5 print:break-inside-avoid print:shadow-none">
      <div className={wide ? 'grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-6' : ''}>
        <div className="flex min-w-0 items-start gap-3.5">
          <span aria-hidden data-testid="comp-icon" data-icon={icon} className="grid h-10 w-10 shrink-0 place-items-center rounded-card bg-nw-blue-06 text-nw-blue print:hidden">
            <Icon name={icon} size={20} />
          </span>
          <div className="min-w-0 flex-1 pt-0.5">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              {/* Kompetenz-Karte, Feinschliff: Der Name führt die Karte (14 px, wie die Überschrift des Abschnitts) */}
              <h4 data-testid="comp-name" className="text-base font-semibold text-nw-blue">{name}</h4>
              {/* am Handy unsichtbar auf 44 px Tippfläche erweitert; Feinschliff: nicht im Druck (auf Papier ohne Funktion) */}
              <button type="button" aria-expanded={guideOpen} aria-controls={panelId} onClick={() => setGuideOpen((v) => !v)} data-testid="guide-toggle"
                className="relative inline-flex h-6 items-center gap-1 rounded-full border border-line bg-white px-2 text-xs font-medium text-nw-blue transition-colors duration-150 hover:border-nw-blue-25 hover:bg-nw-blue-06 max-sm:before:absolute max-sm:before:inset-x-0 max-sm:before:-inset-y-3 max-sm:before:content-[''] print:hidden">
                <Icon name="info" size={12} />{guideOpen ? g.close : g.open}<span className="sr-only">: {name}</span>
                <Icon name={guideOpen ? 'chevron-up' : 'chevron-down'} size={12} />
              </button>
            </div>
            {unrated ? <p id={unratedId} data-testid="unrated" className="mt-1 text-sm text-ink-60">{f.unrated.card}</p>
              : <p data-testid="anchor" className="mt-1 text-sm text-ink-60">{short(value || 3)}</p>}
          </div>
        </div>

        <div className={wide ? 'self-stretch border-l border-line-2 pl-6' : 'mt-3.5'}>
          {/* Beschreibung je Stufe als Tooltip (Radix): bleibt im Bild, hält beim Hinüberfahren offen, Esc schließt */}
          <Tooltip.Provider delayDuration={120} skipDelayDuration={400}>
            <div role="group" aria-label={pickerLabel} aria-describedby={[unrated ? unratedId : '', legend ? legendId : ''].filter(Boolean).join(' ') || undefined} className={wide ? 'inline-flex items-center gap-1.5' : 'flex w-full gap-1.5'}>
              {[1, 2, 3, 4, 5].map((n) => {
                const on = shown === n
                return (
                  <Tooltip.Root key={n}>
                    {/* Kompetenz-Karte, Feinschliff: Im Lesemodus (aria-disabled) reagieren die Stufen nicht auf Zeiger oder Fokus;
                        die Beschreibung erscheint weiter, ohne zu versprechen, dass ein Klick wählt */}
                    <Tooltip.Trigger asChild>
                      <button type="button" aria-pressed={on} aria-label={`${pickerLabel}: ${n}`} aria-disabled={ro || undefined} onClick={() => { if (!ro) onChange(n) }}
                        className={`relative grid place-items-center rounded-full border text-sm font-semibold tnum transition-colors duration-150 aria-disabled:cursor-default ${wide ? 'h-10 w-10 pointer-coarse:h-11 pointer-coarse:w-11' : 'h-10 min-w-0 flex-1 max-sm:h-11 max-sm:text-base pointer-coarse:h-11'} ${on
                          ? 'border-nw-blue bg-nw-blue text-white'
                          : 'border-transparent bg-nw-blue-06 text-ink-60 hover:bg-nw-blue-12 hover:text-nw-blue data-[state=delayed-open]:bg-nw-blue-12 data-[state=delayed-open]:text-nw-blue data-[state=instant-open]:bg-nw-blue-12 data-[state=instant-open]:text-nw-blue aria-disabled:hover:bg-nw-blue-06 aria-disabled:hover:text-ink-60 aria-disabled:data-[state=delayed-open]:bg-nw-blue-06 aria-disabled:data-[state=delayed-open]:text-ink-60 aria-disabled:data-[state=instant-open]:bg-nw-blue-06 aria-disabled:data-[state=instant-open]:text-ink-60'}`}>
                        {n}
                        {self === n && <span aria-hidden className="absolute -bottom-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-nw-green ring-2 ring-white" />}
                        {last === n && <span aria-hidden data-testid="last-mark" className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full border-2 border-nw-blue bg-white print:hidden" />}
                      </button>
                    </Tooltip.Trigger>
                    {/* ohne Portal: Die Beschreibung bleibt im Bogen bei ihrer Kompetenz (auch für Screenreader).
                        Kompetenz-Karte K4, Nachbesserung: nie im Druck, sie nennt die Vorjahresstufe (E5) */}
                    <Tooltip.Content side="bottom" align="end" sideOffset={8} collisionPadding={12} data-testid="level-tip"
                      className="z-30 w-[min(420px,calc(100vw-48px))] animate-fade-in rounded-card border border-line bg-white p-3.5 text-left shadow-float print:hidden">
                      <LevelTipBody n={n} title={short(n) || g.level(n)} text={comp?.levels[n - 1]?.text} self={self === n} last={last === n} lastLabel={lastLabel} selfLabel={selfText} chosen={on} readOnly={ro} />
                    </Tooltip.Content>
                  </Tooltip.Root>
                )
              })}
            </div>
          </Tooltip.Provider>
          {/* Legende: breit untereinander (die Spalte bleibt so breit wie die Stufen), schmal nebeneinander */}
          {legend && (
            <p id={legendId} data-testid="level-legend" className={`mt-2.5 text-xs text-ink-60 ${wide ? 'flex flex-col items-start gap-1' : 'flex flex-wrap gap-x-5 gap-y-1'}`}>
              {self > 0 && <span data-testid="legend-self" className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-nw-green" /><span>{selfText}: <span className="font-semibold tnum text-ink">{self}</span></span></span>}
              {last > 0 && <span data-testid="legend-last" className="inline-flex items-center gap-1.5 print:hidden"><span aria-hidden className="h-2 w-2 shrink-0 rounded-full border-2 border-nw-blue bg-white" /><span>{lastLabel}: <span className="font-semibold tnum text-ink">{last}</span></span></span>}
            </p>
          )}
        </div>
      </div>

      {/* Abweichung von der Selbsteinschätzung: eine ruhige Live-Hülle je Karte, nur hierfür */}
      {alert !== undefined && <div aria-live="polite">{alert}</div>}
      {/* Kompetenz-Karte K4, Nachbesserung: „Stufen erklärt“ nie im Druck, das Panel markiert die Vorjahresstufe (E5, Plan 13) */}
      {guideOpen && <div className="no-print"><LevelGuidePanel id={panelId} group={group} comp={comp} set={set} choose={choose} value={shown} onChange={onChange} short={short} self={self} last={last} lastLabel={lastLabel} /></div>}

      {/* Unterteil: ohne Inhalt (Lesemodus, leeres Feld, nichts aufzuklappen) entfällt es samt Linie.
          Kompetenz-Karte K8, Nachbesserung: Steht darin nur die leise Marke ohne Kommentar und ohne Vermerk, ist am Rechner
          nichts zu sehen, bis Zeiger oder Fokus kommen. Dann entfallen Linie und Abstand; der Platz der Marke bleibt, damit
          beim Erscheinen nichts springt. Am Handy steht die Marke immer da, die Linie auch. */}
      <div data-testid="comp-lower" className="mt-4 border-t border-line-2 pt-1 empty:hidden [@media(hover:hover)]:has-[>[data-testid=comp-foot]:only-child>:only-child>[data-calm]]:mt-2 [@media(hover:hover)]:has-[>[data-testid=comp-foot]:only-child>:only-child>[data-calm]]:border-transparent [@media(hover:hover)]:has-[>[data-testid=comp-foot]:only-child>:only-child>[data-calm]]:pt-0">
        {rows.length > 0 && (
          <div className="no-print mt-3" data-testid="comp-rows">
            {pair ? (
              <>
                <div className="grid grid-cols-2 gap-2">{rows.map(rowButton)}</div>
                {/* Panels in derselben Reihenfolge; die Hülle bleibt immer da, damit aria-controls ein Ziel hat */}
                {rows.map(rowPanel)}
              </>
            ) : (
              <div className="grid gap-2">
                {rows.map((r) => <div key={r.kind}>{rowButton(r)}{rowPanel(r)}</div>)}
              </div>
            )}
          </div>
        )}
        {field}
        {/* Gesamtprüfung: Fußzeile wie im Plan (5.6), Vermerk links, „Kommentieren“ rechts und als Letztes in der Tab-Folge */}
        {(note || mark) && (
          <div data-testid="comp-foot" className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            {note}
            {mark && <div className="ml-auto">{mark}</div>}
          </div>
        )}
      </div>
    </li>
  )
}
