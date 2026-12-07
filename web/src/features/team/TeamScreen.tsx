'use client'
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { isSelfSubmitted, selfReadable } from '@/domain/selfDoc'
import { Icon } from '@/ui/components/Icon'
import { useAuth } from '@/features/auth/auth'
import { useTeam, type TeamMember } from '@/data/team'
import { currentCycleYear, memberStatus, reviewYears, type AppraisalDoc, type MemberStatus } from '@/domain/placement'
import { cellState, formHref, inviteCandidates, nextStep, nextTarget, readTeamView, sortTeamRows, storedGps, teamStats, teamViewQuery, TEAM_FILTERS, type TeamFilter, type TeamSort, type TeamView } from '@/domain/teamView'
import { gpsText } from '@/domain/gpsText'
import { locale, useTexts } from '@/i18n'
import type { Texts } from '@/i18n/de'
import { Chip, Tag, type Tone } from '@/ui/components/Badge'
import type { IconName } from '@/ui/components/Icon'
import { EmptyState, PageHeader, Pane, ShownCount, Skeleton, StatCard } from '@/ui/components/Layout'
import { TableScroll } from '@/ui/components/TableScroll'
import { AddMember, BulkInvite, MEETING_TRIGGER, MeetingMenu, RowActions, SharedWith } from './TeamActions'
import { YearBar } from '@/features/common/YearBar'
import { PersonLink } from '@/features/common/PersonLink'
import { DueNote } from '@/features/common/DueNote'
import { Button, linkButton } from '@/ui/components/Button'
import { SearchField } from '@/ui/components/Field'
import { SortHeader } from '@/ui/components/SortHeader'
import { Segmented } from '@/ui/components/Tabs'
import { motionAllowed } from '@/ui/motion/motion'
import { rememberMember, rememberTeamView, takeRememberedMember } from '@/state/teamNav'

// Filter der Übersicht: nur Anzeige. „Bei mir offen“ = der nächste Schritt liegt bei der Führungskraft,
// „Wartet auf Mitarbeiter“ = die Selbstreflexion fehlt noch, „Fertig“ = alle Schritte des Jahres erledigt.
// Die Liste der Filter steht seit U02 in domain/teamView (TEAM_FILTERS), weil sie auch die Adresse prüft.
const filterOf = (s: MemberStatus): Exclude<TeamFilter, 'all'> => { const n = nextStep(s); return n === 'done' ? 'done' : n === 'self' ? 'waiting' : 'mine' }
/** Ab dieser Teamgröße erscheint das Suchfeld (darunter findet man jeden mit einem Blick) */
const SEARCH_FROM = 8
/** Rückkehr in die Liste (U14): so lange bleibt die zuletzt geöffnete Person hinterlegt, danach läuft die Farbe in 300 ms aus */
const FLASH_HOLD = 1200
const FLASH_FADE = 300
// Klick auf einen Link in einer Zeile (Plakette, nächster Schritt, Lesen, Name): Die Person wird gemerkt. Strg-, Umschalt-
// oder Mittelklick öffnen einen neuen Tab und verlassen die Liste nicht, dann wird nichts gemerkt.
const rememberOnLink = (id: string) => (e: MouseEvent<HTMLElement>) => {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  const link = e.target instanceof Element ? e.target.closest('a[href]') : null
  if (link && e.currentTarget.contains(link)) rememberMember(id)
}

// Mein Team: Wer ist wie weit? Je Mitarbeiter und Jahr dieselben Plätze wie in der bisherigen App
// (src/domain/placement.ts). In dieser Etappe nur lesen.
// GPS (Zeile und Schnitt) mit zwei Nachkommastellen wie überall in der App (U23)
const fmtGps = (n: number) => gpsText(n, locale())
const day = (iso: string) => { const d = new Date(iso); return isNaN(d.getTime()) ? '' : d.toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) }

