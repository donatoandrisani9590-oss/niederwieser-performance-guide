'use client'
import { useEffect, useState } from 'react'
import type deContent from '@/content/competencies.de.json'
import { useLang, useTexts, type Lang } from '@/i18n'
import { Tag } from '@/ui/components/Badge'
import { Icon } from '@/ui/components/Icon'
import { PageHeader, Pane, Skeleton } from '@/ui/components/Layout'
import { Segmented } from '@/ui/components/Tabs'

// „Kompetenzen“: Definition und fünf Verhaltensanker je Kompetenz. Die Texte stammen Wort für Wort aus der
// bisherigen App (scripts/content-from-old-app.mjs); hier wird nur dargestellt.
type Content = typeof deContent
type SetKey = keyof Content
type Competency = Content[SetKey][number]
// Je Sprache eine eigene Datei: geladen wird nur die gewählte
const loaders: Record<Lang, () => Promise<{ default: Content }>> = {
  de: () => import('@/content/competencies.de.json'), it: () => import('@/content/competencies.it.json'), en: () => import('@/content/competencies.en.json'),
}

// Beispiele stehen in der Quelle als „Bereich: Text | Bereich: Text“
function examples(raw: string): { area: string; text: string }[] {
  return raw.split(' | ').map((part) => part.trim()).filter(Boolean).map((part) => {
    const m = /^([^:]{2,40}):\s+([\s\S]*)$/.exec(part)
    return m ? { area: m[1], text: m[2] } : { area: '', text: part }
  })
}

export function CompetenciesScreen() {
  const all = useTexts()
  const t = all.comp
  const lang = useLang()
  const [loaded, setLoaded] = useState<{ lang: Lang; content: Content } | null>(null)
  const [set, setSet] = useState<SetKey>('standard')
  const [picked, setPicked] = useState<Partial<Record<SetKey, string>>>({})
  useEffect(() => {
    let alive = true
    loaders[lang]().then((m) => { if (alive) setLoaded({ lang, content: m.default }) })
    return () => { alive = false }
  }, [lang])
  const header = (
    <PageHeader title={t.title} meta={t.lead}
      actions={<Segmented ariaLabel={t.set} value={set} onChange={setSet} options={[{ value: 'standard', label: t.sets.standard }, { value: 'production', label: t.sets.production }]} />} />
  )
  if (!loaded) return <>{header}<div aria-busy="true" className="space-y-3"><Skeleton className="h-16 w-full" /><Skeleton className="h-64 w-full" /></div></>
  const list: Competency[] = loaded.content[set]
  const current = list.find((c) => c.id === picked[set]) || list[0]
  const groups = (['core', 'leadership'] as const).map((g) => ({ key: g, items: list.filter((c) => c.category === g) })).filter((g) => g.items.length > 0)

  return (
    <>
      {header}

      <div className="grid gap-5 lg:grid-cols-[250px_minmax(0,1fr)]">
        <nav aria-label={t.pick} className="lg:sticky lg:top-6 lg:self-start" data-testid="comp-nav">
          {groups.map((g) => (
            <div key={g.key} className="mb-3">
              <div className="eyebrow mb-1.5 px-1">{t.groups[g.key]}</div>
              <ul className="flex flex-wrap gap-1.5 lg:flex-col lg:gap-0.5">
                {g.items.map((c) => {
                  const on = c.id === current.id
                  return (
                    <li key={c.id}>
                      <button type="button" aria-current={on ? 'true' : undefined} onClick={() => setPicked((p) => ({ ...p, [set]: c.id }))}
                        className={`min-h-9 w-full rounded-lg border px-3 py-1.5 text-left text-sm transition-colors duration-150 lg:border-transparent ${on ? 'border-nw-blue-25 bg-nw-blue-06 font-semibold text-nw-blue lg:border-transparent' : 'border-line bg-white text-ink-60 hover:text-ink lg:bg-transparent lg:hover:bg-nw-grey-40/60'}`}>
                        {c.title}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>

        <Pane>
          <div data-testid="comp-detail">
          <div className="border-b border-line px-4 py-4">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold tracking-[-.012em] text-nw-blue">{current.title}</h2>
              <Tag tone="neutral">{t.groups[current.category === 'leadership' ? 'leadership' : 'core']}</Tag>
            </div>
            <p className="mt-1.5 max-w-[78ch] text-sm text-ink">{current.definition}</p>
            {current.category === 'leadership' && <p className="mt-1 text-xs text-ink-60">{t.leadershipHint}</p>}
          </div>
          <ol>
            {current.levels.map((l) => {
              const ex = examples(l.example)
              const base = l.level === 3
              return (
                <li key={l.level} data-level={l.level} className={`flex gap-3 border-b border-line px-4 py-4 last:border-0 ${base ? 'bg-nw-blue-06' : ''}`}>
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-semibold tnum ${base ? 'bg-nw-blue text-white' : 'bg-nw-grey-40 text-ink-60'}`}>{l.level}</span>
                  <div className="min-w-0 flex-1">
                    <h3 className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
                      <span>{t.level(l.level)} · {all.levels.names[l.level - 1]}</span>
                      {base && <Tag tone="brand">{all.levels.baseline}</Tag>}
                    </h3>
                    <p className="mt-1 max-w-[78ch] text-sm text-ink">{l.text.replace(/^BASELINE:\s*/, '')}</p>
                    {ex.length > 0 && (
                      <details className="group mt-2">
                        <summary className="inline-flex min-h-6 cursor-pointer list-none items-center gap-1 rounded-sm text-sm font-medium text-nw-blue underline-offset-2 hover:underline [&::-webkit-details-marker]:hidden">
                          <Icon name="chevron-right" size={14} className="transition-transform duration-150 motion-reduce:transition-none group-open:rotate-90" />{t.examples}
                        </summary>
                        <ul className="mt-2 space-y-1.5 text-sm text-ink">
                          {ex.map((e, i) => <li key={i} className="max-w-[78ch]">{e.area && <span className="font-semibold">{e.area}: </span>}{e.text}</li>)}
                        </ul>
                      </details>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
          </div>
        </Pane>
      </div>
    </>
  )
}
