'use client'
import Link from 'next/link'
import { useAuth } from '@/features/auth/auth'
import { useMyArea } from '@/data/myArea'
import { useTeam } from '@/data/team'
import { isSubmitted, myAreaYears } from '@/domain/myArea'
import { currentCycleYear, memberStatus } from '@/domain/placement'
import { openSteps } from '@/domain/teamView'
import { YearCycle } from '@/features/common/YearCycle'
import { entriesFor } from '@/features/shell/nav'
import { useTexts } from '@/i18n'
import { EmptyState, PageHeader, Pane, PaneHeader, Skeleton } from '@/ui/components/Layout'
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
  const steps = openSteps(team.members.map((m) => ({ who: m.name || '–', status: memberStatus(m, year, team.appraisals) })))
  const stepIcon: Record<(typeof steps)[number]['step'], IconName> = { self: 'send', reviewStart: 'pencil', reviewFinish: 'check-circle', meeting: 'calendar', goalsStart: 'file-text', goalsFinish: 'check-circle' }
  // Die eigene Selbstreflexion steht an, solange sie nicht abgeschickt ist
  const mySelf = myAreaYears(area.docs, year).find((y) => y.year === year)?.self || null
  const selfDue = area.status === 'ready' && !(mySelf && isSubmitted(mySelf))
  const loading = team.loading || area.status === 'loading'
  const names = (who: string[]) => who.slice(0, 3).join(', ') + (who.length > 3 ? ' ' + t.start.more(who.length - 3) : '')
  const first = displayName.split(/[\s.]+/)[0] || displayName
  const areas = entriesFor(t, roles, { salary, goals: goalsBoard }).filter((e) => e.href !== '/')

  return (
    <>
      <PageHeader title={t.start.hello(first.charAt(0).toUpperCase() + first.slice(1))} meta={t.start.lead} />

      <Pane className="mb-5">
        <PaneHeader title={t.start.nowTitle} hint={team.members.length > 0 ? t.start.nowTeam(year) : undefined} />
        {loading ? (
          <div aria-busy="true" className="space-y-2 p-4"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div>
        ) : !selfDue && team.members.length === 0 ? (
          <EmptyState icon="check-circle" title={<span className="font-semibold text-ink">{t.start.nowEmpty}</span>} hint={t.start.nowEmptyHint} />
        ) : !selfDue && steps.length === 0 ? (
          <EmptyState icon="check-circle" title={<span className="font-semibold text-ink">{t.start.nowDone(year)}</span>} hint={t.start.nowDoneHint} />
        ) : (
          <ul data-testid="now-list">
            {selfDue && (
              <li className="border-b border-line last:border-0">
                <Link href="/ich" className="group flex items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-nw-blue-06/60">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-nw-blue-06 text-nw-blue"><Icon name="user" size={18} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink">{t.start.mySelf.title(year)}</span>
                    <span className="block truncate text-sm text-ink-60">{mySelf ? t.start.mySelf.draft : t.start.mySelf.notStarted}</span>
                  </span>
                  <span className="hidden shrink-0 text-sm font-medium text-nw-blue sm:inline">{t.start.toMe}</span>
                  <Icon name="chevron-right" size={16} className="shrink-0 text-ink-60 transition-transform duration-150 group-hover:translate-x-0.5" />
                </Link>
              </li>
            )}
            {steps.map((g) => (
              <li key={g.step} className="border-b border-line last:border-0">
                <Link href="/team" className="group flex items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-nw-blue-06/60">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-nw-blue-06 text-nw-blue"><Icon name={stepIcon[g.step]} size={18} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink">{t.start.tasks[g.step](g.who.length, nextYear)}</span>
                    <span className="block truncate text-sm text-ink-60">{names(g.who)}</span>
                  </span>
                  <span className="hidden shrink-0 text-sm font-medium text-nw-blue sm:inline">{t.start.toTeam}</span>
                  <Icon name="chevron-right" size={16} className="shrink-0 text-ink-60 transition-transform duration-150 group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Pane>

      <section aria-labelledby="cycle-title" className="mb-6">
        <h2 id="cycle-title" className="mb-2 text-lg font-semibold tracking-[-.012em] text-nw-blue">{t.start.cycleTitle}</h2>
        <YearCycle />
      </section>

      <section aria-labelledby="areas-title">
        <h2 id="areas-title" className="mb-2 text-lg font-semibold tracking-[-.012em] text-nw-blue">{t.start.areasTitle}</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {areas.map((a) => (
            <li key={a.href}>
              <Link href={a.href} className="group flex h-full items-start gap-3 rounded-card border border-line bg-white px-4 py-3.5 shadow-card transition-[border-color,box-shadow] duration-150 hover:border-nw-blue-25 hover:shadow-float">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-nw-blue-06 text-nw-blue"><Icon name={a.icon} size={18} /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-md font-semibold text-nw-blue">{a.label}{a.stage > 0 && <Tag tone="neutral">{t.soon.stage(a.stage)}</Tag>}</span>
                  <span className="mt-0.5 block text-sm text-ink-60">{a.text}</span>
                </span>
                <Icon name="chevron-right" size={16} className="mt-1 shrink-0 text-ink-60 transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
