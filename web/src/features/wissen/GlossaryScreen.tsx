'use client'
import { useSearchParams } from 'next/navigation'
import { useState } from 'react'
import glossary from '@/content/glossary.json'
import { useLang, useTexts } from '@/i18n'
import { listState } from '@/domain/listView'
import { EmptyState, NoMatch, PageHeader, Pane } from '@/ui/components/Layout'

// Glossar: die Fachbegriffe der App, im Wortlaut der bisherigen App (src/content/glossary.json).
export function GlossaryScreen() {
  const t = useTexts()
  const k = t.knowledge
  const terms = glossary[useLang()]
  // ?q= kommt aus der Suche (Strg K) und belegt das Suchfeld vor
  const [search, setSearch] = useState(useSearchParams().get('q') || '')
  const q = search.trim().toLowerCase()
  const shown = terms.filter((g) => !q || g.title.toLowerCase().includes(q) || g.text.toLowerCase().includes(q))
  return (
    <>
      <PageHeader title={k.glossary.title} meta={k.glossary.text} />
      <Pane>
        <div className="border-b border-line p-4"><label htmlFor="glossary-search" className="dlg-label">{k.glossarySearch}</label><input id="glossary-search" type="search" className="dlg-input w-full max-w-sm" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        {listState(shown.length, terms.length, !!q) === 'nomatch' ? <NoMatch title={k.glossaryNone} onReset={() => setSearch('')} focusId="glossary-search" /> : shown.length === 0 ? <EmptyState icon="search" title={k.glossaryNone} /> : (
          <dl className="divide-y divide-line" data-testid="glossary">
            {shown.map((g) => <div key={g.key} className="px-4 py-3"><dt className="text-md font-semibold text-nw-blue">{g.title}</dt><dd className="mt-0.5 text-sm text-ink">{g.text}</dd></div>)}
          </dl>
        )}
      </Pane>
    </>
  )
}
