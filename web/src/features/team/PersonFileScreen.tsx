'use client'
import type { ReactNode } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { managerHistory } from '@/domain/memberActions'
import { personFile, type FileYear } from '@/domain/personFile'
import { currentCycleYear } from '@/domain/placement'
import type { CellState } from '@/domain/teamView'
import { gpsText } from '@/domain/gpsText'
import { locale, useTexts } from '@/i18n'
import { Chip, Tag, type Tone } from '@/ui/components/Badge'
import { EmptyState, PageHeader, Pane, PaneHeader, Skeleton } from '@/ui/components/Layout'
import { useMemberFile } from './useMemberFile'
import { useTeamHref } from '@/state/teamNav'

// Akte je Person: alles zu einem Mitarbeiter auf einer Seite, Jahr für Jahr. Nur lesen; jede Zeile führt in den Bogen.
const TONE: Record<CellState, Tone> = { open: 'neutral', draft: 'warn', done: 'ok', pdf: 'ok' }
const LIGHT = { green: 'ok', amber: 'warn', red: 'danger' } as const
const linkCls = 'font-medium text-nw-blue underline-offset-2 hover:underline'

export function PersonFileScreen() {
  const all = useTexts()
  const t = all.file
  const m = useSearchParams().get('m') || ''
  const load = useMemberFile(m)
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
  const state = (s: CellState, done: string) => <Chip tone={TONE[s]} icon={s === 'done' || s === 'pdf' ? 'check' : undefined}>{s === 'done' ? done : s === 'pdf' ? all.team.state.pdf : s === 'draft' ? all.team.state.draft : all.team.state.open}</Chip>
  const form = (kind: 'ziele' | 'beurteilung', year: string, docId?: string) => `/team/${kind}?m=${id}&jahr=${year}${docId ? `&id=${encodeURIComponent(docId)}` : ''}`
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
              {s.goalsForReview && !s.goalsForReview.isPdfUpload && <Link href={form('ziele', y.year, s.goalsForReview.id)} className={linkCls}>{t.open}</Link>}
              {y.goals.length > 0 && (
                <ul className="mt-1.5 space-y-1">
                  {y.goals.map((g) => <li key={g.id} className="flex flex-wrap items-center gap-2"><span className="whitespace-pre-line break-words text-ink">{g.name}</span><span className="tnum">{g.weight} %</span>{g.last && <Chip tone={LIGHT[g.last.light]}>{all.progress.lights[g.last.light]}</Chip>}{g.pct !== null && <span className="tnum">{all.progress.pct(g.pct)}</span>}</li>)}
                </ul>
              )}
              {s.goalsForReview && <p className="mt-1.5"><Link href={`/team/zwischenstand?m=${id}`} className={linkCls}>{all.progress.open}</Link></p>}
            </Row>
            <Row label={all.team.cols.self} chip={state(y.self, all.team.state.selfDone)} testid="file-self">
              {s.selfDigital && <Link href={`/team/selbst?m=${id}&jahr=${y.year}`} className={linkCls}>{t.open}</Link>}
              {s.self && <span className="ml-2">{day(s.self.submittedAt || s.self.updatedAt || s.self.createdAt)}</span>}
            </Row>
            <Row label={all.team.cols.review} chip={state(y.review, all.team.state.reviewDone)} testid="file-review">
              {s.reviewPdf && !s.reviewDigital ? null : <Link href={form('beurteilung', y.year, s.reviewDigital?.id)} className={linkCls}>{s.reviewDigital ? t.open : t.start}</Link>}
              <ul className="mt-1.5 space-y-0.5">
                {s.meetingDone && <li>{t.meeting(day(s.meetingDoneAt))}</li>}
                {y.shared && <li>{t.shared}{y.acknowledgedAt ? ' · ' + t.acknowledged(day(y.acknowledgedAt)) : ''}</li>}
                {y.followUpsDue > 0 && <li><Link href={`/team/zwischenstand?m=${id}`} className={linkCls}>{all.progress.followUps(y.followUpsDue)}</Link></li>}
              </ul>
            </Row>
            <Row label={t.rows.goals(y.nextYear)} chip={state(y.goalsNext, all.team.state.goalsDone)} testid="file-goals-next">
              {s.goalsPdf && !s.goalsDigital ? null : <Link href={form('ziele', y.nextYear, s.goalsDigital?.id)} className={linkCls}>{s.goalsDigital ? t.open : t.start}</Link>}
              {s.goalMeetingDone && <span className="ml-2">{t.goalMeeting(day(s.goalMeetingDoneAt))}</span>}
            </Row>
          </div>
        </div>
      </Pane>
    )
  }

  return (
    <>
      <PageHeader title={String(member.name || t.title)} meta={<>{member.position ? <span>{String(member.position)}</span> : null}{member.email ? <><span aria-hidden>·</span><span>{String(member.email)}</span></> : null}</>} />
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
