'use client'
import { useEffect, useState } from 'react'
import { create } from 'zustand'
import type deContent from '@/content/competencies.de.json'
import { useLang, useTexts, type Lang } from '@/i18n'
import { CORE_IDS, LEAD_IDS } from '@/domain/gps'
import { Chip } from '@/ui/components/Badge'
import { Segmented } from '@/ui/components/Tabs'
import { useReadOnly } from './parts'

// Kompetenz bewerten mit eingebauter Erklärung: Beim Überfahren (oder mit der Tastatur) einer Stufe erscheint ihre
// Beschreibung; „Stufen erklärt“ klappt alle fünf Stufen zum Vergleichen auf, ein Klick auf eine Stufe wählt sie.
// Die Texte sind dieselben wie auf der Seite „Kompetenzen“ (Wort für Wort aus der bisherigen App). Gespeichert wird
// nichts Neues: gewählt wird wie bisher nur die Stufe 1 bis 5.
// Kompetenz-Karte K5: Beide Bögen nutzen die Kompetenz-Karte (CompetencyCard); die frühere Zeile CompetencyRating entfällt.
// Hier bleiben die Bausteine, aus denen die Karte die Stufenwahl zusammensetzt.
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

type Comp = Content[SetKey][number]

// Kompetenz-Karte K3: Beschreibung der Kompetenz für die Stufenwahl (Leitfaden, Definition und Texte je Stufe)
export function useLevelComp(group: 'core' | 'lead', compId: string): { comp: Comp | undefined; set: SetKey; choose: (set: SetKey) => void } {
  const content = useCompetencyContent()
  const { set, choose } = useGuideSet()
  // Führungskompetenzen gibt es nur im Leitfaden „Büro und Verwaltung“
  const source = group === 'lead' ? content?.standard.filter((c) => c.category === 'leadership') : content?.[set].filter((c) => c.category === 'core')
  const index = (group === 'lead' ? LEAD_IDS : CORE_IDS).indexOf(compId as never)
  const comp = index >= 0 ? source?.[index] : undefined
  return { comp, set, choose }
}

// Kompetenz-Karte K3: Inhalt des Tooltips einer Stufe (Kurztext, Beschreibung, Fußzeile mit Selbst, Vorjahr und Hinweis)
export function LevelTipBody({ n, title, text, self, last, lastLabel, selfLabel, chosen, readOnly = false }: {
  n: number; title: string; text?: string
  /** diese Stufe ist die Selbsteinschätzung bzw. die Stufe aus dem Vorjahr bzw. die gewählte Stufe */
  self: boolean; last: boolean; lastLabel: string; selfLabel: string; chosen: boolean
  /** Kompetenz-Karte, Feinschliff: im Lesemodus kein „Klick wählt diese Stufe“ (ein Klick bewirkt dort nichts) */
  readOnly?: boolean
}) {
  const g = useTexts().form.levelGuide
  const note = chosen ? g.chosen : readOnly ? '' : g.hint
  return (
    <>
      <div className="flex items-center gap-2">
        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-nw-blue text-xs font-semibold tnum text-white">{n}</span>
        <span className="min-w-0 text-sm font-semibold text-nw-blue">{title}</span>
      </div>
      {text && <p className="mt-2 text-xs leading-relaxed text-ink">{text}</p>}
      {(self || last || note) && (
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-60">
          {self && <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-nw-green" />{selfLabel}</span>}
          {last && <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2 w-2 rounded-full border-2 border-nw-blue bg-white" />{lastLabel}</span>}
          {note && <span>{note}</span>}
        </p>
      )}
    </>
  )
}

// Kompetenz-Karte K3: aufgeklappte Erklärung aller fünf Stufen; ein Klick auf eine Stufe wählt sie (außer im Lesemodus)
export function LevelGuidePanel({ id, group, comp, set, choose, value, onChange, short, self, last, lastLabel }: {
  id: string; group: 'core' | 'lead'; comp: Comp | undefined; set: SetKey; choose: (set: SetKey) => void
  value: number; onChange: (n: number) => void; short: (n: number) => string
  self: number; last: number; lastLabel: string
}) {
  const all = useTexts()
  const g = all.form.levelGuide
  const ro = useReadOnly()
  return (
    // Kompetenz-Karte K3: In schmalen Spalten (neben der Selbstreflexion, am Handy) bleibt alles im Panel. Die Leitfaden-Wahl
    // darf umbrechen, und ein Wort, das allein nicht in die Zeile passt (etwa „(Sulzberg/Bozen/Campogalliano)“), wird
    // geteilt, statt die Stufen breiter als das Panel zu machen. Bei normaler Breite ändert sich nichts.
    <div id={id} data-testid="level-guide" className="mt-3 animate-fade-in rounded-card border border-nw-blue-25 bg-nw-blue-06/60 p-3 [overflow-wrap:anywhere]">
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <p className="min-w-0 flex-1 text-sm text-ink">{comp?.definition || g.loading}</p>
        {group === 'core' && <div className="flex max-w-full"><Segmented wrap ariaLabel={all.comp.set} value={set} onChange={choose} options={[{ value: 'standard', label: all.comp.sets.standard }, { value: 'production', label: all.comp.sets.production }]} /></div>}
      </div>
      <ol className="mt-3 grid gap-1.5">
        {[5, 4, 3, 2, 1].map((n) => {
          const on = value === n
          const level = comp?.levels[n - 1]
          const ex = level?.example ? examples(level.example) : []
          return (
            // Kompetenz-Karte, Feinschliff: im Lesemodus kein Rand beim Überfahren (nichts lässt sich wählen)
            <li key={n} className={`rounded-lg border bg-white transition-colors duration-150 ${on ? 'border-nw-blue shadow-card' : ro ? 'border-line' : 'border-line hover:border-nw-blue-25'}`}>
              <button type="button" aria-pressed={on} aria-label={g.choose(n)} aria-describedby={`${id}-${n}`} aria-disabled={ro || undefined} onClick={() => { if (!ro) onChange(n) }} className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left">
                <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border text-sm font-semibold tnum ${on ? 'border-nw-blue bg-nw-blue text-white' : 'border-line text-ink-60'}`}>{n}</span>
                <span className="min-w-0 flex-1" id={`${id}-${n}`}>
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
  )
}
