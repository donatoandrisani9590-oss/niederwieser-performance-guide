'use client'
import { useEffect, useId, useState, type ReactNode } from 'react'
import { create } from 'zustand'
import type deContent from '@/content/competencies.de.json'
import { useLang, useTexts, type Lang } from '@/i18n'
import { CORE_IDS, LEAD_IDS } from '@/domain/gps'
import { Chip } from '@/ui/components/Badge'
import { Icon } from '@/ui/components/Icon'
import { Segmented } from '@/ui/components/Tabs'

// Kompetenz bewerten mit eingebauter Erklärung: Beim Überfahren (oder mit der Tastatur) einer Stufe erscheint ihre
// Beschreibung; „Stufen erklärt“ klappt alle fünf Stufen zum Vergleichen auf, ein Klick auf eine Stufe wählt sie.
// Die Texte sind dieselben wie auf der Seite „Kompetenzen“ (Wort für Wort aus der bisherigen App). Gespeichert wird
// nichts Neues: gewählt wird wie bisher nur die Stufe 1 bis 5.
type Content = typeof deContent
type SetKey = keyof Content
const loaders: Record<Lang, () => Promise<{ default: Content }>> = {
  de: () => import('@/content/competencies.de.json'), it: () => import('@/content/competencies.it.json'), en: () => import('@/content/competencies.en.json'),
}
const cache: Partial<Record<Lang, Content>> = {}

function useCompetencyContent(): Content | null {
  const lang = useLang()
  const [loaded, setLoaded] = useState<{ lang: Lang; content: Content } | null>(null)
  useEffect(() => {
    let alive = true
    Promise.resolve(cache[lang] || loaders[lang]().then((m) => m.default)).then((content) => { cache[lang] = content; if (alive) setLoaded({ lang, content }) }).catch(() => {})
    return () => { alive = false }
  }, [lang])
  return loaded?.lang === lang ? loaded.content : cache[lang] || null
}

// Leitfaden (Büro oder Produktion) gilt für den ganzen Bogen, nicht je Kompetenz
const useGuideSet = create<{ set: SetKey; choose: (set: SetKey) => void }>((put) => ({ set: 'standard', choose: (set) => put({ set }) }))

function examples(raw: string): { area: string; text: string }[] {
  return raw.split(' | ').map((part) => part.trim()).filter(Boolean).map((part) => {
    const m = /^([^:]{2,40}):\s+([\s\S]*)$/.exec(part)
    return m ? { area: m[1], text: m[2] } : { area: '', text: part }
  })
}

