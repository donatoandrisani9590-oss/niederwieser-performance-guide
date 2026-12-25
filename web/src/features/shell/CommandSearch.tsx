'use client'
import { Fragment, useEffect, useId, useMemo, useState, type ReactNode } from 'react'
import { create } from 'zustand'
import { usePathname, useRouter } from 'next/navigation'
import { collection, getDocs } from 'firebase/firestore'
import { firebase } from '@/data/firebase'
import { useTeam } from '@/data/team'
import { useAuth } from '@/features/auth/auth'
import { countKinds, groupResults, matchRanges, personActions, prepare, rankAll, type ActionTexts, type SearchItem, type SearchKind } from '@/domain/search'
import { useFormGuard } from '@/features/forms/guard'
import { personFile } from '@/domain/personFile'
import { gpsText } from '@/domain/gpsText'
import { currentCycleYear, type AppraisalDoc, type MemberDoc } from '@/domain/placement'
import { locale, useLang, useTexts } from '@/i18n'
import glossary from '@/content/glossary.json'
import { Icon, type IconName } from '@/ui/components/Icon'
import { Modal } from '@/ui/components/Modal'
import { useIsMac } from '@/ui/components/shortcut'
import { entriesFor, openSubPages, pageTitles } from './nav'
import { handoverOn } from '@/data/handoverFlag'
import { peopleOn } from '@/data/januaryFlags'
import { syncOn } from '@/data/syncFlag'

