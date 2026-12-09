'use client'
import type { ReactNode } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { managerHistory } from '@/domain/memberActions'
import { fileActor, personFile, type FileYear } from '@/domain/personFile'
import { currentCycleYear, memberStatus } from '@/domain/placement'
import { formHref, nextTarget, type CellState } from '@/domain/teamView'
import { shownDue } from '@/domain/hrView'
import { managesMember } from '@/domain/roles'
import { isSelfSubmitted, selfReadable } from '@/domain/selfDoc'
import { gpsText } from '@/domain/gpsText'
import { locale, useTexts } from '@/i18n'
import { useAuth } from '@/features/auth/auth'
import { DueNote } from '@/features/common/DueNote'
import { Initials } from '@/ui/components/Avatar'
import { Chip, Tag, type Tone } from '@/ui/components/Badge'
import { linkButton } from '@/ui/components/Button'
import { Icon } from '@/ui/components/Icon'
import { EmptyState, PageHeader, Pane, PaneHeader, Sep, Skeleton } from '@/ui/components/Layout'
import { useMemberFile } from './useMemberFile'
import { RowActions } from './TeamActions'
import { useTeamHref } from '@/state/teamNav'
import { goalsBackfillEntry } from '@/domain/goalsBackfill'
import { zieleNachtragOn } from '@/data/goalsBackfillFlag'
import { isReadOnly } from '@/data/write'

// Akte je Person: alles zu einem Mitarbeiter auf einer Seite, Jahr für Jahr. Jede Zeile führt in den Bogen. Geschrieben
// wird nur über die „Aktionen“ im Kopf (U21), dieselben wie in der Team-Liste.
const TONE: Record<CellState, Tone> = { open: 'neutral', draft: 'warn', done: 'ok', pdf: 'ok' }
const LIGHT = { green: 'ok', amber: 'warn', red: 'danger' } as const
const linkCls = 'font-medium text-nw-blue underline-offset-2 hover:underline'
// U29: Links in den Jahreszeilen („Öffnen“, „Beginnen“, Zwischenstand) sind am Handy (unter sm, wie die Knöpfe) eine
// Tippfläche von mindestens 44 px Höhe; am Rechner bleiben sie einfache Textlinks wie bisher
const rowLinkCls = `${linkCls} max-sm:inline-flex max-sm:min-h-11 max-sm:items-center`

