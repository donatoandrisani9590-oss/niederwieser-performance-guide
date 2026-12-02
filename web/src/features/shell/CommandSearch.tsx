'use client'
import { useEffect, useId, useState, type ReactNode } from 'react'
import { create } from 'zustand'
import { useRouter } from 'next/navigation'
import { collection, getDocs } from 'firebase/firestore'
import { firebase } from '@/data/firebase'
import { useTeam } from '@/data/team'
import { useAuth } from '@/features/auth/auth'
import { matchRanges, personActions, searchItems, type ActionTexts, type SearchItem } from '@/domain/search'
import { personFile } from '@/domain/personFile'
import { currentCycleYear, type AppraisalDoc, type MemberDoc } from '@/domain/placement'
import { locale, useLang, useTexts } from '@/i18n'
import glossary from '@/content/glossary.json'
import { Icon, type IconName } from '@/ui/components/Icon'
import { Modal } from '@/ui/components/Modal'
import { entriesFor, pageTitles } from './nav'

// Suche über die ganze App (Strg K oder Cmd K): Seiten, Personen des eigenen Teams (HR: alle), deren Unterlagen
// als direktes Sprungziel, Kompetenzen und Fachbegriffe. Mehrere Wörter, Umlaute und Tippfehler werden verstanden.
// Nur lesen: Die Suche öffnet Seiten, sie ändert nichts.
const ICON: Record<SearchItem['kind'], IconName> = { page: 'file-text', person: 'user', action: 'arrow-right', term: 'info' }
// Andere Wörter für dieselbe Seite (deutsch, italienisch, englisch gemischt); werden nicht angezeigt
const KEYWORDS: Record<string, string> = {
  '/': 'home übersicht aufgaben jetzt dran dashboard',
  '/ich': 'meine ziele meine beurteilung meine selbstreflexion my area',
  '/team': 'mitarbeiter hinzufügen einladen einladung termin gespräch freigeben employees',
  '/team/kalibrierung': 'vergleich verteilung abgleich calibration',
  '/hr': 'unterlagen stand führungskräfte überfällig erinnerung jahr abschließen freigeben csv',
  '/hr/auswertungen': 'statistik verteilung bias radar analyse analytics',
  '/hr/benutzer': 'konto konten passwort sperren löschen rolle user account',
  '/hr/zugaenge': 'einladung import zugang liste excel csv',
  '/hr/zuordnung': 'führungskraft wechsel vorgesetzter berichtslinie neu zuordnen',
  '/hr/versionen': 'verlauf historie fassung änderung',
  '/hr/sicherung': 'backup wiederherstellen restore datei',
  '/hr/papierkorb': 'gelöscht entfernt wiederherstellen trash',
  '/hr/protokoll': 'audit log änderungen wer wann',
  '/gehalt': 'gehalt bonus erhöhung budget salary stipendio',
  '/ziele': 'ziele dashboard übersicht goals obiettivi',
  '/wissen': 'hilfe erklärung gps stufen rechnung help',
  '/wissen/kompetenzen': 'verhaltensanker bars kompetenz stufe beschreibung',
  '/wissen/glossar': 'begriffe lexikon abkürzung',
}
// Zuletzt über die Suche geöffnet (nur für diese Sitzung im Speicher, nichts wird abgelegt)
// Je Konto: Nach einem Kontowechsel im selben Fenster sieht niemand die Liste der Person davor
const useRecent = create<{ uid: string; items: SearchItem[]; add: (uid: string, i: SearchItem) => void }>((put) => ({ uid: '', items: [], add: (uid, i) => put((st) => ({ uid, items: [i, ...(st.uid === uid ? st.items : []).filter((x) => x.href !== i.href)].slice(0, 4) })) }))

function Marked({ text, query }: { text: string; query: string }) {
  const ranges = matchRanges(text, query)
  if (ranges.length === 0) return <>{text}</>
  const parts: ReactNode[] = []
  let at = 0
  ranges.forEach(([a, b], i) => { if (a > at) parts.push(text.slice(at, a)); parts.push(<mark key={i} className="rounded-sm bg-nw-blue-12 text-inherit">{text.slice(a, b)}</mark>); at = b })
  if (at < text.length) parts.push(text.slice(at))
  return <>{parts}</>
}