// Suche über die ganze App (Strg K oder Cmd K): Seiten, Personen des eigenen Teams (HR: alle), deren Unterlagen
// als direktes Sprungziel, Kompetenzen und Fachbegriffe. Mehrere Wörter, Umlaute und Tippfehler werden verstanden.
// Treffer stehen nach Art gruppiert (die Gruppe mit dem besten Treffer oben) und lassen sich auf eine Art eingrenzen.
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
  '/hr/abgleich': 'liste csv vergleich personalsystem führungskraft vorgesetzter hr system sistema personale',
  '/hr/uebergabe': 'export datei personalsystem bereit vollständig hr system sistema personale handover consegna',
  '/hr/personen': 'liste alle mitarbeiter stand nächster schritt überfällig offen fortschritt status employees overview dipendenti',
  '/hr/zuordnung': 'führungskraft wechsel vorgesetzter berichtslinie neu zuordnen',
  '/hr/teams': 'team führungskraft wer führt wen teilen dazunehmen zuordnen',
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
  const pathname = usePathname()
  const listId = useId()
  const { user, roles, salary, goalsBoard } = useAuth()
  const isHr = roles.includes('hr')
  const team = useTeam(user?.uid, user?.email)
  const [everyone, setEveryone] = useState<{ members: MemberDoc[]; docs: AppraisalDoc[] } | null>(null)
  const [failed, setFailed] = useState(false)
  const [query, setQuery] = useState('')
  const [only, setOnly] = useState<SearchKind | 'all'>('all')
  const [index, setIndex] = useState(0)
  const recentStore = useRecent()
  const recent = { items: recentStore.uid === (user?.uid || '') ? recentStore.items : [] }

  useEffect(() => {
    if (!isHr) return
    let alive = true
    const { db } = firebase()
    Promise.all([getDocs(collection(db, 'teamMembers')), getDocs(collection(db, 'teamAppraisals'))]).then(([m, a]) => {
      if (alive) setEveryone({ members: m.docs.map((d) => ({ ...d.data(), id: d.id }) as MemberDoc), docs: a.docs.map((d) => ({ ...d.data(), id: d.id }) as AppraisalDoc) })
    }, () => { if (alive) setFailed(true) })
    return () => { alive = false }
  }, [isHr])

  const entries = entriesFor(t, roles, { salary, goals: goalsBoard })
  const titles = pageTitles(t)
  const hasTeam = entries.some((e) => e.href === '/team')
  const sub = openSubPages(titles, { hr: isHr, team: hasTeam, sync: syncOn(), handover: handoverOn(), people: peopleOn() })
  const people = (isHr && everyone ? everyone.members : team.members) as MemberDoc[]
  const docs = isHr && everyone ? everyone.docs : team.appraisals
  const year = currentCycleYear()
  // Unterlagen je Person als Sprungziel (dieselbe Zuordnung wie Akte und Team-Übersicht)
  const actions = ((): SearchItem[] => {
    if (!hasTeam) return []
    const texts: ActionTexts = {
      review: (y) => `${t.reader.kinds.review} ${y}`, self: (y) => `${t.reader.kinds.self} ${y}`, goals: (y) => `${t.reader.kinds.goals} ${y}`, progress: t.progress.open,
      state: (c, kind) => (c === 'done' ? (kind === 'review' ? t.team.state.reviewDone : kind === 'self' ? t.team.state.selfDone : t.team.state.goalsDone) : c === 'pdf' ? t.team.state.pdf : c === 'draft' ? (kind === 'self' ? t.team.state.selfDraft : t.team.state.draft) : t.team.state.open),
      gps: (n) => `GPS ${gpsText(n, locale())}`, toFile: t.search.toFile,
    }
    return people.filter((m) => m.name).flatMap((m) => personActions(m, personFile(m, docs), texts, year, isHr))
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
  // einmal aufbereiten, solange sich die Liste nicht ändert; jeder Tastendruck vergleicht dann nur noch
  const key = items.map((i) => i.kind + i.href + i.label + i.hint).join('\n')
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` steht für den Inhalt von `items`
  const prep = useMemo(() => prepare(items), [key])
  const ranked = useMemo(() => rankAll(prep, query), [prep, query])
  const counts = countKinds(ranked)
  const scope = only !== 'all' && counts[only] === 0 ? 'all' : only
  const groups = typed ? groupResults(ranked, scope) : []
  // Ohne Eingabe: zuerst, was zuletzt über die Suche geöffnet wurde, dann die Seiten
  const pages = items.filter((i) => i.kind === 'page')
  const results = typed ? groups.flatMap((g) => g.items) : [...recent.items, ...pages.filter((f) => !recent.items.some((r) => r.href === f.href))].slice(0, 10)
  const active = Math.min(index, Math.max(0, results.length - 1))
  // Die gewählte Zeile bleibt beim Blättern mit den Pfeiltasten sichtbar
  useEffect(() => { document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' }) }, [active, listId, results.length])
  const go = (item: SearchItem | undefined) => {
    if (!item) return
    recentStore.add(user?.uid || '', item)
    onClose()
    // ungespeicherter Bogen: erst nachfragen (dieselbe Rückfrage wie beim Wechsel über das Menü)
    const guard = useFormGuard.getState()
    if (guard.dirty && item.href !== pathname) guard.askLeave(item.href)
    else router.push(item.href)
  }
  const sub2 = (r: SearchItem) => (r.kind === 'person' ? r.hint || s.kinds.person : r.kind === 'action' ? r.hint || s.kinds.action : r.kind === 'term' && r.hint === s.competency ? s.competency : s.kinds[r.kind])

  const row = (r: SearchItem, i: number) => (
    <li key={r.kind + r.href + r.label} id={`${listId}-${i}`} role="option" aria-selected={i === active} onPointerMove={() => { if (i !== active) setIndex(i) }} onClick={() => go(r)}
      className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 ${i === active ? 'bg-nw-blue-06' : ''}`}>
      <span className={`grid shrink-0 place-items-center rounded-lg ${r.kind === 'action' ? 'h-7 w-7 bg-white text-nw-blue ring-1 ring-line' : 'h-8 w-8 bg-nw-blue-06 text-nw-blue'}`}><Icon name={ICON[r.kind]} size={r.kind === 'action' ? 14 : 16} /></span>
      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-ink"><Marked text={r.label} query={query} /></span><span className="block truncate text-xs text-ink-60">{sub2(r)}</span></span>
      <span aria-hidden className="hidden shrink-0 text-xs text-ink-60 sm:inline">{i === active ? '↵' : typed ? '' : s.kinds[r.kind]}</span>
    </li>
  )

  return (
    <Modal title={s.title} onClose={onClose} size="lg">
      <label htmlFor="command-search" className="sr-only">{s.label}</label>
      <div className="relative">
        <Icon name="search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-60" />
        <input id="command-search" type="search" autoFocus role="combobox" aria-expanded="true" aria-controls={listId} aria-activedescendant={results[active] ? `${listId}-${active}` : undefined} autoComplete="off"
          className="dlg-input h-11 w-full pl-9" placeholder={s.label} value={query}
          onChange={(e) => { setQuery(e.target.value); setIndex(0) }}
          onKeyDown={(e) => {
            // während der Zeichen-Eingabe (z. B. Akzent-Tasten) gehört die Eingabetaste dem Schreiben
            if (e.nativeEvent.isComposing) return
            const last = results.length - 1
            if (e.key === 'ArrowDown') { e.preventDefault(); setIndex(active >= last ? 0 : active + 1) }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setIndex(active <= 0 ? last : active - 1) }
            else if (e.key === 'PageDown') { e.preventDefault(); setIndex(Math.min(active + 5, last)) }
            else if (e.key === 'PageUp') { e.preventDefault(); setIndex(Math.max(active - 5, 0)) }
            else if (e.key === 'Enter') { e.preventDefault(); go(results[active]) }
          }} />
      </div>
      {typed && ranked.length > 0 && (
        <div role="group" aria-label={s.filter} className="mt-3 flex flex-wrap gap-1.5" data-testid="search-scope">
          {(['all', 'page', 'person', 'action', 'term'] as const).filter((k) => k === 'all' || counts[k] > 0).map((k) => (
            <button key={k} type="button" aria-pressed={scope === k} onClick={() => { setOnly(k); setIndex(0) }}
              className={`inline-flex h-7 items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-colors duration-150 ${scope === k ? 'border-nw-blue-25 bg-nw-blue-06 font-semibold text-nw-blue' : 'border-line bg-white text-ink-60 hover:border-nw-blue-25 hover:text-ink'}`}>
              {k === 'all' ? s.all : s.groups[k]}<span className="tnum">{k === 'all' ? ranked.length : counts[k]}</span>
            </button>
          ))}
        </div>
      )}
      {!typed && recent.items.length > 0 && <div className="eyebrow mt-3 px-3">{s.recent}</div>}
      <ul id={listId} role="listbox" aria-label={s.results} className="mt-2 max-h-[52vh] overflow-y-auto" data-testid="search-results">
        {typed
          ? groups.map((g) => (
            <Fragment key={g.kind}>
              <li role="presentation" className="eyebrow px-3 pb-1 pt-3 first:pt-1">{s.groups[g.kind]}</li>
              {g.items.map((r) => row(r, results.indexOf(r)))}
            </Fragment>
          ))
          : results.map((r, i) => row(r, i))}
      </ul>
      <p role="status" className="sr-only">{typed ? s.count(ranked.length) : ''}</p>
      {isHr && !everyone && <p className="px-3 pt-2 text-xs text-ink-60" data-testid="search-loading">{failed ? s.loadError : s.loading}</p>}
      {results.length === 0 && <p className="px-3 py-4 text-sm text-ink-60">{s.none}</p>}
      <p className="mt-3 border-t border-line pt-2 text-xs text-ink-60">{s.keys} {hasTeam ? s.tip : ''}</p>
    </Modal>
  )
}