export function PersonFileScreen() {
  const all = useTexts()
  const t = all.file
  const m = useSearchParams().get('m') || ''
  const load = useMemberFile(m)
  const { user, roles } = useAuth()
  const isHr = roles.includes('hr')
  const router = useRouter()
  // Zurück in die Team-Liste mit dem zuletzt gewählten Jahr und Filter (U02)
  const teamHref = useTeamHref()
  if (load.status === 'loading') return <div aria-busy="true"><Skeleton className="h-64 w-full" /></div>
  if (load.status !== 'ready') return <Pane><div role="alert" data-testid="file-blocked"><EmptyState icon={load.status === 'denied' ? 'lock' : 'alert-triangle'} title={<span className="font-semibold text-ink">{load.status === 'denied' ? all.progress.denied : load.status === 'missing' ? all.progress.missing : all.progress.error}</span>} action={<Link href={teamHref} className={`text-sm ${linkCls}`}>{all.progress.toTeam}</Link>} /></div></Pane>

  const { member, docs } = load
  const id = encodeURIComponent(member.id)
  const years = personFile(member, docs)
  const cur = currentCycleYear()
  const history = managerHistory(member).slice().reverse()
  // Name der Führungskraft: aus der jüngsten Unterlage, die sie selbst angelegt hat (die Adresse steht dahinter)
  const ownerName = docs.filter((d) => !!member.userId && d.managerId === member.userId).sort((x, y) => String(y.updatedAt || y.createdAt || '').localeCompare(String(x.updatedAt || x.createdAt || '')))
    .map((d) => String(((d.formData || {}) as Record<string, unknown>).manager || d.managerName || '').trim()).find(Boolean) || ''
  const sharedWith = (Array.isArray(member.sharedWith) ? (member.sharedWith as unknown[]) : []).map(String).filter(Boolean)
  const day = (raw: unknown) => { const d = new Date(String(raw || '')); return isNaN(d.getTime()) ? '' : d.toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) }
  // Selbstreflexion (U26): ein Entwurf des Mitarbeiters heißt „Begonnen“ wie in der Team-Liste, Vorleser hören „noch nicht abgeschickt“
  const state = (s: CellState, done: string, isSelf = false) => <Chip tone={TONE[s]} icon={s === 'done' || s === 'pdf' ? 'check' : undefined}>{s === 'done' ? done : s === 'pdf' ? all.team.state.pdf : s === 'draft' ? (isSelf ? all.team.state.selfDraft : all.team.state.draft) : all.team.state.open}{isSelf && s === 'draft' && <span className="sr-only">, {all.team.state.selfDraftSr}</span>}</Chip>
  const form = (kind: 'ziele' | 'beurteilung', year: string, docId?: string) => formHref(kind, member.id, year, docId)
  // Ziele-Nachtrag Z3: Einstieg „Nachträglich anlegen“ in der Zeile „Zielvereinbarung Y“ (nur HR, nur mit Schalter, nicht in
  // der Leseprobe, Jahr bis zum laufenden, ohne digitale Zielvereinbarung; ein PDF verhindert ihn nicht). Er führt in den
  // Bogen ohne Kennung, der vor dem Anlegen den Server fragt (Z2) und der Führungskraft gehört (Z1). von=akte merkt den
  // Ausgangspunkt für den Rücksprung (Z4). „Öffnen“ und „Beginnen“ bleiben, wie sie sind.
  const backfillOn = zieleNachtragOn(), readOnly = isReadOnly()
  const backfill = (y: FileYear) => goalsBackfillEntry({ on: backfillOn, isHr, readOnly, year: y.year, current: cur, digital: y.status.goalsForReview })
  // Kopf (U06, nur lesend): Stand des laufenden Jahres mit dem nächsten Schritt, dieselbe Regel und dieselben Ziele wie in
  // der Team-Liste (nextTarget). Der Knopf erscheint nur, wenn das Konto die Person selbst führt (eigenes Team oder mit
  // mir geteilt); HR sieht in fremden Teams nur den Stand. Die Links in den Jahres-Zeilen bleiben, wie sie sind.
  const curStatus = years.find((y) => y.year === cur)?.status ?? memberStatus(member, cur, docs)
  const target = nextTarget(member.id, cur, curStatus)
  const step = target.step
  const stepText = step === 'goalsStart' ? all.team.next.goalsStart(String(Number(cur) + 1)) : all.team.next[step]
  const leads = !!user && managesMember(member, user, false)
  const selfDraft = step === 'done' && !!curStatus.selfDigital && !isSelfSubmitted(curStatus.selfDigital)
  // Frist wie in der Team-Liste (DueNote); der Trennpunkt davor nur, wenn es eine Fristzeile gibt
  const hasDue = !!shownDue(step, cur, new Date(), curStatus.scheduledAt)
  const headAction = !leads ? null
    : target.href ? <Link href={target.href} data-testid="file-next-step" className={`${linkButton('primary')} max-sm:w-full`}>{stepText}<Icon name="arrow-right" size={16} /></Link>
    : target.early ? <Link href={target.early.href} data-testid="file-next-early" title={all.team.early.hint} className={`${linkButton('secondary')} max-sm:w-full`}>{target.early.resume ? all.team.early.resume : all.team.early.start}<Icon name="arrow-right" size={16} /></Link>
    : null
  // Aktionen im Kopf (U21): dieselben wie in der Team-Liste, mit denselben Rechten. Nur wer die Person selbst führt
  // (eigenes Team oder mit mir geteilt, Eigentum geht vor); HR in fremden Teams sieht kein Menü. Das Jahr ist immer das
  // laufende (wie die Team-Liste ohne eigene Wahl), frühere Jahre bleiben hier nur lesbar. Nach einer Änderung lädt die
  // Akte still neu; nach „Entfernen“ oder „Teilen mit mir beenden“ geht es zurück in die Team-Liste.
  const actor = fileActor(member, user)
  const changed = (kind?: 'removed' | 'left') => { if (kind) router.replace(teamHref); else load.reload() }
  const menu = actor ? <div className="max-sm:ml-auto"><RowActions m={{ ...member, shared: load.shared }} s={curStatus} year={cur} docs={docs} inFile onChanged={changed} /></div> : null
  const headActions = headAction || menu ? <>{headAction}{menu}</> : null
  const Row = ({ label, chip, children, testid }: { label: string; chip: ReactNode; children?: ReactNode; testid: string }) => (
    <div role="listitem" data-testid={testid} className="grid gap-x-4 gap-y-1 border-b border-line px-4 py-3 last:border-0 sm:grid-cols-[220px_140px_minmax(0,1fr)] sm:items-baseline">
      <span className="text-sm font-medium text-ink">{label}</span><span>{chip}</span><div className="min-w-0 text-sm text-ink-60">{children}</div>
    </div>
  )
  const yearPane = (y: FileYear) => {
    const s = y.status
    return (
      <Pane as="section" className="mb-4" key={y.year}>
        <div data-testid={`file-year-${y.year}`}>
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
            <h2 className="text-base font-semibold text-nw-blue">{t.year(y.year)}</h2>
            {y.year === cur && <Tag tone="brand">{all.me.current}</Tag>}
            {y.gps !== null && <span className="ml-auto text-sm text-ink-60">GPS <span className="font-semibold tnum text-ink" data-testid="file-gps">{gpsText(y.gps, locale())}</span></span>}
          </div>
          <div role="list">
            <Row label={t.rows.goals(y.year)} chip={state(y.goalsThis, all.team.state.goalsDone)} testid="file-goals">
              {s.goalsForReview && !s.goalsForReview.isPdfUpload && <Link href={form('ziele', y.year, s.goalsForReview.id)} className={rowLinkCls}>{t.open}</Link>}
              {backfill(y) && <Link href={`${form('ziele', y.year)}&von=akte`} data-testid="file-goals-backfill" className={rowLinkCls}>{t.backfill}</Link>}
              {y.goals.length > 0 && (
                <ul className="mt-1.5 space-y-1">
                  {y.goals.map((g) => <li key={g.id} className="flex flex-wrap items-center gap-2"><span className="whitespace-pre-line break-words text-ink">{g.name}</span><span className="tnum">{g.weight} %</span>{g.last && <Chip tone={LIGHT[g.last.light]}>{all.progress.lights[g.last.light]}</Chip>}{g.pct !== null && <span className="tnum">{all.progress.pct(g.pct)}</span>}</li>)}
                </ul>
              )}
              {s.goalsForReview && <p className="mt-1.5"><Link href={`/team/zwischenstand?m=${id}`} className={rowLinkCls}>{all.progress.open}</Link></p>}
            </Row>
            <Row label={all.team.cols.self} chip={state(y.self, all.team.state.selfDone, true)} testid="file-self">
              {/* U30: „Öffnen“ nur, wenn der Leser den Inhalt zeigt (abgeschickt, oder HR); sonst endete der Link in der Sperre */}
              {selfReadable(s.selfDigital, isHr) && <Link href={`/team/selbst?m=${id}&jahr=${y.year}`} className={rowLinkCls}>{t.open}</Link>}
              {/* N4: Fehlt „Öffnen“, steht das Datum bündig wie die Zeilen darüber und darunter */}
              {s.self && <span className={selfReadable(s.selfDigital, isHr) ? 'ml-2' : undefined}>{day(s.self.submittedAt || s.self.updatedAt || s.self.createdAt)}</span>}
            </Row>
            <Row label={all.team.cols.review} chip={state(y.review, all.team.state.reviewDone)} testid="file-review">
              {s.reviewPdf && !s.reviewDigital ? null : <Link href={form('beurteilung', y.year, s.reviewDigital?.id)} className={rowLinkCls}>{s.reviewDigital ? t.open : t.start}</Link>}
              <ul className="mt-1.5 space-y-0.5">
                {s.meetingDone && <li>{t.meeting(day(s.meetingDoneAt))}</li>}
                {/* Geplanter Termin im laufenden Jahr (U21), wie die Plakette in der Team-Liste */}
                {y.year === cur && !s.meetingDone && s.scheduledAt && <li>{all.team.state.planned(day(s.scheduledAt))}</li>}
                {y.shared && <li>{t.shared}{y.acknowledgedAt ? ' · ' + t.acknowledged(day(y.acknowledgedAt)) : ''}</li>}
                {y.followUpsDue > 0 && <li><Link href={`/team/zwischenstand?m=${id}`} className={rowLinkCls}>{all.progress.followUps(y.followUpsDue)}</Link></li>}
              </ul>
            </Row>
            <Row label={t.rows.goals(y.nextYear)} chip={state(y.goalsNext, all.team.state.goalsDone)} testid="file-goals-next">
              {s.goalsPdf && !s.goalsDigital ? null : <Link href={form('ziele', y.nextYear, s.goalsDigital?.id)} className={rowLinkCls}>{s.goalsDigital ? t.open : t.start}</Link>}
              {s.goalMeetingDone && <span className="ml-2">{t.goalMeeting(day(s.goalMeetingDoneAt))}</span>}
            </Row>
          </div>
        </div>
      </Pane>
    )
  }

  return (
    <>
      <PageHeader title={String(member.name || t.title)} leading={member.name ? <Initials name={String(member.name)} /> : undefined} actions={headActions}
        meta={<>
          {member.position ? <span>{String(member.position)}</span> : null}{member.email ? <><span aria-hidden>·</span><span>{String(member.email)}</span></> : null}
          {member.position || member.email ? <Sep /> : null}
          <span data-testid="file-next">{t.nextLabel(cur)}: <span className={step === 'done' ? 'text-ok' : 'text-ink'}>{stepText}</span></span>
          {selfDraft && <><Sep /><span data-testid="file-next-self-draft">{all.team.next.doneSelfDraft}</span></>}
          {hasDue && <><Sep /><DueNote step={step} year={cur} scheduledAt={curStatus.scheduledAt} /></>}
        </>} />
      <Pane className="mb-5">
        <PaneHeader title={t.lineTitle} />
        <dl className="grid gap-x-6 gap-y-2 p-4 text-sm sm:grid-cols-[160px_minmax(0,1fr)]" data-testid="file-line">
          <dt className="text-ink-60">{t.manager}</dt><dd className="text-ink">{ownerName ? <><span className="font-medium">{ownerName}</span>{member.ownerEmail ? <span className="text-ink-60"> · {String(member.ownerEmail)}</span> : null}</> : String(member.ownerEmail || '–')}</dd>
          {sharedWith.length > 0 && <><dt className="text-ink-60">{t.sharedWith}</dt><dd className="text-ink">{sharedWith.join(', ')}</dd></>}
          {history.length > 0 && (
            <><dt className="text-ink-60">{t.history}</dt>
              <dd><ol className="space-y-1">{history.map((h, i) => <li key={i} className="text-ink"><span className="tnum text-ink-60">{day(h.at)}</span> {t.change(h.fromName || h.fromEmail, h.toName || h.toEmail)}{h.reason ? <span className="text-ink-60"> · {h.reason}</span> : null}</li>)}</ol></dd></>
          )}
        </dl>
      </Pane>
      {years.map(yearPane)}
    </>
  )
}
