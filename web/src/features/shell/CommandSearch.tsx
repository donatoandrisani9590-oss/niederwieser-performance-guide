'use client'
import { useEffect, useId, useState } from 'react'
import { useRouter } from 'next/navigation'
import { collection, getDocs } from 'firebase/firestore'
import { firebase } from '@/data/firebase'
import { useTeam } from '@/data/team'
import { useAuth } from '@/features/auth/auth'
import { searchItems, type SearchItem } from '@/domain/search'
import type { MemberDoc } from '@/domain/placement'
import { useLang, useTexts } from '@/i18n'
import glossary from '@/content/glossary.json'
import { Icon, type IconName } from '@/ui/components/Icon'
import { Modal } from '@/ui/components/Modal'
import { entriesFor, pageTitles } from './nav'

// Suche über die ganze App (Strg K oder Cmd K): Seiten, Personen des eigenen Teams (HR: alle) und Fachbegriffe.
// Nur lesen. Personen führen zur Akte, Begriffe ins Glossar.
const ICON: Record<SearchItem['kind'], IconName> = { page: 'file-text', person: 'user', term: 'info' }

function SearchDialog({ onClose }: { onClose: () => void }) {
  const t = useTexts()
  const s = t.search
  const lang = useLang()
  const router = useRouter()
  const listId = useId()
  const { user, roles, salary, goalsBoard } = useAuth()
  const isHr = roles.includes('hr')
  const team = useTeam(user?.uid, user?.email)
  const [everyone, setEveryone] = useState<MemberDoc[] | null>(null)
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (!isHr) return
    let alive = true
    getDocs(collection(firebase().db, 'teamMembers')).then((snap) => { if (alive) setEveryone(snap.docs.map((d) => ({ ...d.data(), id: d.id }) as MemberDoc)) }, () => {})
    return () => { alive = false }
  }, [isHr])

  const entries = entriesFor(t, roles, { salary, goals: goalsBoard })
  const titles = pageTitles(t)
  // Unterseiten ohne Angabe in der Adresse; HR-Seiten nur für HR, Team-Seiten nur mit Team-Bereich
  const sub = Object.keys(titles).filter((href) => !/^\/team\/(selbst|ziele|beurteilung|zwischenstand|akte)$/.test(href) && href !== '/ich/selbstreflexion')
    .filter((href) => (href.startsWith('/hr/') ? isHr : href.startsWith('/team/') ? entries.some((e) => e.href === '/team') : true))
  const people = (isHr && everyone ? everyone : team.members) as MemberDoc[]
  const items: SearchItem[] = [
    ...entries.map((e) => ({ kind: 'page' as const, label: e.label, hint: e.text, href: e.href })),
    ...sub.map((href) => ({ kind: 'page' as const, label: titles[href], hint: s.page, href })),
    ...people.filter((m) => m.name).map((m) => ({ kind: 'person' as const, label: String(m.name), hint: String(m.position || ''), href: `/team/akte?m=${encodeURIComponent(m.id)}` })),
    ...(glossary[lang] as { key: string; title: string; text: string }[]).map((g) => ({ kind: 'term' as const, label: g.title, hint: g.text, href: `/wissen/glossar?q=${encodeURIComponent(g.key)}` })),
  ]
  const results = searchItems(items, query)
  const active = Math.min(index, Math.max(0, results.length - 1))
  const go = (item: SearchItem | undefined) => { if (!item) return; onClose(); router.push(item.href) }

  return (
    <Modal title={s.title} onClose={onClose} size="lg">
      <label htmlFor="command-search" className="sr-only">{s.label}</label>
      <input id="command-search" type="search" autoFocus role="combobox" aria-expanded="true" aria-controls={listId} aria-activedescendant={results[active] ? `${listId}-${active}` : undefined} autoComplete="off"
        className="dlg-input h-10 w-full" placeholder={s.label} value={query}
        onChange={(e) => { setQuery(e.target.value); setIndex(0) }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setIndex(Math.min(active + 1, results.length - 1)) }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setIndex(Math.max(active - 1, 0)) }
          else if (e.key === 'Enter') { e.preventDefault(); go(results[active]) }
        }} />
      <ul id={listId} role="listbox" aria-label={s.results} className="mt-3 max-h-[50vh] overflow-y-auto" data-testid="search-results">
        {results.map((r, i) => (
          <li key={r.kind + r.href} id={`${listId}-${i}`} role="option" aria-selected={i === active} onMouseEnter={() => setIndex(i)} onClick={() => go(r)}
            className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 ${i === active ? 'bg-nw-blue-06' : ''}`}>
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-nw-blue-06 text-nw-blue"><Icon name={ICON[r.kind]} size={16} /></span>
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-ink">{r.label}</span><span className="block truncate text-xs text-ink-60">{r.kind === 'person' && r.hint ? r.hint : s.kinds[r.kind]}</span></span>
          </li>
        ))}
      </ul>
      {results.length === 0 && <p role="status" className="px-3 py-4 text-sm text-ink-60">{s.none}</p>}
      <p className="mt-3 border-t border-line pt-2 text-xs text-ink-60">{s.keys}</p>
    </Modal>
  )
}

let lastKey = -1
/** Knopf „Suchen“ und Tastenkürzel. `compact`: nur das Symbol (Kopfzeile am Handy). */
export function CommandSearch({ compact = false }: { compact?: boolean }) {
  const s = useTexts().search
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (compact) return // das Kürzel hängt einmal, am Knopf der Seitenleiste
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.key.toLowerCase() !== 'k') return
      e.preventDefault()
      // Die Seitenleiste kann zweimal im Baum stehen (fest und als Schublade): nur ein Dialog je Tastendruck
      if (e.timeStamp === lastKey) return
      lastKey = e.timeStamp
      setOpen(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [compact])
  return (
    <>
      {compact
        ? <button type="button" onClick={() => setOpen(true)} aria-label={s.title} className="grid h-10 w-10 place-items-center rounded-lg text-ink-60 hover:bg-nw-grey-40/60 hover:text-ink"><Icon name="search" size={18} /></button>
        : <button type="button" onClick={() => setOpen(true)} data-testid="search-open" className="mb-3 flex h-9 w-full items-center gap-2.5 rounded-lg border border-line bg-white px-2.5 text-left text-sm text-ink-60 transition-colors duration-150 hover:border-nw-blue-25 hover:text-ink"><Icon name="search" size={16} className="shrink-0" /><span className="flex-1">{s.title}</span><kbd className="rounded-sm border border-line px-1 font-sans text-2xs text-ink-60">{s.shortcut}</kbd></button>}
      {open && <SearchDialog onClose={() => setOpen(false)} />}
    </>
  )
}