let lastKey = -1
/** Knopf „Suchen“ und Tastenkürzel. `compact`: nur das Symbol (Kopfzeile am Handy). */
export function CommandSearch({ compact = false }: { compact?: boolean }) {
  const s = useTexts().search
  const [open, setOpen] = useState(false)
  // Jedes Kürzel baut den Dialog frisch auf (UX-Punkt U13, Befund U-05): Läuft gerade der kurze Abgang nach Esc,
  // ersetzt der neue key den alten Dialog, dessen Aufräumen den Timer löscht; kein verspätetes onClose schließt
  // ihn wieder. Ist er ganz offen, beginnt er neu mit leerem Feld und Fokus in der Eingabe.
  const [gen, setGen] = useState(0)
  // Server und erstes Zeichnen: „Strg K“ bzw. „Ctrl K“ aus den Texten; auf dem Mac danach „⌘K“
  const isMac = useIsMac()
  const keyHint = isMac ? '⌘K' : s.shortcut
  useEffect(() => {
    if (compact) return // das Kürzel hängt einmal, am Knopf der Seitenleiste
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.key.toLowerCase() !== 'k') return
      e.preventDefault()
      // Ein Dialog arbeitet gerade (z. B. neues Passwort): keine Suche darüber, kein Seitenwechsel mittendrin
      if (document.querySelector('[role="dialog"][data-busy="true"]')) return
      // Die Seitenleiste kann zweimal im Baum stehen (fest und als Schublade): nur ein Dialog je Tastendruck
      if (e.timeStamp === lastKey) return
      lastKey = e.timeStamp
      setOpen(true)
      setGen((g) => g + 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [compact])
  // Seitenleiste: Innenabstand und Lücke wie bei der Sprachwahl daneben, so passt „Suchen“ ungekürzt neben das Kürzel.
  // Das Kürzel ist für Screenreader ausgeblendet (sie hören aria-keyshortcuts) und fehlt auf Touch-Geräten.
  // Bleiben im Feld weniger als 6rem (Glocke daneben), weicht das Kürzel in den Tooltip aus, damit „Suchen“ ganz bleibt.
  return (
    <>
      {compact
        ? <button type="button" onClick={() => setOpen(true)} aria-label={s.title} className="grid h-10 w-10 place-items-center rounded-lg text-ink-60 hover:bg-nw-grey-40/60 hover:text-ink"><Icon name="search" size={18} /></button>
        : <button type="button" onClick={() => setOpen(true)} data-testid="search-open" title={`${s.title} (${keyHint})`} aria-keyshortcuts="Control+K Meta+K" className="@container flex h-9 min-w-0 flex-1 items-center gap-1.5 rounded-lg border border-line bg-white px-2 text-left text-sm text-ink-60 transition-colors duration-150 hover:border-nw-blue-25 hover:text-ink"><Icon name="search" size={16} className="shrink-0" /><span className="min-w-0 flex-1 truncate">{s.title}</span><kbd aria-hidden="true" className="shrink-0 rounded-sm border border-line px-1 font-sans text-2xs text-ink-60 pointer-coarse:hidden @max-[6rem]:hidden">{keyHint}</kbd></button>}
      {open && <SearchDialog key={gen} onClose={() => setOpen(false)} />}
    </>
  )
}
