'use client'
import { useState } from 'react'
import { claimPending, pendingName, usePendingSelf } from '@/data/pending'
import { Button, linkButton } from '@/ui/components/Button'
import { useUiStore } from '@/state/uiStore'
import Link from 'next/link'
import { useAuth } from '@/features/auth/auth'
import { useMyArea } from '@/data/myArea'
import { useTeam } from '@/data/team'
import { isSubmitted, myAreaYears } from '@/domain/myArea'
import { currentCycleYear, memberStatus } from '@/domain/placement'
import { nextStep, openSteps, teamHrefForSteps, teamStats } from '@/domain/teamView'
import { mostUrgentSelfDue } from '@/domain/hrView'
import { KiStartCard } from '@/features/ki/Ki'
import { dueFollowUps } from '@/domain/progress'
import { YearCycle } from '@/features/common/YearCycle'
import { DueNote } from '@/features/common/DueNote'
import { StartHrOverdue } from '@/features/start/HrOverdue'
import { entriesFor } from '@/features/shell/nav'
import { locale, useTexts } from '@/i18n'
import { shownName } from '@/domain/memberActions'
import { EmptyState, Pane, PaneHeader, Skeleton, StatCard } from '@/ui/components/Layout'
import type { IconName } from '@/ui/components/Icon'
import { Icon } from '@/ui/components/Icon'
import { Tag } from '@/ui/components/Badge'