// Selbstreflexion (U26): Ein Entwurf des Mitarbeiters heißt für die Führungskraft „Begonnen“, nicht „Entwurf“ wie ihre
// eigenen Bögen. Ton und Symbol bleiben; Vorleser hören dazu „noch nicht abgeschickt“ (steht sonst nur im title).
function DocChip({ doc, done, t, isSelf }: { doc: AppraisalDoc | undefined; done: string; t: Texts['team']; isSelf?: boolean }) {
  const state = cellState(doc)
  const look: Record<typeof state, { tone: Tone; icon?: IconName; label: string }> = {
    open: { tone: 'neutral', label: t.state.open },
    draft: { tone: 'warn', icon: 'pencil', label: isSelf ? t.state.selfDraft : t.state.draft },
    done: { tone: 'ok', icon: 'check', label: done },
    pdf: { tone: 'ok', icon: 'file-text', label: t.state.pdf },
  }
  const l = look[state]
  return <Chip tone={l.tone} icon={l.icon}>{l.label}{isSelf && state === 'draft' && <span className="sr-only">, {t.state.selfDraftSr}</span>}</Chip>
}

function MeetingChip({ s, t }: { s: MemberStatus; t: Texts['team'] }) {
  if (s.meetingDone) return <Chip tone="ok" icon="check">{t.state.meetingDone}</Chip>
  const planned = s.scheduledAt ? day(s.scheduledAt) : ''
  return planned ? <Chip tone="brand" icon="calendar">{t.state.planned(planned)}</Chip> : <Chip tone="neutral">{t.state.open}</Chip>
}
// Sichtbarer Text der Gesprächs-Plakette (wie MeetingChip). Steht im Namen ihres Knopfs (U11), damit der Name das
// enthält, was man sieht (WCAG 2.5.3).
const meetingText = (s: MemberStatus, t: Texts['team']) => {
  if (s.meetingDone) return t.state.meetingDone
  const planned = s.scheduledAt ? day(s.scheduledAt) : ''
  return planned ? t.state.planned(planned) : t.state.open
}

// Ein Stand, der in einen Bogen führt: Plakette und daneben das Wort für die Aktion mit Pfeil. So ist auf den ersten
// Blick klar, was sich anklicken lässt (vorher war nur die Plakette selbst der Link). Am Handy (N2b, N3) ist jeder
// solche Link wie die Knöpfe eine Tippfläche von mindestens 44 px Höhe, die Plakette steht darin mittig; am Rechner
// bleibt er so hoch wie die Plakette. U29: „Handy“ heißt hier alles, was die Karten zeigt (unter md, also bis 767 px,
// auch Handy quer); die Tabelle erscheint erst ab md, dort greift max-md nie.
const linkCls = 'group inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg max-md:min-h-11'
// Je Person gibt es genau einen Hauptschritt: den Knopf in „Nächster Schritt“. Die Wörter in den Spalten sind
// Nebenwege und deshalb zurückhaltend (grau, normale Stärke). Führt eine Spalte zum selben Bogen wie der Hauptschritt,
// entfällt ihr Wort ganz; die Plakette bleibt anklickbar.
const Act = ({ label }: { label: string }) => <span className="inline-flex items-center gap-0.5 whitespace-nowrap text-sm text-ink-60 underline-offset-2 group-hover:text-nw-blue group-hover:underline">{label}<Icon name="chevron-right" size={14} /></span>
const actFor = (doc: AppraisalDoc | undefined, t: Texts['team']) => (!doc ? t.act.start : doc.status === 'completed' ? t.act.open : t.act.resume)
// Adressen der Bögen und Ziel des nächsten Schritts stehen seit U06 in domain/teamView (formHref, nextTarget), damit die
// Akte dieselben Ziele nutzt.

