'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Icon } from '@/ui/components/Icon'
import { useSearchParams } from 'next/navigation'
import { useAuth } from '@/features/auth/auth'
import { fetchMember } from '@/data/documents'
import { fetchMemberDocs } from '@/data/memberDocs'
import { addCheckin, saveGoalMeasure, saveMeasureStatus } from '@/data/progress'
import { isReadOnly } from '@/data/write'
import { useClosedYears } from '@/data/notes'
import { canWriteYear } from '@/domain/notes'
import { latestReview } from '@/domain/documents'
import { docYear, cycleYear, type AppraisalDoc, type MemberDoc } from '@/domain/placement'
import { LIGHTS, MEASURE_STATES, goalRows, measureRows, parseNumber, progressPct, type GoalRow, type Light, type MeasureRow, type MeasureState } from '@/domain/progress'
import { locale, useTexts } from '@/i18n'
import { useUiStore } from '@/state/uiStore'
import { useTeamHref } from '@/state/teamNav'
import { Chip } from '@/ui/components/Badge'
import { Button } from '@/ui/components/Button'
import { EmptyState, PageHeader, Pane, PaneHeader, Skeleton } from '@/ui/components/Layout'
import { DialogButtons, Modal } from '@/ui/components/Modal'
import { Segmented } from '@/ui/components/Tabs'
import { YearBar } from '@/features/common/YearBar'
import { currentCycleYear } from '@/domain/placement'

// Zwischenstand je Mitarbeiter: Stand der vereinbarten Ziele unterm Jahr (Ampel, Wert, Notiz), Messgrößen und
// der Status der Entwicklungsmaßnahmen aus der letzten Beurteilung. Geschrieben werden nur die neuen Felder
// goalMeasures, goalCheckins (Zielvereinbarung) und measureStatus (Beurteilung), siehe domain/progress.ts.
const toast = (msg: string, kind: 'success' | 'error' | 'info' = 'success') => useUiStore.getState().showToast(msg, kind)
const TONE = { green: 'ok', amber: 'warn', red: 'danger' } as const
type Load = { status: 'loading' } | { status: 'missing' } | { status: 'denied' } | { status: 'error' } | { status: 'ready'; member: MemberDoc; docs: AppraisalDoc[] }
type Ask = { kind: 'checkin'; goal: GoalRow } | { kind: 'measure'; goal: GoalRow } | { kind: 'status'; row: MeasureRow } | null

