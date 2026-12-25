'use client'
import { handoverOn } from '@/data/handoverFlag'
import { peopleOn } from '@/data/januaryFlags'
import { syncOn } from '@/data/syncFlag'
import { useSyncExternalStore } from 'react'
import { useUiStore } from '@/state/uiStore'
import { isReadOnly } from '@/data/write'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { Drawer } from 'vaul'
import { usePathname, useRouter } from 'next/navigation'
import { useAuth } from '@/features/auth/auth'
import { LangSwitch } from '@/features/common/LangSwitch'
import { CommandSearch } from './CommandSearch'
import { Bell } from './Bell'
import { SIGN_OUT, useFormGuard } from '@/features/forms/guard'
import { DialogButtons, Modal } from '@/ui/components/Modal'
import { Button } from '@/ui/components/Button'
import { leaveOutcome, showLeaveSave, type LeaveSaveResult } from '@/domain/leaveSave'
import { useLang, useTexts } from '@/i18n'
import { shownName } from '@/domain/memberActions'
import { IS_LIVE } from '@/data/firebase'
import { Icon } from '@/ui/components/Icon'
import { Tag } from '@/ui/components/Badge'
import { Skeleton } from '@/ui/components/Layout'
import { Initials } from '@/ui/components/Avatar'
import { VerifyGate } from '@/features/auth/VerifyGate'
import { PasswordGate } from '@/features/auth/PasswordGate'
import { activeEntry, crumbs, entriesFor, entryCurrent, hrPages, isCurrent, openSubPages, pageTitles, revealDelta, showHrAreas, type SubPageGroup } from './nav'
import { TourLayer, TourReplay } from '@/features/tour/Tour'
import { useTeamHref } from '@/state/teamNav'
import { KiNavEntry, KiPanel } from '@/features/ki/Ki'

// Hülle der App: Seitenleiste (Marke · Navigation · Konto), Wegweiser, Inhalt.
// Am Handy eine schmale Kopfzeile, das Menü öffnet als Schublade.
const noSubscribe = () => () => {}
// Breite wie Tailwind „lg“: 64rem folgt der Schriftgröße des Browsers. Mit festen 1024px schloss die Schublade bei
// größerer Schrift zwischen 1024px und lg sofort wieder und ließ sich nicht öffnen (Prüfung 07.12.2026).
const WIDE = '(min-width: 64rem)'
const subscribeWide = (cb: () => void) => { const m = window.matchMedia(WIDE); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb) }
const isWide = () => window.matchMedia(WIDE).matches