function rowCells({ m, s, year, t, shareLabel, docs, isHr }: { m: TeamMember; s: MemberStatus; year: string; t: Texts['team']; shareLabel: string; docs: AppraisalDoc[]; isHr: boolean }) {
  const gps = storedGps(s.review)
  const target = nextTarget(m.id, year, s)
  const step = target.step
  const next = step === 'goalsStart' ? t.next.goalsStart(String(Number(year) + 1)) : t.next[step]
  const sharedList = (Array.isArray(m.sharedWith) ? (m.sharedWith as unknown[]) : []).map(String).filter(Boolean)
  const name = (
    <>
      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
        {/* Der Name führt in die Akte; ohne Namen bleibt der Strich reiner Text (ein Link „–“ hätte keinen brauchbaren Namen).
            U29: In den Karten (unter md) ist der Name wie die übrigen Links eine Tippfläche von 44 px Höhe; die Tabelle
            (erst ab md) und die HR-Listen behalten die Zielgröße von PersonLink */}
        {m.name ? <PersonLink id={m.id} className="max-md:min-h-11">{m.name}</PersonLink> : <span className="font-semibold text-ink">–</span>}
        {m.shared && <Tag tone="brand" title={[t.sharedHint, m.ownerEmail ? t.sharedOwner(String(m.ownerEmail)) : ''].filter(Boolean).join(' ')}>{t.shared}</Tag>}
      </span>
      {m.position && <span className="block text-xs font-normal text-ink-60">{m.position}</span>}
      {!m.shared && sharedList.length > 0 && <SharedWith m={m} className="max-md:min-h-11 max-md:items-center" />}
    </>
  )
  // Beurteilung: öffnet die digitale Fassung oder beginnt eine neue (ein PDF wird nicht im Bogen geöffnet)
  const reviewHref = formHref('beurteilung', m.id, year, s.reviewDigital?.id)
  const reviewIsNext = step === 'reviewStart' || step === 'reviewFinish'
  const goalsIsNext = step === 'goalsStart' || step === 'goalsFinish'
  const reviewChip = s.reviewPdf && !s.reviewDigital ? <DocChip doc={s.review} done={t.state.reviewDone} t={t} />
    : <Link href={reviewHref} aria-label={`${t.cols.review}: ${m.name || ''} – ${actFor(s.reviewDigital, t)}`} className={linkCls}><DocChip doc={s.reviewDigital} done={t.state.reviewDone} t={t} />{!reviewIsNext && <Act label={actFor(s.reviewDigital, t)} />}</Link>
  const review = (
    <span className="inline-flex flex-wrap items-center gap-2">
      {reviewChip}
      {gps !== null && <span className="text-sm tnum text-ink-60">{t.gps} <span className="font-semibold text-nw-blue">{fmtGps(gps)}</span></span>}
      {s.reviewDigital?.sharedWithEmployee === true && <Tag tone="ok" title={shareLabel}>{shareLabel}</Tag>}
    </span>
  )
  const nextYear = String(Number(year) + 1)
  // Zielvereinbarung: öffnet die digitale Fassung oder beginnt eine neue (ein PDF wird nicht im Bogen geöffnet)
  const goalsHref = formHref('ziele', m.id, nextYear, s.goalsDigital?.id)
  const goalsLabel = `${t.cols.goals(nextYear)}: ${m.name || ''} – ${actFor(s.goalsDigital, t)}`
  const goalsCell: ReactNode = s.goalsPdf && !s.goalsDigital ? <DocChip doc={s.goals} done={t.state.goalsDone} t={t} />
    : <Link href={goalsHref} aria-label={goalsLabel} className={linkCls}><DocChip doc={s.goalsDigital} done={t.state.goalsDone} t={t} />{!goalsIsNext && <Act label={actFor(s.goalsDigital, t)} />}</Link>
  const nextHref = target.href
  // In den Karten (N2b, U29: unter md) wie die Knöpfe mindestens 44 px hoch, in der Tabelle unverändert
  const stepBtn = 'inline-flex min-h-8 items-center gap-1 rounded-lg border border-nw-blue bg-white px-3 py-1 text-sm font-medium text-nw-blue transition-colors duration-150 hover:bg-nw-blue-06 max-md:min-h-11'
  // Fehlt noch die Selbstreflexion, kann die Führungskraft trotzdem schon mit der Beurteilung anfangen: Das steht dabei
  const early = target.early
  // Frist des nächsten Schritts (U07): immer außerhalb der Links, nur im laufenden Geschäftsjahr, bei „erledigt“ nichts.
  // Selbstreflexion (U07b): aus dem eingetragenen Gesprächstermin, erst ab 2 Tage davor; greift die nicht, ab 01.02. die
  // abgelaufene Beurteilungsfrist mit Bezug (U07c)
  const due = <DueNote step={step} year={year} scheduledAt={s.scheduledAt} />
  // Gespräch (U11): Die Plakette öffnet die drei Gesprächseinträge aus „Aktionen“ (Termin, Gespräch geführt, Zielgespräch).
  // Ist das Gespräch der nächste Schritt, steht der Auslöser als Knopf in „Nächster Schritt“ (eigene testid next-meeting,
  // next-step bleibt ein Link in einen Bogen); dann entfällt das Chevron an der Plakette, sie bleibt anklickbar.
  // Kein zusätzlicher Text in den Zellen: Der Name des Plakettenknopfs kommt aus aria-label. Am Handy (N2b) ist er wie
  // die Plaketten-Links (linkCls) eine Tippfläche von 44 px Höhe; am Rechner bleibt er so hoch wie die Plakette.
  const meetingIsNext = step === 'meeting'
  const meetingCell = (
    <MeetingMenu m={m} s={s} year={year} trigger={
      <button type="button" data-testid={MEETING_TRIGGER} aria-label={`${t.cols.meeting}: ${m.name || ''} – ${meetingText(s, t)}`} className={`${linkCls} cursor-pointer`}>
        <MeetingChip s={s} t={t} />
        {!meetingIsNext && <Icon name="chevron-down" size={14} className="text-ink-60 group-hover:text-nw-blue" />}
      </button>
    } />
  )
  const nextEl = nextHref
    ? (
      <span className="grid justify-items-start gap-0.5">
        <Link href={nextHref} data-testid="next-step" className={stepBtn}>{next}<Icon name="arrow-right" size={14} /></Link>
        {due}
      </span>
    )
    : early
      ? (
        <span className="grid justify-items-start gap-0.5">
          <span className="text-ink">{next}</span>
          <Link href={early.href} data-testid="next-early" title={t.early.hint} className="inline-flex items-center gap-1 text-xs font-medium text-nw-blue underline-offset-2 hover:underline max-md:min-h-11">{early.resume ? t.early.resume : t.early.start}<Icon name="arrow-right" size={12} /></Link>
          {due}
        </span>
      )
      : meetingIsNext
        ? (
          <span className="grid justify-items-start gap-0.5">
            <MeetingMenu m={m} s={s} year={year} trigger={<button type="button" data-testid="next-meeting" className={`${stepBtn} cursor-pointer`}>{next}<Icon name="chevron-down" size={14} /></button>} />
            {due}
          </span>
        )
        : (
          <span className="grid justify-items-start gap-0.5">
            <span className={step === 'done' ? 'text-ok' : 'text-ink'}>{next}</span>
            {/* Beurteilung liegt vor, die Selbstreflexion wurde aber nur begonnen: dazusagen, damit „erledigt“ und „Begonnen“ zusammenpassen */}
            {step === 'done' && s.selfDigital && !isSelfSubmitted(s.selfDigital) && <span className="text-xs text-ink-60" data-testid="next-self-draft">{t.next.doneSelfDraft}</span>}
            {due}
          </span>
        )
  // Selbstreflexion: die digitale Fassung lässt sich lesen (ein Entwurf bleibt verborgen, bis der Mitarbeiter abschickt).
  // N4: dieselbe Regel wie Leser, Akte und Suche (selfReadable): HR liest auch den Zwischenstand, ohne den Hinweis.
  const selfCell: ReactNode = s.selfDigital && selfReadable(s.selfDigital, isHr)
    ? <Link href={`/team/selbst?m=${encodeURIComponent(m.id)}&jahr=${year}`} aria-label={`${t.cols.self}: ${m.name || ''}${isSelfSubmitted(s.selfDigital) ? '' : ` – ${t.state.selfDraft}, ${t.state.selfDraftSr}`} – ${t.act.read}`} className={linkCls}><DocChip doc={s.selfDigital} done={t.state.selfDone} t={t} isSelf /><Act label={t.act.read} /></Link>
    : <span title={s.selfDigital ? t.selfDraftHidden : undefined}><DocChip doc={s.self} done={t.state.selfDone} t={t} isSelf /></span>
  return { name, self: selfCell, review, meeting: meetingCell, goals: goalsCell, next: nextEl, actions: <RowActions m={m} s={s} year={year} docs={docs} /> }
}