// Startseite: Begrüßung, „Jetzt dran“, der Ablauf im Jahr, die Bereiche der eigenen Rolle.
export function StartScreen() {
  const t = useTexts()
  const { user, displayName, roles, salary, goalsBoard } = useAuth()
  const team = useTeam(user?.uid, user?.email)
  const area = useMyArea(user)
  const year = currentCycleYear(), nextYear = String(Number(year) + 1)
  const statuses = team.members.map((m) => ({ who: m.name || '–', status: memberStatus(m, year, team.appraisals) }))
  const steps = openSteps(statuses)
  // Selbstreflexion des Teams (U07b): Frist je Person aus dem eingetragenen Gesprächstermin, erst ab 2 Tage davor.
  // Gezeigt wird die dringendste; stehen mehrere in der Gruppe, mit dem Namen dieser Person. Hat niemand eine solche
  // Frist, bekommt DueNote keinen Termin und zeigt ab 01.02. einmal ohne Namen die abgelaufene Beurteilungsfrist (U07c)
  const teamSelfDue = mostUrgentSelfDue(statuses.filter((x) => nextStep(x.status) === 'self').map((x) => ({ who: x.who, scheduledAt: x.status.scheduledAt })), year)
  const stats = teamStats(statuses.map((x) => x.status))
  const pct = (n: number) => (stats.total > 0 ? Math.round((n / stats.total) * 100) : 0)
  // Fällige Wiedervorlagen zu Entwicklungsmaßnahmen (eigene Zeile je Mitarbeiter, führt zum Zwischenstand)
  const followUps = dueFollowUps(team.members, team.appraisals).slice(0, 5)
  const stepIcon: Record<(typeof steps)[number]['step'], IconName> = { self: 'send', reviewStart: 'pencil', reviewFinish: 'check-circle', meeting: 'calendar', goalsStart: 'file-text', goalsFinish: 'check-circle' }
  // Die eigene Selbstreflexion steht an, solange sie nicht abgeschickt ist
  const mySelf = myAreaYears(area.docs, year).find((y) => y.year === year)?.self || null
  const selfDue = area.status === 'ready' && !(mySelf && isSubmitted(mySelf))
  const loading = team.loading || area.status === 'loading'
  const openCount = (selfDue ? 1 : 0) + steps.length + followUps.length
  const names = (who: string[]) => who.slice(0, 3).join(', ') + (who.length > 3 ? ' ' + t.start.more(who.length - 3) : '')
  // Begrüßung mit dem Vornamen; steht im Konto kein Name, mit dem lesbaren Namen aus der Adresse („D. Muster“)
  const nice = shownName(user?.displayName, user?.email) || displayName
  const first = user?.displayName ? (displayName.split(/[\s.]+/)[0] || displayName) : nice
  const pending = usePendingSelf(user?.uid, user?.email)
  const [claiming, setClaiming] = useState(false)
  const claim = async () => {
    if (!user) return
    setClaiming(true)
    const r = await claimPending(pending, user)
    useUiStore.getState().showToast(t.start.pending.done(r.ok, r.failed), r.failed ? 'info' : 'success')
    // neu laden: Mit dem ersten Mitarbeiter kommt der Menüpunkt „Mein Team“ dazu
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- bewusst mit Neuladen, damit die Rolle neu bestimmt wird
    if (r.ok > 0) window.location.assign('/team'); else setClaiming(false)
  }
  const areas = entriesFor(t, roles, { salary, goals: goalsBoard }).filter((e) => e.href !== '/')

  return (
    <>
      {/* Kopf der Startseite: Begrüßung und die wichtigste Aktion in einer ruhigen Fläche */}
      <header className="mb-5 flex flex-col gap-4 rounded-card border border-nw-blue-12 bg-nw-blue-06 px-5 py-5 sm:flex-row sm:items-center sm:justify-between md:px-6" data-testid="start-hero">
        <div className="min-w-0">
          <div className="eyebrow mb-1">{new Date().toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · {t.yearBar.label} {year}</div>
          <h1 className="text-2xl font-semibold tracking-[-.014em] text-nw-blue">{t.start.hello(first.charAt(0).toUpperCase() + first.slice(1))}</h1>
          <p className="mt-1 text-sm text-ink-60" data-testid="start-lead">{loading ? t.start.lead : openCount > 0 ? t.start.openCount(openCount) : t.start.allDone}</p>
        </div>
        {/* Ist die eigene Selbstreflexion fällig, führt der Knopf dorthin; sonst in die passend gefilterte Team-Liste (U10) */}
        {!loading && (selfDue || steps.length > 0) && (
          <Link href={selfDue ? '/ich/selbstreflexion' : teamHrefForSteps(steps.map((g) => g.step))} data-testid="start-cta" className={linkButton('primary', 'lg')}>
            {selfDue ? t.start.mySelf.cta : t.start.toTeam}<Icon name="arrow-right" size={16} />
          </Link>
        )}
      </header>

      {/* gleich unter der Begrüßung: Wer wenig Zeit hat, fragt den Assistenten nach dem nächsten Schritt */}
      <KiStartCard />

      {pending.length > 0 && (
        <Pane className="mb-5 p-4">
          <div role="status" data-testid="pending-self">
            <h2 className="text-md font-semibold text-nw-blue">{t.start.pending.title(pending.length)}</h2>
            <p className="mt-1 text-sm text-ink-60">{t.start.pending.text}</p>
            <ul className="mt-2 divide-y divide-line rounded-lg border border-line">{pending.map((p) => <li key={p.id} className="flex flex-wrap justify-between gap-2 px-3 py-2 text-sm"><span className="font-medium text-ink">{pendingName(p) || '–'}</span><span className="text-ink-60">{String(p.employeeEmail || '')}</span></li>)}</ul>
            <div className="mt-3"><Button variant="primary" loading={claiming} disabled={claiming} onClick={claim}>{t.start.pending.claim(pending.length)}</Button></div>
          </div>
        </Pane>
      )}

      <Pane className="mb-5" dataTour="now">
        <PaneHeader title={t.start.nowTitle} hint={team.members.length > 0 ? t.start.nowTeam(year) : undefined} />
        {loading ? (
          <div aria-busy="true" className="space-y-2 p-4"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div>
        ) : !selfDue && team.members.length === 0 ? (
          <EmptyState icon="check-circle" title={<span className="font-semibold text-ink">{t.start.nowEmpty}</span>} hint={t.start.nowEmptyHint} />
        ) : !selfDue && steps.length === 0 && followUps.length === 0 ? (
          <EmptyState icon="check-circle" title={<span className="font-semibold text-ink">{t.start.nowDone(year)}</span>} hint={t.start.nowDoneHint} />
        ) : (
          <ul data-testid="now-list">
            {selfDue && (
              <li className="border-b border-line last:border-0">
                <Link href="/ich/selbstreflexion" data-testid="now-self" className="group flex items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-nw-blue-06/60">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-nw-blue-06 text-nw-blue"><Icon name="user" size={18} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink">{t.start.mySelf.title(year)}</span>
                    <span className="block text-sm text-ink-60 sm:truncate">{mySelf ? t.start.mySelf.draft : t.start.mySelf.notStarted}</span>
                  </span>
                  <span className="hidden shrink-0 text-sm font-medium text-nw-blue sm:inline">{t.start.mySelf.open}</span>
                  <Icon name="chevron-right" size={16} className="shrink-0 text-ink-60 transition-transform duration-150 group-hover:translate-x-0.5" />
                </Link>
              </li>
            )}
            {/* Jeder Schritt öffnet die Team-Liste mit dem passenden Filter (U10): Selbstreflexion „Wartet auf Mitarbeiter“,
                alle anderen „Bei mir offen“ */}
            {steps.map((g) => (
              <li key={g.step} className="border-b border-line last:border-0">
                <Link href={teamHrefForSteps([g.step])} className="group flex items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-nw-blue-06/60">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-nw-blue-06 text-nw-blue"><Icon name={stepIcon[g.step]} size={18} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink">{t.start.tasks[g.step](g.who.length, nextYear)}</span>
                    <span className="block text-sm text-ink-60 sm:truncate">{names(g.who)}</span>
                    {/* Frist des Schritts: Datum immer, die Tage nur kurz davor, nach der Frist als Warnung (U07) */}
                    {g.step === 'self'
                      ? <DueNote step="self" year={year} scheduledAt={teamSelfDue?.scheduledAt ?? null} who={g.who.length > 1 && teamSelfDue?.who !== '–' ? teamSelfDue?.who : undefined} className="mt-1" />
                      : <DueNote step={g.step} year={year} className="mt-1" />}
                  </span>
                  <span className="hidden shrink-0 text-sm font-medium text-nw-blue sm:inline">{t.start.toTeam}</span>
                  <Icon name="chevron-right" size={16} className="shrink-0 text-ink-60 transition-transform duration-150 group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
            {followUps.map((x) => (
              <li key={x.member.id} className="border-b border-line last:border-0" data-testid="followup-task">
                <Link href={`/team/zwischenstand?m=${encodeURIComponent(x.member.id)}`} className="group flex items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-nw-blue-06/60">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-nw-blue-06 text-nw-blue"><Icon name="history" size={18} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink">{t.progress.followUps(x.measures.length)}: {x.member.name || '–'}</span>
                    <span className="block text-sm text-ink-60 sm:truncate">{x.measures.join(', ')}</span>
                  </span>
                  <span className="hidden shrink-0 text-sm font-medium text-nw-blue sm:inline">{t.progress.open}</span>
                  <Icon name="chevron-right" size={16} className="shrink-0 text-ink-60 transition-transform duration-150 group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Pane>

      {/* Nur HR (U12): überfällige Schritte der Jahresrunde je Führungskraft, eigener Abschnitt außerhalb von „Jetzt dran“.
          Lädt seine Daten selbst; „Jetzt dran“, Zähler im Kopf und Ladezustand warten nicht darauf. */}
      {roles.includes('hr') && user && <StartHrOverdue uid={user.uid} />}

      {!loading && stats.total > 0 && (
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="start-stats">
          <StatCard icon="users" label={t.start.statTeam} value={stats.total} sub={t.start.statYear(year)} />
          <StatCard icon="send" progress={pct(stats.selfsDone)} label={t.team.stats.selfs} value={stats.selfsDone} unit={t.team.stats.of(stats.total)} />
          <StatCard icon="check-circle" progress={pct(stats.reviewsDone)} label={t.team.stats.reviews} value={stats.reviewsDone} unit={t.team.stats.of(stats.total)} />
          <StatCard icon="file-text" progress={pct(stats.goalsDone)} label={t.team.stats.goals(nextYear)} value={stats.goalsDone} unit={t.team.stats.of(stats.total)} />
        </div>
      )}

      <section aria-labelledby="cycle-title" className="mb-6">
        <h2 id="cycle-title" className="mb-2 text-lg font-semibold tracking-[-.012em] text-nw-blue">{t.start.cycleTitle}</h2>
        <YearCycle compact />
      </section>

      {/* Die Bereiche stehen am großen Bildschirm schon fest in der Seitenleiste; dort wäre die Liste eine Wiederholung.
          Auf Handy und Tablet (Menü eingeklappt) bleibt sie als Schnellzugriff. Was zu tun ist, steht oben unter „Jetzt dran“. */}
      <section aria-labelledby="areas-title" data-tour="areas" className="lg:hidden">
        <h2 id="areas-title" className="mb-2 text-lg font-semibold tracking-[-.012em] text-nw-blue">{t.start.areasTitle}</h2>
        <ul className="grid gap-2 sm:grid-cols-2 sm:gap-3">
          {areas.map((a) => (
            <li key={a.href}>
              <Link href={a.href} className="group flex h-full items-center gap-3 rounded-card border border-line bg-white px-4 py-2.5 shadow-card sm:items-start sm:py-3.5 transition-[border-color,box-shadow] duration-150 hover:border-nw-blue-25 hover:shadow-float">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-nw-blue-06 text-nw-blue"><Icon name={a.icon} size={18} /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-md font-semibold text-nw-blue">{a.label}{a.stage > 0 && <Tag tone="neutral">{t.soon.stage(a.stage)}</Tag>}</span>
                  <span className="mt-0.5 hidden text-sm text-ink-60 sm:block">{a.text}</span>
                </span>
                <Icon name="chevron-right" size={16} className="shrink-0 text-ink-60 sm:mt-1 transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