// Unter-Navigation der HR-Unterseiten (U08): ein eigenes nav neben der Hauptnavigation, damit deren Linkliste gleich
// bleibt. Gruppenbeschriftungen sind keine Überschriften (die Gliederung der Seite bleibt unberührt). Die Seitenleiste
// steht in Schublade und Leiste; useId gibt jeder Fassung eigene Ids für aria-labelledby. Der linke Balken bleibt dem
// Hauptpunkt „HR“ vorbehalten, damit beide Markierungen als Ebenen lesbar sind. Keine Zähler: die Hülle lädt keine Daten.
type Guard = (href: string) => (ev: { preventDefault: () => void }) => void
function HrAreasNav({ label, groups, titles, pathname, guard }: { label: string; groups: SubPageGroup[]; titles: Record<string, string>; pathname: string; guard: Guard }) {
  const id = useId()
  return (
    <nav aria-label={label} className="flex flex-col">
      {groups.map(({ group, items }, g) => (
        <div key={group}>
          <div id={`${id}-${g}`} className="eyebrow px-2.5 pb-1 pt-2">{group}</div>
          <ul aria-labelledby={`${id}-${g}`} className="flex flex-col gap-0.5">
            {items.map((p) => {
              const on = isCurrent(p.href, pathname)
              return (
                <li key={p.href}>
                  <Link href={p.href} aria-current={on ? 'page' : undefined} onClick={guard(p.href)}
                    className={`flex h-9 items-center gap-2.5 rounded-lg pl-4 pr-2.5 text-sm transition-colors duration-150 lg:h-7 ${on ? 'bg-nw-blue-06 font-semibold text-nw-blue' : 'text-ink-60 hover:bg-nw-grey-40/60 hover:text-ink'}`}>
                    <Icon name={p.icon} size={16} className="shrink-0" />
                    <span className="min-w-0 flex-1 truncate">{titles[p.href] || p.label}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}

// Rollbereich der Seitenleiste mit Suche und Navigation (U08b): Beim Öffnen einer Seite steht der aktuelle Eintrag im
// Bild. Passt die Leiste nicht ins Fenster (Laptop mit HR-Unter-Navigation, Schublade am Handy), rollt nur dieser
// Bereich, und nur wenn der Eintrag nicht schon ganz zu sehen ist; ohne Animation, der Fokus bleibt, wo er ist. Gewählt
// wird der letzte als Seite markierte Link: auf einer HR-Unterseite der Unterpunkt, sonst der Hauptpunkt. Auf einer
// Unterseite ohne Unterpunkt (z. B. /team/akte) ist der Hauptpunkt seit U24 nur als Ort markiert (aria-current="true");
// dann wird er gewählt. Leiste und Schublade haben je ihren eigenen Bereich; die Schublade prüft beim Öffnen. `watch`
// ändert sich mit der Seite und den Einträgen.
// Lädt die Schrift erst danach, können Gruppennamen umbrechen und den Eintrag verschieben: dann wird noch einmal geprüft.
// Ändert sich kurz danach die Höhe des Bereichs oder seines Inhalts (KI-Knopf im Konto-Block erst nach der Antwort von
// /api/ki, Logo, Hinweis-Tags), wird ebenfalls noch einmal geprüft: nur in den ersten Sekunden und nur, bis die Person
// selbst in der Leiste rollt, tippt oder klickt. Ihr Rollen wird nie überschrieben. Wird die Leiste erst später
// sichtbar (Fenster vom Handy auf Rechnerbreite gezogen), zählt das wie ein neues Öffnen.
const SETTLE_MS = 4000
function SideScroll({ watch, children }: { watch: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = box.current
    if (!el) return
    let live = true
    let since = performance.now()
    let touched = false
    let height = el.clientHeight
    const reveal = () => {
      if (!live || el.clientHeight === 0) return // ausgeblendete Fassung (Leiste am Handy)
      const marked = el.querySelectorAll<HTMLElement>('a[aria-current="page"]')
      const item = marked[marked.length - 1] ?? el.querySelector<HTMLElement>('a[aria-current="true"]')
      if (!item) return
      const delta = revealDelta(item.getBoundingClientRect(), el.getBoundingClientRect(), 8)
      if (delta) el.scrollTop += delta
    }
    reveal()
    document.fonts?.ready.then(() => { if (!touched) reveal() })
    const onResize = () => {
      const now = el.clientHeight
      if (height === 0 && now > 0) { since = performance.now(); touched = false }
      height = now
      if (!touched && performance.now() - since < SETTLE_MS) reveal()
    }
    const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(onResize)
    sizes?.observe(el)
    for (const part of Array.from(el.children)) sizes?.observe(part)
    const touch = () => { touched = true }
    const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const
    for (const name of inputs) el.addEventListener(name, touch, { passive: true })
    return () => {
      live = false
      sizes?.disconnect()
      for (const name of inputs) el.removeEventListener(name, touch)
    }
  }, [watch])
  // -m-1 p-1: Platz für den Fokusrahmen, ohne dass sich die Lage der Einträge ändert.
  return <div ref={box} data-testid="side-scroll" className="-m-1 flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain p-1">{children}</div>
}

export function AppShell({ children }: { children: ReactNode }) {
  const t = useTexts()
  const { user, roles, salary, goalsBoard, gate, displayName, signOut } = useAuth()
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  // Ungespeicherter Bogen: vor dem Wechsel über das Menü oder den Wegweiser nachfragen
  const dirty = useFormGuard((g) => g.dirty)
  const leaveTo = useFormGuard((g) => g.leaveTo)
  const setLeaveTo = useFormGuard((g) => g.askLeave)
  const guard = (href: string) => (ev: { preventDefault: () => void }) => { setOpen(false); if (dirty && href !== pathname) { ev.preventDefault(); setLeaveTo(href) } }
  // „Speichern und schließen“ (U19): nur wenn der offene Bogen eine Speicherfunktion angemeldet hat. Während des
  // Speicherns zeigt der Knopf den Ladezustand, und „Schließen ohne Speichern“ ist gesperrt (ein zweiter Klick würde ein
  // zweites Speichern starten). „Weiter bearbeiten“ bricht den Wechsel ab: Ein danach fertiges Speichern wechselt nicht
  // mehr (leaveRun). Schlägt das Speichern fehl (Meldung, Konflikt-Dialog oder Sperre zeigt der Bogen), schließt die
  // Rückfrage, die Seite bleibt, Eingaben und „nicht gespeichert“ bleiben. Dauert ein laufendes Speichern länger als die
  // Wartezeit (N2a), sagt eine Meldung, dass noch nicht gespeichert ist, aber nur, solange die Rückfrage noch auf genau
  // diesen Lauf wartet und der Bogen offen ist (N3, leaveOutcome).
  const saveDraft = useFormGuard((g) => g.saveDraft)
  const [leaveSaving, setLeaveSaving] = useState(false)
  const leaveRun = useRef(0)
  const closeLeave = () => { leaveRun.current += 1; setLeaveTo(null) }
  const saveAndLeave = async () => {
    const to = leaveTo, run = useFormGuard.getState().saveDraft
    if (!to || !run || leaveSaving) return
    const token = ++leaveRun.current
    setLeaveSaving(true)
    let result: LeaveSaveResult = false
    try { result = await run() } catch { result = false } finally { setLeaveSaving(false) }
    const outcome = leaveOutcome(result, { current: token === leaveRun.current, formOpen: useFormGuard.getState().saveDraft === run })
    if (outcome === 'ignore') return
    setLeaveTo(null)
    if (outcome === 'timeout') useUiStore.getState().showToast(t.form.leave.busy, 'error')
    if (outcome !== 'go') return
    if (to === SIGN_OUT) signOut(); else router.push(to)
  }
  const quiet = useFormGuard((g) => g.quiet)
  // Wegweiser „Mein Team“ auf den Team-Unterseiten: derselbe Rückweg wie die Knöpfe der Bögen, mit dem zuletzt gewählten
  // Jahr und Filter (U02). Menüpunkt und untere Leiste bleiben ein frischer Einstieg auf /team.
  const teamHref = useTeamHref()

  useEffect(() => { if (user === null) router.replace('/anmelden') }, [user, router])
  // Ohne Netz: sagen, was zu tun ist (Eingaben bleiben stehen, erst wieder speichern, wenn der Hinweis weg ist)
  const [offline, setOffline] = useState(false)
  // Leseprobe: sagen, dass nichts gespeichert wird; eine gesperrte Aktion meldet sich einmal klar, egal wo sie ausgelöst wurde
  const readOnly = useSyncExternalStore(noSubscribe, isReadOnly, () => false)
  // Nur eine Glocke zur Zeit: am Laptop in der Seitenleiste, darunter in der Kopfzeile. Zwei Glocken fragten den Server
  // doppelt und merkten sich das Öffnen getrennt (die andere zeigte Gelesenes wieder als neu; Prüfung 07.12.2026).
  const wide = useSyncExternalStore(subscribeWide, isWide, () => false)
  useEffect(() => {
    const onBlocked = (ev: PromiseRejectionEvent) => { if ((ev.reason as { code?: string } | null)?.code === 'nw/read-only') { ev.preventDefault(); useUiStore.getState().showToast(t.common.readOnly.blocked, 'info') } }
    window.addEventListener('unhandledrejection', onBlocked)
    return () => window.removeEventListener('unhandledrejection', onBlocked)
  }, [t])
  useEffect(() => {
    const sync = () => setOffline(navigator.onLine === false)
    sync()
    window.addEventListener('offline', sync); window.addEventListener('online', sync)
    return () => { window.removeEventListener('offline', sync); window.removeEventListener('online', sync) }
  }, [])
  // Gehaltsrunde (D5): beim Wechsel ohne Rückfrage speichern, dann wechseln. Bei Konflikt bleibt die Seite mit ihrer
  // eigenen Frage. Ohne Netz oder in der Leseprobe gilt die normale Rückfrage (sonst käme man nicht mehr weg).
  const quietLeave = !!leaveTo && quiet && showLeaveSave({ registered: !!saveDraft, offline, readOnly })
  useEffect(() => { if (quietLeave) void saveAndLeave() }, [quietLeave, leaveTo]) // eslint-disable-line react-hooks/exhaustive-deps
  // Wird das Fenster breit, gibt es die Schublade nicht mehr: schließen, sonst bliebe die Seite gesperrt
  useEffect(() => {
    if (!open) return
    const mq = window.matchMedia(WIDE)
    const sync = () => { if (mq.matches) setOpen(false) }
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [open])

  const entries = entriesFor(t, roles, { salary, goals: goalsBoard })
  const active = activeEntry(entries, pathname)
  const trail = crumbs(entries, pageTitles(t), pathname)
  const role = roles[0] ? t.nav.roles[roles[0]] : ''
  // Seiten, die der KI-Assistent dieser Person als Verweis anbieten darf (dieselbe Auswahl wie die Suche)
  const titles = pageTitles(t)
  const kiPages = [...entries.map((e) => ({ href: e.href, label: e.label })), ...openSubPages(titles, { hr: roles.includes('hr'), team: entries.some((e) => e.href === '/team'), sync: syncOn(), handover: handoverOn(), people: peopleOn() }).map((href) => ({ href, label: titles[href] }))]
  // Seitentitel in der gewählten Sprache (Deutsch liefert bereits der Server aus)
  const lang = useLang()
  const pageLabel = trail.length ? trail[trail.length - 1].label : active?.label
  useEffect(() => {
    if (lang === 'de' || !pageLabel) return
    const wanted = `${pageLabel} · ${t.app.name} · ${t.app.company}`
    const apply = () => { if (document.title !== wanted) document.title = wanted }
    apply()
    // Das Framework setzt den (deutschen) Titel der Seite nach dem Wechsel selbst; danach wieder den übersetzten
    const watch = new MutationObserver(apply)
    watch.observe(document.head, { childList: true, subtree: true, characterData: true })
    return () => watch.disconnect()
  }, [lang, pageLabel, pathname, t])
  // Handy und Tablet: Leiste unten mit den wichtigsten Bereichen. In einem Bogen gehört der Platz der Fußleiste des Bogens.
  const inForm = ['/ich/selbstreflexion', '/team/beurteilung', '/team/ziele'].some((x) => pathname === x || pathname.startsWith(x + '/'))
  const tabs = entries.slice(0, 4)
  // Anzeige des eigenen Namens: überall dieselbe Regel (domain/memberActions.shownName)
  const shown = shownName(user?.displayName, user?.email) || displayName

  if (user && gate === 'verify') return <VerifyGate />
  if (user && gate === 'password') return <PasswordGate />
  if (!user || gate === 'checking') {
    return (
      <div className="grid min-h-full place-items-center p-6" aria-busy="true">
        <div className="w-full max-w-md space-y-3"><Skeleton className="h-8 w-1/2" /><Skeleton className="h-24 w-full" /><Skeleton className="h-24 w-full" /></div>
        <span className="sr-only">{t.common.loading}</span>
      </div>
    )
  }

  // Suche, Hauptnavigation und HR-Unter-Navigation rollen in einem eigenen Bereich (U08): Wird die Leiste höher als das
  // Fenster (Laptop, Schublade am Handy), bleibt der Konto-Block mit KI, Rundgang und Abmelden unten sichtbar. Der
  // aktuelle Eintrag wird beim Öffnen ins Bild geholt (U08b, SideScroll).
  // inDrawer: In der Schublade (Handy, Tablet) fehlt die Glocke, sie steht dort schon in der Kopfzeile. Ihr Fenster
  // ginge in der schmalen Schublade nicht auf, und die Suche behält ihre volle Breite.
  const nav = (inDrawer: boolean) => (
    <SideScroll watch={[pathname, ...entries.map((e) => e.href)].join(' ')}>
    {/* Suche und Sprachwahl oben in einer Zeile: sofort sichtbar, ohne zusätzliche Höhe */}
    <div className="mb-3 flex items-center gap-2"><CommandSearch />{!inDrawer && wide && <Bell />}<LangSwitch /></div>
    <nav aria-label={t.nav.label} data-tour="nav" className="flex flex-col gap-0.5">
      {entries.map((e) => {
        const on = active?.href === e.href
        return (
          <Link key={e.href} href={e.href} aria-current={entryCurrent(on, e.href, pathname)} onClick={guard(e.href)}
            className={`relative flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors duration-150 ${on ? 'bg-nw-blue-06 font-semibold text-nw-blue' : 'text-ink-60 hover:bg-nw-grey-40/60 hover:text-ink'}`}>
            {on && <span aria-hidden className="absolute left-0 top-2 h-5 w-[3px] rounded-full bg-nw-blue" />}
            <Icon name={e.icon} size={16} className="shrink-0" />
            <span className="min-w-0 flex-1 truncate">{e.label}</span>
          </Link>
        )
      })}
    </nav>
    {showHrAreas(roles, pathname) && <HrAreasNav label={t.nav.hrAreas} groups={hrPages(t, syncOn(), handoverOn(), peopleOn())} titles={pageTitles(t)} pathname={pathname} guard={guard} />}
    </SideScroll>
  )

  const brand = (
    <Link href="/" aria-label={`${t.app.company} – ${t.nav.start}`} onClick={guard('/')} className="block rounded-lg px-1 py-1">
      {/* Platzhalter im Seitenverhältnis der Wortmarke (wie auf der Anmeldeseite): Die Leiste springt beim Laden nicht (U08b) */}
      {/* eslint-disable-next-line @next/next/no-img-element -- SVG-Wortmarke, keine Bildoptimierung nötig */}
      <img src="/nw-logo.svg" alt={t.app.company} width={196} height={65} className="h-auto w-[196px] max-w-full" />
      <span className="mt-1 flex items-center gap-2 pl-0.5 text-sm font-semibold text-nw-blue">
        {t.app.name}{!IS_LIVE && <Tag tone="warn">{t.app.testData}</Tag>}{IS_LIVE && readOnly && <Tag tone="warn">{t.common.readOnly.tag}</Tag>}
      </span>
    </Link>
  )

  const account = (
    <div className="mt-auto border-t border-line pt-3" data-testid="user-card">
      <div className="flex items-center gap-2.5 px-1">
        {/* Initialen-Kreis: Regel und Kreis seit U06 als Baustein (domain/memberActions.initials, ui/components/Avatar) */}
        <Initials name={shown} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold text-ink">{shown}</div>
          <div className="truncate text-xs text-ink-60">{role}</div>
        </div>
      </div>
      <KiNavEntry onOpen={() => setOpen(false)} />
      <TourReplay pathname={pathname} onStart={() => setOpen(false)} />
      <button type="button" onClick={() => { setOpen(false); if (dirty) setLeaveTo(SIGN_OUT); else signOut() }}
        className="mt-0.5 flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm text-ink-60 transition-colors duration-150 hover:bg-nw-grey-40/60 hover:text-ink">
        <Icon name="log-out" size={16} className="shrink-0" />{t.nav.signOut}
      </button>
    </div>
  )

  const side = (inDrawer: boolean) => <div className="flex h-full flex-col gap-5 rounded-xl border border-line bg-white p-3 shadow-card">{brand}{nav(inDrawer)}{account}</div>

  return (
    <div className="flex min-h-full flex-col lg:flex-row">
      {readOnly && <div role="status" data-testid="readonly-banner" className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white px-4 py-2 text-center text-sm font-medium text-warn">{t.common.readOnly.banner}</div>}
      {offline && <div role="alert" data-testid="offline-banner" className="no-print fixed left-1/2 top-3 z-50 w-[min(560px,calc(100vw-32px))] -translate-x-1/2 rounded-card border border-line bg-white px-4 py-2.5 text-sm text-ink shadow-float"><strong className="font-semibold text-warn">{t.common.offline.title}</strong> {t.common.offline.text}</div>}
      <button type="button" data-testid="skip-link" data-modal-inert onClick={() => document.getElementById('nw-main')?.focus()}
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-nw-blue focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white focus:shadow-float">
        {t.app.skip}
      </button>

      {/* Handy und Tablet: Kopfzeile */}
      <header data-tour="head" data-modal-inert className="no-print sticky top-0 z-20 flex h-[calc(3.5rem+env(safe-area-inset-top))] items-center gap-2 border-b border-line bg-white px-3 pt-[env(safe-area-inset-top)] lg:hidden">
        <button type="button" onClick={() => setOpen(true)} aria-label={t.nav.open} aria-expanded={open}
          className="grid h-11 w-11 place-items-center rounded-lg text-ink-60 hover:bg-nw-grey-40/60 hover:text-ink">
          <Icon name="layout-grid" size={18} />
        </button>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-nw-blue">{active?.label || t.app.name}</span>
        <CommandSearch compact />
        {!wide && <Bell compact />}
        <LangSwitch />
        {!IS_LIVE && <Tag tone="warn">{t.app.testData}</Tag>}{IS_LIVE && readOnly && <Tag tone="warn">{t.common.readOnly.tag}</Tag>}
      </header>
      {/* Menü am Handy als Schublade (Vaul): Fokus bleibt darin, die Seite dahinter ist gesperrt, Wischen nach links schließt */}
      <Drawer.Root direction="left" open={open} onOpenChange={setOpen}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-30 bg-ink/30 lg:hidden" />
          <Drawer.Content aria-describedby={undefined} className="fixed inset-y-0 left-0 z-30 w-[min(300px,86%)] p-2 outline-none lg:hidden">
            <Drawer.Title className="sr-only">{t.nav.label}</Drawer.Title>
            {side(true)}
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>

      {/* Desktop: Seitenleiste im Fluss. data-modal-inert an Kopfzeile, Seitenleiste, Inhalt, Tab-Leiste und Sprunglink:
          Solange ein Dialog offen ist, sind sie inert (useFocusTrap), die Tastatur bleibt im Dialog (Prüfung 07.12.2026) */}
      <aside data-modal-inert className="no-print sticky top-0 hidden h-screen w-[264px] shrink-0 p-3 pr-0 lg:block">{side(false)}</aside>

      <main id="nw-main" data-modal-inert tabIndex={-1} className={`min-w-0 flex-1 px-4 pt-5 focus:outline-none md:px-8 lg:pb-16 lg:pt-7 ${inForm ? 'pb-0' : 'pb-[calc(5.5rem+env(safe-area-inset-bottom))]'}`}>
        <div className="w-full animate-fade-in">
          {trail.length > 1 && (
            <nav aria-label={t.nav.here} data-testid="crumbs" className="no-print mb-3">
              <ol className="flex flex-wrap items-center gap-x-1 gap-y-0.5 text-sm text-ink-60">
                {trail.map((c, i) => {
                  const href = c.href === '/team' ? teamHref : c.href
                  return (
                    <li key={i} className="flex min-w-0 items-center gap-1">
                      {i > 0 && <Icon name="chevron-right" size={14} className="shrink-0" />}
                      {href && i < trail.length - 1
                        ? <Link href={href} onClick={guard(href)} className="truncate rounded-sm underline-offset-2 transition-colors duration-150 hover:text-nw-blue hover:underline">{c.label}</Link>
                        : <span aria-current="page" className="truncate font-semibold text-ink">{c.label}</span>}
                    </li>
                  )
                })}
              </ol>
            </nav>
          )}
          {children}
        </div>
      </main>
      {!inForm && (
        <nav aria-label={t.nav.tabs} data-testid="tab-bar" data-modal-inert className={`no-print fixed inset-x-0 z-20 flex border-t border-line bg-white/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden ${readOnly ? 'bottom-9' : 'bottom-0'}`}>
          {tabs.map((e) => {
            const on = active?.href === e.href
            return (
              <Link key={e.href} href={e.href} aria-current={entryCurrent(on, e.href, pathname)} onClick={guard(e.href)} className={`flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg text-xs font-medium transition-colors duration-150 ${on ? 'text-nw-blue' : 'text-ink-60'}`}>
                <Icon name={e.icon} size={22} className="shrink-0" /><span className="max-w-full truncate px-0.5">{e.label}</span>
              </Link>
            )
          })}
          <button type="button" onClick={() => setOpen(true)} aria-expanded={open} className="flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg text-xs font-medium text-ink-60">
            <Icon name="more" size={22} className="shrink-0" /><span className="max-w-full truncate px-0.5">{t.nav.more}</span>
          </button>
        </nav>
      )}
      <TourLayer pathname={pathname} role={roles[0]} />
      <KiPanel role={role} pages={kiPages} />
      {leaveTo && !quietLeave && (
        <Modal title={t.form.leave.title} onClose={closeLeave}>
          <p className="text-sm text-ink">{t.form.leave.text}</p>
          <DialogButtons danger okLabel={t.form.leave.ok} cancelLabel={t.form.leave.keep} okDisabled={leaveSaving} onCancel={closeLeave}
            onOk={() => { const to = leaveTo; closeLeave(); useFormGuard.getState().setDirty(false); if (to === SIGN_OUT) signOut(); else router.push(to) }}
            extra={showLeaveSave({ registered: !!saveDraft, offline, readOnly }) ? <Button data-testid="leave-save" loading={leaveSaving} onClick={saveAndLeave}>{t.form.leave.save}</Button> : undefined} />
        </Modal>
      )}
    </div>
  )
}