export function TeamScreen() {
  const all = useTexts()
  const t = all.team
  const { user, roles } = useAuth()
  const isHr = roles.includes('hr')
  const { members, appraisals, loading, error } = useTeam(user?.uid, user?.email)
  // Jahr und Filter stehen in der Adresse (U02: optionale Parameter jahr und filter, Standardwerte stehen nicht drin).
  // Die Suche bleibt bewusst nur im Arbeitsspeicher: keine Namen in Verlauf, geteilten Links oder Server-Logs.
  const params = useSearchParams()
  const [query, setQuery] = useState('')
  // Sortierung (U09), nur im Arbeitsspeicher: Start ist die bisherige Reihenfolge (Name aufsteigend, wie useTeam liefert)
  const [sort, setSort] = useState<TeamSort>({ by: 'name', dir: 'asc' })
  // Handy (U17): Kacheln aufgeklappt? Nur im Arbeitsspeicher, beim nächsten Öffnen wieder zu
  const [statsOpen, setStatsOpen] = useState(false)
  const tableRef = useRef<HTMLTableElement>(null)
  const cardsRef = useRef<HTMLUListElement>(null)
  const filterRef = useRef<HTMLDivElement>(null)
  // Hervorhebung der zuletzt geöffneten Person: erst hinterlegt (on), dann läuft die Farbe aus, danach nichts mehr
  const [flash, setFlash] = useState<{ id: string; on: boolean } | null>(null)
  const years = reviewYears(appraisals)
  const current = currentCycleYear()
  // Geprüft wie vorher die Auswahl: ein Jahr ohne Unterlagen oder ein unbekannter Filter zeigt die Standardansicht
  const { jahr: year, filter } = readTeamView(params, years, current)
  const nextYear = String(Number(year) + 1)
  const rows = members.map((m) => ({ m, s: memberStatus(m, year, appraisals) }))
  const stats = teamStats(rows.map((r) => r.s))
  const pct = (n: number) => (stats.total > 0 ? Math.round((n / stats.total) * 100) : 0)

  // Zurück aus einem Bogen, der Akte oder dem Zwischenstand: Die zuletzt geöffnete Person steht wieder im Blick. Jede Person
  // steht zweimal im DOM (Tabelle und Karte), data-member gibt es auch in anderen Ansichten: Gesucht wird nur in diesen
  // beiden Containern, genommen wird das sichtbare Element. Ohne gemerkte Person, oder wenn sie nicht in der Liste
  // steht, bleibt alles wie bisher (die gemerkte Person ist trotzdem vergessen).
  useEffect(() => {
    if (loading || error) return
    const id = takeRememberedMember()
    if (!id) return
    const el = [tableRef.current, cardsRef.current]
      .flatMap((box) => (box ? Array.from(box.querySelectorAll<HTMLElement>('[data-member]')) : []))
      .find((n) => n.getAttribute('data-member') === id && n.getClientRects().length > 0)
    if (!el) return
    // Gerollt wird nur, wenn die Person nicht ganz zu sehen ist (oben zählt die feste Kopfzeile am Handy mit). „center“
    // hält die Karte auch von der unteren Leiste frei; ruhig nur, wenn das Gerät Bewegung erlaubt.
    const box = el.getBoundingClientRect()
    const head = document.querySelector('[data-tour="head"]')?.getBoundingClientRect().bottom ?? 0
    if (box.top < head || box.bottom > window.innerHeight) el.scrollIntoView({ block: 'center', behavior: motionAllowed() ? 'smooth' : 'auto' })
    // Fokus auf den Namen (ohne Namen auf den Aktionen-Knopf der Zeile), aber nur, wenn noch nichts anderes den Fokus hat:
    // Suche (Strg K) oder Rundgang behalten ihn. preventScroll, damit der Fokus das ruhige Rollen nicht stört.
    // Die Gesprächs-Menüs der Zeile (U11) sind ausgenommen, gemeint bleibt der Aktionen-Knopf.
    const target = el.querySelector<HTMLElement>('[data-testid="person-link"]') ?? el.querySelector<HTMLElement>(`[aria-haspopup="menu"]:not([data-testid="${MEETING_TRIGGER}"]):not([data-testid="next-meeting"])`)
    const active = document.activeElement
    if (target && (!active || active === document.body || active.id === 'nw-main')) target.focus({ preventScroll: true })
    // Hervorhebung beginnen. Bewusst ohne Aufräumen: Der Doppellauf im StrictMode würde den Start sonst verwerfen (die
    // Person ist da schon vergessen); nach dem Abbau bleibt setState wirkungslos. Halten und Auslaufen räumt der Effekt darunter auf.
    window.setTimeout(() => setFlash({ id, on: true }), 0)
  }, [loading, error])
  useEffect(() => {
    if (!flash) return
    const timer = window.setTimeout(() => setFlash(flash.on ? { id: flash.id, on: false } : null), flash.on ? FLASH_HOLD : FLASH_FADE)
    return () => window.clearTimeout(timer)
  }, [flash])

  // Rückweg (U02): die Query so, wie sie in der Adresse steht (nur bereinigt, nicht gegen die geladenen Jahre geprüft),
  // je Konto merken. Bögen und Wegweiser führen damit hierher zurück. Die Adresse selbst wird hier nie geschrieben:
  // Während des Ladens kennt die Liste nur das laufende Jahr, ein ?jahr=2025 ginge sonst verloren.
  const uid = user?.uid || ''
  const rawView = teamViewQuery({ jahr: params.get('jahr'), filter: params.get('filter') }, current)
  useEffect(() => { rememberTeamView(uid, rawView) }, [uid, rawView])
  // Jahr oder Filter wählen: nur aus der Bedienung heraus, ersetzt den Eintrag im Verlauf (kein neuer Schritt für
  // Browser-Zurück). Next gleicht useSearchParams damit ohne Navigation ab: nichts wird neu geladen, der Fokus bleibt.
  const showView = (next: Partial<TeamView>) => {
    const q = teamViewQuery({ jahr: year, filter, ...next }, current)
    window.history.replaceState(null, '', q ? `/team?${q}` : '/team')
  }

  const meta = loading ? undefined : (
    <>
      <span>{t.count(members.length)}</span>
      <span aria-hidden>·</span>
      <span>{t.yearOf(year)}</span>
      {members.length > 0 && (
        <>
          <span aria-hidden>·</span>
          <span className="inline-flex items-center gap-2">
            <span role="progressbar" aria-label={t.progress} aria-valuenow={stats.progress} aria-valuemin={0} aria-valuemax={100} className="inline-block h-1.5 w-24 overflow-hidden rounded-full bg-nw-blue-12">
              <span className="block h-full rounded-full bg-nw-green transition-[width] duration-300" style={{ width: `${stats.progress}%` }} />
            </span>
            <span className="font-medium tnum text-ink" data-testid="team-progress">{stats.progress} %</span>
          </span>
        </>
      )}
    </>
  )

  let body
  if (error) body = <Pane><EmptyState icon="alert-triangle" title={<span className="font-semibold text-ink">{t.errorTitle}</span>} hint={t.errorHint} /></Pane>
  else if (loading) body = <div aria-busy="true" className="space-y-3"><Skeleton className="h-20 w-full" /><Skeleton className="h-56 w-full" /></div>
  else if (members.length === 0) body = <Pane><EmptyState icon="users" title={<span className="font-semibold text-ink">{t.emptyTitle}</span>} hint={t.emptyHint} action={<AddMember />} /></Pane>
  else {
    const q = query.trim().toLowerCase()
    // Nach Filter und Suche sortiert, vor den Zellen: Tabelle und Karten stehen in derselben Reihenfolge
    const shown = sortTeamRows(rows.filter((r) => (filter === 'all' || filterOf(r.s) === filter) && (!q || `${r.m.name || ''} ${r.m.position || ''}`.toLowerCase().includes(q))), sort)
    const count = (k: TeamFilter) => (k === 'all' ? rows.length : rows.filter((r) => filterOf(r.s) === k).length)
    const cells = shown.map((r) => ({ id: r.m.id, ...rowCells({ ...r, year, t, shareLabel: all.teamActions.sharedChip, docs: appraisals.filter((a) => a.employeeId === r.m.id), isHr }) }))
    // Erster Klick auf eine andere Spalte sortiert aufsteigend (beim nächsten Schritt: frühester offener zuerst), danach Wechsel
    const toggleSort = (by: TeamSort['by']) => setSort({ by, dir: sort.by === by && sort.dir === 'asc' ? 'desc' : 'asc' })
    // Leere Auswahl zurücksetzen. Der Knopf verschwindet danach (U05): Fokus ins Suchfeld, ohne Suchfeld (kleines Team) auf „Alle“
    const resetFilter = () => {
      showView({ filter: 'all' }); setQuery('')
      ;(document.getElementById('team-search') ?? filterRef.current?.querySelector<HTMLElement>('button'))?.focus()
    }
    body = (
      <>
        <div className="mb-5" data-testid="team-stats">
          {/* Handy (U17): dieselben Zahlen als eine Zeile, die Kacheln klappen per Knopf auf. Sichtbarkeit nur per CSS;
              ab Tablet gibt es die Zeile nicht und die Kacheln stehen wie bisher. Der Knopf steht neben der Liste, nicht
              darin (in einer Definitionsliste sind nur Begriffe und Werte erlaubt). */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 md:hidden">
            <dl className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-60" data-testid="team-stats-line">
              {([
                [t.stats.short.selfs, `${stats.selfsDone} ${t.stats.of(stats.total)}`],
                [t.stats.short.reviews, `${stats.reviewsDone} ${t.stats.of(stats.total)}`],
                [t.stats.short.goals(nextYear), `${stats.goalsDone} ${t.stats.of(stats.total)}`],
                [t.stats.avg, stats.avgGps === null ? '–' : fmtGps(stats.avgGps)],
              ] as const).map(([label, value]) => (
                <div key={label} className="whitespace-nowrap"><dt className="inline">{label}</dt> <dd className="inline font-medium tnum text-ink">{value}</dd></div>
              ))}
            </dl>
            <button type="button" data-testid="team-stats-toggle" aria-expanded={statsOpen} aria-controls="team-stats-cards" onClick={() => setStatsOpen(!statsOpen)}
              className="inline-flex min-h-9 items-center gap-1 text-sm font-medium text-nw-blue max-sm:min-h-11"><Icon name={statsOpen ? 'chevron-up' : 'chevron-down'} size={14} />{statsOpen ? t.stats.less : t.stats.more}</button>
          </div>
          <div id="team-stats-cards" className={`${statsOpen ? 'mt-3 grid md:mt-0' : 'hidden md:grid'} grid-cols-2 gap-3 lg:grid-cols-4`}>
            <StatCard icon="send" progress={pct(stats.selfsDone)} label={t.stats.selfs} value={stats.selfsDone} unit={t.stats.of(stats.total)} />
            <StatCard icon="check-circle" progress={pct(stats.reviewsDone)} label={t.stats.reviews} value={stats.reviewsDone} unit={t.stats.of(stats.total)} />
            <StatCard icon="file-text" progress={pct(stats.goalsDone)} label={t.stats.goals(nextYear)} value={stats.goalsDone} unit={t.stats.of(stats.total)} />
            <StatCard icon="sparkles" label={t.stats.avg} value={stats.avgGps === null ? '–' : fmtGps(stats.avgGps)} />
          </div>
        </div>

        <div ref={filterRef} className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2" data-testid="team-filter">
          <div className="max-w-full overflow-x-auto"><Segmented className="[&>button]:whitespace-nowrap" ariaLabel={t.filter.label} value={filter} onChange={(f) => showView({ filter: f })} options={TEAM_FILTERS.map((k) => ({ value: k, label: t.filter[k](count(k)) }))} /></div>
          {rows.length >= SEARCH_FROM && <SearchField id="team-search" className="min-w-[200px] flex-1 sm:max-w-xs" value={query} onChange={setQuery} placeholder={t.filter.search} ariaLabel={t.filter.search} />}
          {/* Trefferzahl (U05) nur bei aktiver Suche; das Segment nennt seine Zahl selbst. Die Live-Region steht mit dem Suchfeld da (U24) */}
          {rows.length >= SEARCH_FROM && <ShownCount on={!!q} n={shown.length} all={rows.length} />}
        </div>

        <p className="mb-2 flex items-center gap-1.5 text-xs text-ink-60" data-testid="team-hint"><Icon name="info" size={14} className="shrink-0" /><span>{t.clickHint} <span className="hidden md:inline">{t.clickHintWide}</span><span className="md:hidden">{t.clickHintCards}</span> {t.clickHintName}</span></p>

        {cells.length === 0 && <Pane><div data-testid="team-none"><EmptyState icon="search" title={<span className="font-semibold text-ink">{t.filter.none}</span>} action={<Button onClick={resetFilter}>{t.filter.reset}</Button>} /></div></Pane>}

        {/* Ab Tablet: Tabelle */}
        <Pane className={cells.length === 0 ? 'hidden' : 'hidden md:block'}>
          <TableScroll pinFirst>
            <table ref={tableRef} className="w-full text-sm" data-testid="team-table">
              <caption className="sr-only">{t.caption(year)}</caption>
              <thead>
                <tr className="border-b border-line text-left text-xs text-ink-60">
                  <SortHeader label={t.cols.name} hint={t.sortBy(t.cols.name)} active={sort.by === 'name'} dir={sort.dir} onSort={() => toggleSort('name')} className="w-[22%] px-4 py-2.5 font-medium" />
                  <th scope="col" className="px-3 py-2.5 font-medium">{t.cols.self}</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">{t.cols.review}</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">{t.cols.meeting}</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">{t.cols.goals(nextYear)}</th>
                  <SortHeader label={t.cols.next} hint={t.sortBy(t.cols.next)} active={sort.by === 'next'} dir={sort.dir} onSort={() => toggleSort('next')} className="px-4 py-2.5 font-medium" />
                  <th scope="col" className="w-10 px-2 py-2.5"><span className="sr-only">{t.cols.actions}</span></th>
                </tr>
              </thead>
              <tbody>
                {cells.map((c) => (
                  <tr key={c.id} data-member={c.id} data-row-hover onClickCapture={rememberOnLink(c.id)}
                    className={`border-b border-line transition-colors last:border-0 hover:bg-nw-blue-06/60 has-[[aria-expanded=true]]:bg-nw-blue-06 ${flash?.id === c.id ? `duration-300 motion-reduce:transition-none${flash.on ? ' bg-nw-blue-06' : ''}` : 'duration-150'}`}>
                    <th scope="row" className="px-4 py-3 text-left align-top font-normal">{c.name}</th>
                    <td className="px-3 py-3 align-top" data-col="self">{c.self}</td>
                    <td className="px-3 py-3 align-top" data-col="review">{c.review}</td>
                    <td className="px-3 py-3 align-top" data-col="meeting">{c.meeting}</td>
                    <td className="px-3 py-3 align-top" data-col="goals">{c.goals}</td>
                    <td className="px-4 py-3 align-top" data-col="next">{c.next}</td>
                    <td className="px-2 py-2 align-top" data-col="actions">{c.actions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        </Pane>

        {/* Handy: eine Karte je Mitarbeiter */}
        <ul ref={cardsRef} className="space-y-3 md:hidden" data-testid="team-cards">
          {cells.map((c) => (
            <li key={c.id} data-member={c.id} onClickCapture={rememberOnLink(c.id)}
              className={`rounded-card border border-line px-4 py-3.5 shadow-card has-[[aria-expanded=true]]:bg-nw-blue-06 ${flash?.id === c.id ? `transition-colors duration-300 motion-reduce:transition-none ${flash.on ? 'bg-nw-blue-06' : 'bg-white'}` : 'bg-white'}`}>
              {/* U29: Der Name ist hier eine 44 px hohe Tippfläche; „Aktionen“ steht mittig auf seiner Höhe (unter sm ist der
                  Knopf selbst 44 px hoch, darüber 28 px und rückt deshalb 8 px nach unten), damit die Kopfzeile nicht springt */}
              <div className="flex items-start justify-between gap-2"><div className="min-w-0 text-sm">{c.name}</div><div className="-mr-2 shrink-0 sm:mt-2">{c.actions}</div></div>
              <dl className="mt-3 space-y-2 text-sm">
                {([[t.cols.self, c.self], [t.cols.review, c.review], [t.cols.meeting, c.meeting], [t.cols.goals(nextYear), c.goals]] as const).map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between gap-3"><dt className="text-ink-60">{label}</dt><dd>{value}</dd></div>
                ))}
                <div className="flex items-baseline justify-between gap-3 border-t border-line pt-2"><dt className="text-ink-60">{t.cols.next}</dt><dd className="text-right font-medium">{c.next}</dd></div>
              </dl>
            </li>
          ))}
        </ul>

      </>
    )
  }

  return (
    <>
      <PageHeader title={t.title} meta={meta} />
      {/* Geschäftsjahr: groß und oben, damit immer klar ist, welches Jahr die Übersicht zeigt */}
      {!loading && !error && members.length > 0 && <YearBar years={years} value={year} current={current} onChange={(y) => showView({ jahr: years.includes(y) ? y : current })} hint={all.yearBar.team(year, String(Number(year) + 1))} />}
      {!loading && !error && members.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-end gap-2" data-testid="team-tools">
          <Link href="/team/kalibrierung" className={linkButton()}>{all.cal.open}</Link>
          <BulkInvite people={inviteCandidates(rows)} />
          <AddMember existing={members} />
        </div>
      )}
      {body}
    </>
  )
}