export function CompetencyRating({ group, compId, name, anchors, value, onChange, pickerLabel, self = 0, last = 0, lastLabel = '', children }: {
  group: 'core' | 'lead'; /** Kennung der Kompetenz (fach, komm, …): die Beschreibung hängt an ihr, nicht an der Position */ compId: string; name: string; anchors: readonly string[] | undefined
  value: number; onChange: (n: number) => void; pickerLabel: string
  /** Stufe aus der Selbstreflexion (nur in der Beurteilung) */
  self?: number
  /** Stufe aus der Beurteilung des Vorjahres */
  last?: number; lastLabel?: string
  children?: ReactNode
}) {
  const all = useTexts()
  const g = all.form.levelGuide
  const content = useCompetencyContent()
  const { set, choose } = useGuideSet()
  const [peek, setPeek] = useState(0)
  const [open, setOpen] = useState(false)
  const tipId = useId(), panelId = useId()
  // Führungskompetenzen gibt es nur im Leitfaden „Büro und Verwaltung“
  const source = group === 'lead' ? content?.standard.filter((c) => c.category === 'leadership') : content?.[set].filter((c) => c.category === 'core')
  const index = (group === 'lead' ? LEAD_IDS : CORE_IDS).indexOf(compId as never)
  const comp = index >= 0 ? source?.[index] : undefined
  const short = (n: number) => anchors?.[n - 1] || ''
  const shown = peek || 0

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-sm font-semibold text-ink">{name}</span>
            <button type="button" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((v) => !v)} data-testid="guide-toggle"
              className="inline-flex h-6 items-center gap-1 rounded-full border border-line bg-white px-2 text-xs font-medium text-nw-blue transition-colors duration-150 hover:border-nw-blue-25 hover:bg-nw-blue-06">
              <Icon name="info" size={12} />{open ? g.close : g.open}<span className="sr-only">: {name}</span>
              <Icon name={open ? 'chevron-up' : 'chevron-down'} size={12} />
            </button>
          </div>
          <p className="mt-0.5 text-sm text-ink-60" data-testid="anchor">{short(value || 3)}</p>
        </div>
        <div className="relative" onMouseLeave={() => setPeek(0)}>
          <div role="group" aria-label={pickerLabel} className="inline-flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" aria-pressed={value === n} aria-label={`${pickerLabel}: ${n}`} aria-describedby={shown === n ? tipId : undefined}
                onClick={() => onChange(n)}
                onPointerEnter={(ev) => { if (ev.pointerType === 'mouse') setPeek(n) }}
                onFocus={(ev) => { if (ev.currentTarget.matches(':focus-visible')) setPeek(n) }}
                onBlur={() => setPeek(0)}
                onKeyDown={(ev) => { if (ev.key === 'Escape' && peek) { ev.stopPropagation(); ev.preventDefault(); setPeek(0) } }}
                className={`relative grid h-9 w-9 place-items-center rounded-full border text-sm font-semibold tnum transition-colors duration-150 ${value === n ? 'border-nw-blue bg-nw-blue text-white' : shown === n ? 'border-nw-blue bg-nw-blue-06 text-nw-blue' : 'border-line bg-white text-ink-60 hover:border-nw-blue-25 hover:text-nw-blue'}`}>
                {n}
                {self === n && <span aria-hidden className="absolute -bottom-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-nw-green ring-2 ring-white" />}
                {last === n && <span aria-hidden className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full border-2 border-nw-blue bg-white" />}
              </button>
            ))}
          </div>
          {shown > 0 && (
            <div id={tipId} role="tooltip" data-testid="level-tip"
              className="absolute right-0 top-full z-30 mt-2 w-[min(420px,calc(100vw-48px))] animate-fade-in rounded-card border border-line bg-white p-3.5 text-left shadow-float">
              <div className="flex items-center gap-2">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-nw-blue text-xs font-semibold tnum text-white">{shown}</span>
                <span className="min-w-0 text-sm font-semibold text-nw-blue">{short(shown) || g.level(shown)}</span>
              </div>
              {comp?.levels[shown - 1]?.text && <p className="mt-2 text-xs leading-relaxed text-ink">{comp.levels[shown - 1].text}</p>}
              <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-60">
                {self === shown && <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-nw-green" />{g.self}</span>}
                {last === shown && <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2 w-2 rounded-full border-2 border-nw-blue bg-white" />{lastLabel}</span>}
                <span>{value === shown ? g.chosen : g.hint}</span>
              </p>
            </div>
          )}
          {(self > 0 || last > 0) && (
            <p className="mt-1.5 flex flex-wrap justify-end gap-x-3 gap-y-0.5 text-xs text-ink-60" data-testid="level-legend">
              {self > 0 && <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-nw-green" />{g.self}: {self}</span>}
              {last > 0 && <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2 w-2 rounded-full border-2 border-nw-blue bg-white" />{lastLabel}: {last}</span>}
            </p>
          )}
        </div>
      </div>

      {open && (
        <div id={panelId} data-testid="level-guide" className="mt-3 animate-fade-in rounded-card border border-nw-blue-25 bg-nw-blue-06/60 p-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <p className="min-w-0 flex-1 text-sm text-ink">{comp?.definition || g.loading}</p>
            {group === 'core' && <Segmented ariaLabel={all.comp.set} value={set} onChange={choose} options={[{ value: 'standard', label: all.comp.sets.standard }, { value: 'production', label: all.comp.sets.production }]} />}
          </div>
          <ol className="mt-3 grid gap-1.5">
            {[5, 4, 3, 2, 1].map((n) => {
              const on = value === n
              const level = comp?.levels[n - 1]
              const ex = level?.example ? examples(level.example) : []
              return (
                <li key={n} className={`rounded-lg border bg-white transition-colors duration-150 ${on ? 'border-nw-blue shadow-card' : 'border-line hover:border-nw-blue-25'}`}>
                  <button type="button" aria-pressed={on} aria-label={g.choose(n)} aria-describedby={`${panelId}-${n}`} onClick={() => onChange(n)} className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left">
                    <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border text-sm font-semibold tnum ${on ? 'border-nw-blue bg-nw-blue text-white' : 'border-line text-ink-60'}`}>{n}</span>
                    <span className="min-w-0 flex-1" id={`${panelId}-${n}`}>
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-ink">{short(n) || g.level(n)}</span>
                        {on && <Chip tone="brand" icon="check">{g.chosen}</Chip>}
                        {self === n && <Chip tone="ok">{g.self}</Chip>}
                        {last === n && <Chip tone="neutral" icon="history">{lastLabel}</Chip>}
                      </span>
                      {level?.text && <span className="mt-1 block text-xs leading-relaxed text-ink-60">{level.text}</span>}
                    </span>
                  </button>
                  {ex.length > 0 && (
                    <details className="border-t border-line px-3 py-2 pl-[52px] text-xs text-ink-60">
                      <summary className="cursor-pointer rounded-sm font-medium text-nw-blue">{g.examples}</summary>
                      <ul className="mt-1.5 grid gap-1">{ex.map((e, i) => <li key={i}>{e.area && <span className="font-medium text-ink">{e.area}: </span>}{e.text}</li>)}</ul>
                    </details>
                  )}
                </li>
              )
            })}
          </ol>
        </div>
      )}
      {children}
    </>
  )
}
