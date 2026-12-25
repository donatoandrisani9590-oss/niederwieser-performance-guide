'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/features/auth/auth'
import { downloadJson } from '@/data/backup'
import { useHrData } from '@/data/hr'
import { CORE_IDS, LEAD_IDS } from '@/domain/gps'
import { versionOverview, versionsOf, type DocVersion } from '@/domain/hrView'
import type { AppraisalDoc } from '@/domain/placement'
import { locale, useTexts } from '@/i18n'
import { Chip } from '@/ui/components/Badge'
import { Button } from '@/ui/components/Button'
import { EmptyState, PageHeader, Pane, PaneHeader, Skeleton, StatCard } from '@/ui/components/Layout'
import { Modal } from '@/ui/components/Modal'

// Versionen (nur HR): frühere Fassungen aller Beurteilungen ansehen und exportieren. NUR LESEN.
export function VersionsScreen() {
  const t = useTexts()
  const h = t.hr.versions
  const { user, roles } = useAuth()
  const isHr = roles.includes('hr')
  const { appraisals, loading, error } = useHrData(user?.uid, isHr)
  const [open, setOpen] = useState<{ doc: AppraisalDoc; v: DocVersion; index: number } | null>(null)

  if (!isHr) return <Pane><div role="alert" data-testid="hr-denied"><EmptyState icon="lock" title={<span className="font-semibold text-ink">{t.hr.onlyHr}</span>} action={<Link href="/" className="text-sm font-medium text-nw-blue underline-offset-2 hover:underline">{t.hr.toStart}</Link>} /></div></Pane>

  const o = versionOverview(appraisals)
  const when = (raw: unknown) => { const d = new Date(String(raw || '')); return isNaN(d.getTime()) ? '–' : d.toLocaleString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) }
  const num = (n: unknown, digits = 2) => (Number(n) || 0).toLocaleString(locale(), { minimumFractionDigits: digits, maximumFractionDigits: digits })
  const nameOf = (d: AppraisalDoc) => String(d.employeeName || (d.formData as Record<string, unknown> | undefined)?.employee || '–')
  // GPS trägt überall dieselbe Farbe (NW-Blau, wie in „Mein Team“ und „Mein Bereich“): Die Zahl sagt, wie hoch er ist (Plaketten unten: tone="brand").
  const scores = (ids: readonly string[], values: Record<string, unknown> | undefined, comments: Record<string, unknown> | undefined, names: readonly string[]) =>
    ids.map((id, i) => ({ id, i })).filter(({ id }) => Number((values || {})[id]) > 0).map(({ id, i }) => ({ id, name: names[i] || id, score: Number((values || {})[id]), comment: String((comments || {})[id] || '') }))

  return (
    <>
      <PageHeader title={h.title} meta={h.lead} />
      {error ? <Pane><EmptyState icon="alert-triangle" title={<span className="font-semibold text-ink">{t.hr.errorTitle}</span>} hint={t.hr.errorHint} /></Pane>
        : loading ? <div aria-busy="true"><Skeleton className="h-64 w-full" /></div>
        : (
          <>
            <div className="mb-5 grid grid-cols-2 gap-3 sm:max-w-md" data-testid="versions-kpis"><StatCard label={h.withVersions} value={o.withVersions} /><StatCard label={h.total} value={o.total} /></div>
            <Pane>
              <PaneHeader title={h.listTitle} hint={h.count(o.reviews.length)} />
              {o.reviews.length === 0 ? <EmptyState icon="history" title={h.empty} /> : (
                <ul className="divide-y divide-line" data-testid="versions-list">
                  {o.reviews.map((d) => {
                    const versions = versionsOf(d)
                    return (
                      <li key={d.id} data-doc={d.id}>
                        <details className="group">
                          <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-nw-blue-06/60">
                            <span className="font-medium text-ink">{nameOf(d)}<span className="ml-2 text-xs font-normal text-ink-60">{when(d.updatedAt || d.createdAt)}</span></span>
                            <span className="flex items-center gap-2">{Number(d.gpsScore) > 0 && <Chip tone="brand">GPS {num(d.gpsScore)}</Chip>}<Chip tone={versions.length ? 'brand' : 'neutral'}>{h.n(versions.length)}</Chip></span>
                          </summary>
                          <div className="border-t border-line bg-nw-grey-40/30 px-4 py-3">
                            {versions.length === 0 ? <p className="text-sm text-ink-60">{h.none}</p> : (
                              <>
                                <p className="mb-2 text-xs text-ink-60">{h.newestFirst}</p>
                                <ol className="space-y-2">
                                  {versions.map((v, i) => (
                                    <li key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm">
                                      <span className="flex flex-wrap items-center gap-2">
                                        <span className="tnum font-medium text-ink">{when(v.savedAt)}</span>
                                        <Chip tone="brand">GPS {num(v.gpsScore)}</Chip>
                                        {Number(v.wasScore) > 0 && <span className="text-xs tnum text-ink-60">WAS {num(v.wasScore)}</span>}
                                        {Number(v.wieCoreScore) > 0 && <span className="text-xs tnum text-ink-60">WIE {num(v.wieCoreScore)}</span>}
                                        {Array.isArray(v.goals) && v.goals.length > 0 && <span className="text-xs text-ink-60">{h.goals(v.goals.length)}</span>}
                                        {v.coreScores && Object.keys(v.coreScores).length > 0 && <span className="text-xs text-ink-60">{h.comps(Object.keys(v.coreScores).length)}</span>}
                                        {(v.changedBy || v.changeReason) && <span className="text-xs font-semibold text-warn">{h.changedByHr(String(v.changedBy || ''))}{v.changeReason ? ` · ${h.reason}: ${v.changeReason}` : ''}</span>}
                                        {v.changeNote?.reason && <span className="text-xs font-semibold text-nw-blue">{h.changedByLead(v.changeNote.byName || v.changeNote.by || '')} · {h.reason}: {v.changeNote.reason}</span>}
                                      </span>
                                      <Button size="sm" icon="eye" aria-label={h.detailsFor(nameOf(d), when(v.savedAt))} onClick={() => setOpen({ doc: d, v, index: i })}>{h.details}</Button>
                                    </li>
                                  ))}
                                </ol>
                              </>
                            )}
                          </div>
                        </details>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Pane>
          </>
        )}
      {open && (() => {
        const { doc: d, v, index } = open
        const fd = (v.formData || {}) as Record<string, unknown>
        const core = scores(CORE_IDS, v.coreScores, v.coreComments, t.gps.coreNames), lead = scores(LEAD_IDS, v.leaderScores, v.leaderComments, t.gps.leadNames)
        const goals = (Array.isArray(v.goals) ? v.goals : []).filter((g) => g && g.name)
        const block = (title: string, rows: typeof core) => rows.length > 0 && (
          <section className="mt-4"><h3 className="mb-1 text-sm font-semibold text-nw-blue">{title}</h3>
            <ul className="divide-y divide-line rounded-lg border border-line">{rows.map((c) => <li key={c.id} className="px-3 py-2 text-sm"><span className="flex justify-between gap-2"><span className="text-ink">{c.name}</span><span className="font-semibold tnum text-nw-blue">{c.score}</span></span>{c.comment && <span className="mt-0.5 block text-xs text-ink-60">{c.comment}</span>}</li>)}</ul>
          </section>
        )
        return (
          <Modal title={h.detailTitle} subtitle={`${nameOf(d)} · ${when(v.savedAt)}`} size="lg" onClose={() => setOpen(null)}>
            <div data-testid="version-detail">
              <div className="flex flex-wrap gap-2"><Chip tone="brand">GPS {num(v.gpsScore)}</Chip>{Number(v.wasScore) > 0 && <Chip tone="neutral">WAS {num(v.wasScore)}</Chip>}{Number(v.wieCoreScore) > 0 && <Chip tone="neutral">WIE {num(v.wieCoreScore)}</Chip>}</div>
              <section className="mt-4"><h3 className="mb-1 text-sm font-semibold text-nw-blue">{h.sections.goals}</h3>
                {goals.length === 0 ? <p className="text-sm text-ink-60">{h.noGoals}</p> : (
                  <ol className="divide-y divide-line rounded-lg border border-line">{goals.map((g, i) => <li key={i} className="px-3 py-2 text-sm"><span className="text-ink">{i + 1}. {String(g.name)}</span><span className="mt-0.5 block text-xs tnum text-ink-60">{h.weight}: {String(g.weight || 0)} % · {h.achievement}: {String(g.achievement ?? '?')} %</span></li>)}</ol>
                )}
              </section>
              {core.length === 0 && lead.length === 0 ? <p className="mt-4 text-sm text-ink-60">{h.noScores}</p> : <>{block(h.sections.core, core)}{block(h.sections.lead, lead)}</>}
              <section className="mt-4"><h3 className="mb-1 text-sm font-semibold text-nw-blue">{h.sections.meta}</h3>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm"><dt className="text-ink-60">{h.savedAt}</dt><dd className="tnum text-ink">{when(v.savedAt)}</dd><dt className="text-ink-60">{h.status}</dt><dd className="text-ink">{v.savedStatus === 'completed' ? t.form.status.completed : v.savedStatus === 'draft' ? t.form.status.draft : String(v.savedStatus || '–')}</dd>{fd.manager ? <><dt className="text-ink-60">{h.manager}</dt><dd className="text-ink">{String(fd.manager)}</dd></> : null}</dl>
              </section>
            </div>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <Button icon="download" onClick={() => downloadJson(`Version_${nameOf(d).replace(/[^\wÄÖÜäöüß-]+/g, '_')}_${String(v.savedAt || index).slice(0, 10)}.json`, { appraisalId: d.id, employeeName: nameOf(d), versionIndex: index, version: v })}>{h.export}</Button>
              <Button variant="primary" onClick={() => setOpen(null)}>{t.board.close}</Button>
            </div>
          </Modal>
        )
      })()}
    </>
  )
}