export function ProgressScreen() {
  const t = useTexts()
  const p = t.progress
  const { user, roles } = useAuth()
  const m = useSearchParams().get('m') || ''
  // Zurück in die Team-Liste mit dem zuletzt gewählten Jahr und Filter (U02)
  const teamHref = useTeamHref()
  const isHr = roles.includes('hr')
  const key = `${m}|${user?.uid || ''}`
  const [state, setState] = useState<{ key: string; load: Load }>({ key: '', load: { status: 'loading' } })
  const [picked, setPicked] = useState<string | null>(null)
  const [ask, setAsk] = useState<Ask>(null)
  const [busy, setBusy] = useState(false)
  const closed = useClosedYears(user?.uid)
  const [form, setForm] = useState({ light: 'green' as Light, value: '', note: '', unit: '', start: '', target: '', state: 'open' as MeasureState, followUp: '' })

  useEffect(() => {
    if (!user) return
    let alive = true
    const done = (load: Load) => { if (alive) setState({ key, load }) }
    if (!m) { done({ status: 'missing' }); return }
    fetchMember(m).then(async (member) => {
      if (!member) return done({ status: 'missing' })
      const mail = String(user.email || '').toLowerCase()
      const shared = Array.isArray(member.sharedWith) && (member.sharedWith as unknown[]).map((x) => String(x).toLowerCase()).includes(mail)
      if (!isHr && member.userId !== user.uid && !shared) return done({ status: 'denied' })
      done({ status: 'ready', member, docs: await fetchMemberDocs(member.id) })
    }).catch((err) => done({ status: (err as { code?: string }).code === 'permission-denied' ? 'denied' : 'error' }))
    return () => { alive = false; setState({ key: '', load: { status: 'loading' } }) }
  }, [key, m, user, isHr])

  const load = state.key === key ? state.load : { status: 'loading' as const }
  if (load.status === 'loading') return <div aria-busy="true"><Skeleton className="h-64 w-full" /></div>
  if (load.status !== 'ready') return <Pane><div role="alert" data-testid="progress-blocked"><EmptyState icon={load.status === 'denied' ? 'lock' : 'alert-triangle'} title={<span className="font-semibold text-ink">{load.status === 'denied' ? p.denied : load.status === 'missing' ? p.missing : p.error}</span>} action={<Link href={teamHref} className="text-sm font-medium text-nw-blue underline-offset-2 hover:underline">{p.toTeam}</Link>} /></div></Pane>

  const { member, docs } = load
  const name = String(member.name || '')
  // Zielvereinbarungen der Person (digital, abgeschlossen), neuestes Jahr zuerst
  const agreements = docs.filter((d) => (d.type === 'goals' || d.type === 'goal') && !d.isPdfUpload && d.status === 'completed').sort((a, b) => docYear(b).localeCompare(docYear(a)) || String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
  const years = [...new Set(agreements.map(docYear))]
  const year = picked && years.includes(picked) ? picked : years[0] || ''
  const goalsDoc = agreements.find((d) => docYear(d) === year) || null
  const goals = goalRows(goalsDoc)
  const review = latestReview(docs.filter((d) => d.status === 'completed'))
  const measures = measureRows(review)
  // Leseprobe oder abgeschlossenes Jahr der Zielvereinbarung: nur ansehen
  const readOnly = isReadOnly() || (!!year && !canWriteYear(year, closed.years, isHr))
  const day = (raw: string) => { const d = new Date(raw.length === 10 ? raw + 'T12:00:00' : raw); return isNaN(d.getTime()) ? '' : d.toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) }
  const fmt = (n: number) => n.toLocaleString(locale(), { maximumFractionDigits: 2 })
  const replace = (next: AppraisalDoc) => setState((s) => (s.load.status === 'ready' ? { ...s, load: { ...s.load, docs: s.load.docs.map((d) => (d.id === next.id ? next : d)) } } : s))
  const run = async (work: () => Promise<AppraisalDoc>, done: string) => {
    setBusy(true)
    try { replace(await work()); toast(done); setAsk(null) } catch { toast(p.failed, 'error') } finally { setBusy(false) }
  }
  const openCheckin = (g: GoalRow) => { setForm((f) => ({ ...f, light: g.last?.light || 'green', value: '', note: '' })); setAsk({ kind: 'checkin', goal: g }) }
  const openMeasure = (g: GoalRow) => { setForm((f) => ({ ...f, unit: g.measure?.unit || '', start: g.measure ? fmt(g.measure.start) : '', target: g.measure ? fmt(g.measure.target) : '' })); setAsk({ kind: 'measure', goal: g }) }
  const openStatus = (r: MeasureRow) => { setForm((f) => ({ ...f, state: r.info.state, followUp: r.info.followUp, note: r.info.note })); setAsk({ kind: 'status', row: r }) }
  const value = parseNumber(form.value), start = parseNumber(form.start), target = parseNumber(form.target)
  const measureOk = start !== null && target !== null && start !== target

  return (
    <>
      <PageHeader title={p.title} meta={p.lead(name)} />
      {years.length > 0 && <YearBar years={years} value={year} current={currentCycleYear()} onChange={setPicked} hint={t.yearBar.goals(year)} />}
      <Pane className="mb-5">
        <PaneHeader title={year ? p.goalsTitle(year) : p.goalsTitleNone} />
        {!goalsDoc ? <EmptyState icon="file-text" title={p.noGoals} hint={p.noGoalsHint} /> : goals.length === 0 ? <EmptyState icon="file-text" title={p.noNamedGoals} /> : (
          <ul className="divide-y divide-line" data-testid="progress-goals">
            {goals.map((g) => (
              <li key={g.id} data-goal={g.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="whitespace-pre-line break-words text-md font-semibold text-nw-blue">{g.name}</h3>
                    <p className="mt-0.5 text-sm text-ink-60">{p.weight(g.weight)}{g.target ? ' · ' + p.target(g.target) : ''}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Button size="sm" icon="sliders" disabled={readOnly} onClick={() => openMeasure(g)} aria-label={p.measureFor(g.name)}>{g.measure ? p.measureEdit : p.measureAdd}</Button>
                    <Button size="sm" variant="primary" icon="plus" disabled={readOnly} onClick={() => openCheckin(g)} aria-label={p.checkinFor(g.name)}>{p.checkin}</Button>
                  </div>
                </div>
                {g.measure && (
                  <div className="mt-3" data-testid="goal-measure">
                    <p className="text-sm text-ink">{p.measureLine(fmt(g.measure.start), fmt(g.measure.target), g.measure.unit)}{g.pct !== null && <span className="ml-2 font-semibold tnum">{p.pct(g.pct)}</span>}</p>
                    {g.pct !== null && <div role="img" aria-label={p.pct(g.pct)} className="mt-1.5 h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-nw-grey-40"><span className={`block h-full rounded-full ${g.pct >= 100 ? 'bg-nw-green' : 'bg-nw-blue'}`} style={{ width: `${Math.min(100, g.pct)}%` }} /></div>}
                  </div>
                )}
                <div className="mt-3 text-sm" data-testid="goal-last">
                  {!g.last ? <span className="text-ink-60">{p.noCheckin}</span> : (
                    <p className="flex flex-wrap items-center gap-2"><Chip tone={TONE[g.last.light]}>{p.lights[g.last.light]}</Chip><span className="text-ink-60">{p.lastOn(day(g.last.at))}</span>{g.last.value !== undefined && <span className="tnum text-ink">{p.valueIs(fmt(g.last.value), g.measure?.unit || '')}</span>}{g.last.note && <span className="text-ink">{g.last.note}</span>}</p>
                  )}
                </div>
                {g.history.length > 1 && (
                  <details className="group mt-2 text-sm">
                    <summary className="inline-flex min-h-6 cursor-pointer items-center gap-1 font-medium text-nw-blue"><Icon name="chevron-right" size={14} className="transition-transform duration-150 motion-reduce:transition-none group-open:rotate-90" />{p.history(g.history.length)}</summary>
                    <ol className="mt-2 space-y-1.5">
                      {g.history.map((c, i) => <li key={i} className="flex flex-wrap items-center gap-2"><span className="w-20 shrink-0 tnum text-ink-60">{day(c.at)}</span><Chip tone={TONE[c.light]}>{p.lights[c.light]}</Chip>{c.value !== undefined && <span className="tnum text-ink">{fmt(c.value)}{g.measure?.unit ? ' ' + g.measure.unit : ''}</span>}{c.note && <span className="text-ink">{c.note}</span>}</li>)}
                    </ol>
                  </details>
                )}
              </li>
            ))}
          </ul>
        )}
      </Pane>
      <Pane>
        <PaneHeader title={review ? p.measuresTitle(cycleYear(review)) : p.measuresTitleNone} />
        {measures.length === 0 ? <EmptyState icon="file-text" title={p.noMeasures} /> : (
          <div className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-nw-blue" tabIndex={0}>
            <table className="w-full text-sm" data-testid="progress-measures">
              <thead><tr className="border-b border-line text-left text-xs text-ink-60"><th scope="col" className="px-4 py-2.5 font-medium">{p.cols.measure}</th><th scope="col" className="px-3 py-2.5 font-medium">{p.cols.responsible}</th><th scope="col" className="px-3 py-2.5 font-medium">{p.cols.deadline}</th><th scope="col" className="px-3 py-2.5 font-medium">{p.cols.state}</th><th scope="col" className="px-3 py-2.5 font-medium">{p.cols.followUp}</th><th scope="col" className="px-4 py-2.5"><span className="sr-only">{t.team.cols.actions}</span></th></tr></thead>
              <tbody>
                {measures.map((r) => (
                  <tr key={r.key} data-measure={r.key} className="border-b border-line align-top last:border-0">
                    <th scope="row" className="px-4 py-2.5 text-left font-medium text-ink">{r.measure}{r.info.note && <span className="mt-0.5 block text-xs font-normal text-ink-60">{r.info.note}</span>}</th>
                    <td className="px-3 py-2.5 text-ink-60">{r.responsible}</td>
                    <td className="px-3 py-2.5 tnum text-ink-60">{/^\d{4}-\d{2}-\d{2}$/.test(r.deadline) ? day(r.deadline) : r.deadline}</td>
                    <td className="px-3 py-2.5" data-col="state"><Chip tone={r.info.state === 'done' ? 'ok' : r.info.state === 'in_progress' ? 'brand' : 'neutral'}>{p.states[r.info.state]}</Chip></td>
                    <td className="px-3 py-2.5 tnum" data-col="followup">{r.info.followUp ? (r.due ? <Chip tone="warn">{p.due(day(r.info.followUp))}</Chip> : <span className="text-ink-60">{day(r.info.followUp)}</span>) : ''}</td>
                    <td className="px-4 py-1.5 text-right"><Button size="sm" variant="ghost" icon="pencil" disabled={readOnly} onClick={() => openStatus(r)} aria-label={p.statusFor(r.measure)}>{p.statusEdit}</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Pane>

      {ask?.kind === 'checkin' && goalsDoc && (
        <Modal title={p.checkinTitle} subtitle={ask.goal.name} onClose={() => setAsk(null)} busy={busy}>
          <p className="dlg-label" id="checkin-light">{p.lightLabel}</p>
          <Segmented ariaLabel={p.lightLabel} value={form.light} onChange={(v) => setForm((f) => ({ ...f, light: v }))} options={LIGHTS.map((l) => ({ value: l, label: p.lights[l] }))} />
          {ask.goal.measure && (
            <>
              <label htmlFor="checkin-value" className="dlg-label mt-4">{p.valueLabel(ask.goal.measure.unit)}</label>
              <input id="checkin-value" inputMode="decimal" className="dlg-input w-full" value={form.value} onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))} autoComplete="off" aria-describedby="checkin-value-hint" />
              <p id="checkin-value-hint" role="status" className="mt-1 text-xs text-ink-60">{form.value.trim() && value === null ? p.valueBad : value !== null ? p.pct(progressPct(ask.goal.measure, value)) : p.valueHint(fmt(ask.goal.measure.start), fmt(ask.goal.measure.target))}</p>
            </>
          )}
          <label htmlFor="checkin-note" className="dlg-label mt-4">{p.noteLabel}</label>
          <textarea id="checkin-note" rows={3} maxLength={1000} className="dlg-input w-full" value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} />
          <DialogButtons okLabel={p.checkinSave} okDisabled={busy || (form.value.trim() !== '' && value === null)} onOk={() => run(() => addCheckin(goalsDoc.id, { goalId: ask.goal.id, light: form.light, value: ask.goal.measure ? value : null, note: form.note }, user!), p.checkinSaved)} onCancel={() => setAsk(null)} />
        </Modal>
      )}
      {ask?.kind === 'measure' && goalsDoc && (
        <Modal title={p.measureTitle} subtitle={ask.goal.name} onClose={() => setAsk(null)} busy={busy}>
          <p className="text-sm text-ink-60">{p.measureLead}</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div><label htmlFor="measure-start" className="dlg-label">{p.startLabel}</label><input id="measure-start" inputMode="decimal" className="dlg-input w-full" value={form.start} onChange={(e) => setForm((f) => ({ ...f, start: e.target.value }))} autoComplete="off" /></div>
            <div><label htmlFor="measure-target" className="dlg-label">{p.targetLabel}</label><input id="measure-target" inputMode="decimal" className="dlg-input w-full" value={form.target} onChange={(e) => setForm((f) => ({ ...f, target: e.target.value }))} autoComplete="off" /></div>
            <div><label htmlFor="measure-unit" className="dlg-label">{p.unitLabel}</label><input id="measure-unit" maxLength={20} className="dlg-input w-full" value={form.unit} onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))} autoComplete="off" /></div>
          </div>
          {(form.start.trim() || form.target.trim()) && !measureOk && <p role="status" className="mt-2 text-xs text-warn">{p.measureBad}</p>}
          <DialogButtons okLabel={p.measureSave} okDisabled={busy || !measureOk} onOk={() => run(() => saveGoalMeasure(goalsDoc.id, ask.goal.id, { unit: form.unit, start: start!, target: target! }), p.measureSaved)} onCancel={() => setAsk(null)}
            extra={ask.goal.measure ? <Button variant="ghost" disabled={busy} onClick={() => run(() => saveGoalMeasure(goalsDoc.id, ask.goal.id, null), p.measureRemoved)}>{p.measureRemove}</Button> : undefined} />
        </Modal>
      )}
      {ask?.kind === 'status' && review && (
        <Modal title={p.statusTitle} subtitle={ask.row.measure} onClose={() => setAsk(null)} busy={busy}>
          <label htmlFor="measure-state" className="dlg-label">{p.cols.state}</label>
          <select id="measure-state" className="dlg-input w-full" value={form.state} onChange={(e) => setForm((f) => ({ ...f, state: e.target.value as MeasureState }))}>{MEASURE_STATES.map((s) => <option key={s} value={s}>{p.states[s]}</option>)}</select>
          <label htmlFor="measure-followup" className="dlg-label mt-4">{p.followUpLabel}</label>
          <input id="measure-followup" type="date" className="dlg-input w-full" value={form.followUp} onChange={(e) => setForm((f) => ({ ...f, followUp: e.target.value }))} />
          <label htmlFor="measure-note" className="dlg-label mt-4">{p.noteLabel}</label>
          <textarea id="measure-note" rows={3} maxLength={1000} className="dlg-input w-full" value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} />
          <DialogButtons okLabel={p.statusSave} okDisabled={busy} onOk={() => run(() => saveMeasureStatus(review.id, ask.row.key, { state: form.state, followUp: form.followUp, note: form.note }, user!), p.statusSaved)} onCancel={() => setAsk(null)} />
        </Modal>
      )}
    </>
  )
}