function SearchDialog({ onClose }: { onClose: () => void }) {
  const t = useTexts()
  const s = t.search
  const lang = useLang()
  const router = useRouter()
  const listId = useId()
  const { user, roles, salary, goalsBoard } = useAuth()
  const isHr = roles.includes('hr')
  const team = useTeam(user?.uid, user?.email)
  const [everyone, setEveryone] = useState<{ members: MemberDoc[]; docs: AppraisalDoc[] } | null>(null)
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const recentStore = useRecent()
  const recent = { items: recentStore.uid === (user?.uid || '') ? recentStore.items : [] }

  useEffect(() => {
    if (!isHr) return
    let alive = true
    const { db } = firebase()
    Promise.all([getDocs(collection(db, 'teamMembers')), getDocs(collection(db, 'teamAppraisals'))]).then(([m, a]) => {
      if (alive) setEveryone({ members: m.docs.map((d) => ({ ...d.data(), id: d.id }) as MemberDoc), docs: a.docs.map((d) => ({ ...d.data(), id: d.id }) as AppraisalDoc) })
    }, () => {})
    return () => { alive = false }
  }, [isHr])

  const entries = entriesFor(t, roles, { salary, goals: goalsBoard })
  const titles = pageTitles(t)
  const hasTeam = entries.some((e) => e.href === '/team')
  // Unterseiten ohne Angabe in der Adresse; HR-Seiten nur für HR, Team-Seiten nur mit Team-Bereich
  const sub = Object.keys(titles).filter((href) => !/^\/team\/(selbst|ziele|beurteilung|zwischenstand|akte)$/.test(href) && href !== '/ich/selbstreflexion')
    .filter((href) => (href.startsWith('/hr/') ? isHr : href.startsWith('/team/') ? hasTeam : true))
  const people = (isHr && everyone ? everyone.members : team.members) as MemberDoc[]
  const docs = isHr && everyone ? everyone.docs : team.appraisals
  const year = currentCycleYear()
  // Unterlagen je Person als Sprungziel (dieselbe Zuordnung wie Akte und Team-Übersicht)
  const actions = ((): SearchItem[] => {
    if (!hasTeam) return []
    const texts: ActionTexts = {
      review: (y) => `${t.reader.kinds.review} ${y}`, self: (y) => `${t.reader.kinds.self} ${y}`, goals: (y) => `${t.reader.kinds.goals} ${y}`, progress: t.progress.open,
      state: (c, kind) => (c === 'done' ? (kind === 'review' ? t.team.state.reviewDone : kind === 'self' ? t.team.state.selfDone : t.team.state.goalsDone) : c === 'pdf' ? t.team.state.pdf : c === 'draft' ? t.team.state.draft : t.team.state.open),
      gps: (n) => `GPS ${n.toLocaleString(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 2 })}`,
    }
    return people.filter((m) => m.name).flatMap((m) => personActions(m, personFile(m, docs), texts, year))
  })()
  const comps = [...t.gps.coreNames, ...t.gps.leadNames]
  const items: SearchItem[] = [
    ...entries.map((e) => ({ kind: 'page' as const, label: e.label, hint: e.text, href: e.href, keywords: KEYWORDS[e.href] })),
    ...sub.map((href) => ({ kind: 'page' as const, label: titles[href], hint: s.page, href, keywords: KEYWORDS[href] })),
    ...people.filter((m) => m.name).map((m) => ({ kind: 'person' as const, label: String(m.name), hint: String(m.position || ''), href: `/team/akte?m=${encodeURIComponent(m.id)}`, keywords: String(m.email || '') })),
    ...actions,
    ...comps.map((name) => ({ kind: 'term' as const, label: name, hint: s.competency, href: '/wissen/kompetenzen' })),
    ...(glossary[lang] as { key: string; title: string; text: string }[]).map((g) => ({ kind: 'term' as const, label: g.title, hint: g.text, href: `/wissen/glossar?q=${encodeURIComponent(g.key)}` })),
  ]
  const typed = query.trim() !== ''
  const found = searchItems(items, query, 10)
  // Ohne Eingabe: zuerst, was zuletzt über die Suche geöffnet wurde, dann die Seiten
  const results = typed ? found : [...recent.items, ...found.filter((f) => !recent.items.some((r) => r.href === f.href))].slice(0, 10)
  const active = Math.min(index, Math.max(0, results.length - 1))
  const go = (item: SearchItem | undefined) => { if (!item) return; recentStore.add(user?.uid || '', item); onClose(); router.push(item.href) }
  const sub2 = (r: SearchItem) => (r.kind === 'person' ? r.hint || s.kinds.person : r.kind === 'action' ? r.hint || s.kinds.action : r.kind === 'term' && r.hint === s.competency ? s.competency : s.kinds[r.kind])

  return (
    <Modal title={s.title} onClose={onClose} size="lg">
      <label htmlFor="command-search" className="sr-only">{s.label}</label>
      <div className="relative">
        <Icon name="search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-60" />
        <input id="command-search" type="search" autoFocus role="combobox" aria-expanded="true" aria-controls={listId} aria-activedescendant={results[active] ? `${listId}-${active}` : undefined} autoComplete="off"
          className="dlg-input h-11 w-full pl-9" placeholder={s.label} value={query}
          onChange={(e) => { setQuery(e.target.value); setIndex(0) }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setIndex(Math.min(active + 1, results.length - 1)) }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setIndex(Math.max(active - 1, 0)) }
            else if (e.key === 'Enter') { e.preventDefault(); go(results[active]) }
          }} />
      </div>
      {!typed && recent.items.length > 0 && <div className="eyebrow mt-3 px-3">{s.recent}</div>}
      <ul id={listId} role="listbox" aria-label={s.results} className="mt-2 max-h-[52vh] overflow-y-auto" data-testid="search-results">
        {results.map((r, i) => (
          <li key={r.kind + r.href + r.label} id={`${listId}-${i}`} role="option" aria-selected={i === active} onMouseEnter={() => setIndex(i)} onClick={() => go(r)}
            className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 ${r.kind === 'action' ? 'ml-5' : ''} ${i === active ? 'bg-nw-blue-06' : ''}`}>
            <span className={`grid shrink-0 place-items-center rounded-lg ${r.kind === 'action' ? 'h-7 w-7 bg-white text-nw-blue ring-1 ring-line' : 'h-8 w-8 bg-nw-blue-06 text-nw-blue'}`}><Icon name={ICON[r.kind]} size={r.kind === 'action' ? 14 : 16} /></span>
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-ink"><Marked text={r.label} query={query} /></span><span className="block truncate text-xs text-ink-60">{sub2(r)}</span></span>
            <span className="hidden shrink-0 text-xs text-ink-60 sm:inline">{i === active ? '↵' : r.kind === 'action' ? '' : s.kinds[r.kind]}</span>
          </li>
        ))}
      </ul>
      {results.length === 0 && <p role="status" className="px-3 py-4 text-sm text-ink-60">{s.none}</p>}
      <p className="mt-3 border-t border-line pt-2 text-xs text-ink-60">{s.keys} {hasTeam ? s.tip : ''}</p>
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
        : <button type="button" onClick={() => setOpen(true)} data-testid="search-open" title={`${s.title} (${s.shortcut})`} aria-keyshortcuts="Control+K" className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg border border-line bg-white px-2.5 text-left text-sm text-ink-60 transition-colors duration-150 hover:border-nw-blue-25 hover:text-ink"><Icon name="search" size={16} className="shrink-0" /><span className="min-w-0 flex-1 truncate">{s.title}</span></button>}
      {open && <SearchDialog onClose={() => setOpen(false)} />}
    </>
  )
}
