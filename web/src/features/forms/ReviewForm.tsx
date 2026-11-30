'use client'
import { cleanReason, reviewContentChanged } from '@/domain/documents'
import { logHrChange } from '@/data/documents'
import { DialogButtons, Modal } from '@/ui/components/Modal'
import { bonusPayout } from '@/domain/gps'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { goalRows } from '@/domain/progress'
import { canWriteYear } from '@/domain/notes'
import { useClosedYears } from '@/data/notes'
import { InternalNote } from './InternalNote'
import { useAuth } from '@/features/auth/auth'
import { formTexts } from '@/content/formTexts'
import { saveDocument } from '@/data/documents'
import { fetchMemberDocs } from '@/data/memberDocs'
import {
  agreementGoalsAsRows, buildReviewDoc, completionCheck, reviewScores, reviewStateFrom,
  type DevMeasure, type DocStatus, type FormContext, type Rated, type ReviewState,
} from '@/domain/documents'
import { cycleYear, docYear, memberStatus, type AppraisalDoc } from '@/domain/placement'
import { locale, useLang, useTexts } from '@/i18n'
import { Chip } from '@/ui/components/Badge'
import { Button } from '@/ui/components/Button'
import { Toggle } from '@/ui/components/Field'
import { Icon } from '@/ui/components/Icon'
import { PageHeader, Pane, PaneHeader, Skeleton } from '@/ui/components/Layout'
import { useUiStore } from '@/state/uiStore'
import { Confirm, Field, FormBar, FormNotice, GoalsEditor, LevelPicker, Section, StatusChip, gapTexts, useDirtyGuard, StepFlow } from './parts'
import { useFormContext } from './useFormContext'

// Beurteilung: Ziele mit Erreichung (WAS), Kompetenzen (WIE), Ergebnis, Stärken, Karriere, Feedback.
// Speichert in derselben Form wie die bisherige App (src/domain/documents.ts), mit Versionsverlauf.
const fmt = (n: number) => n.toLocaleString(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const day = (raw: unknown) => { const d = new Date(String(raw || '')); return isNaN(d.getTime()) ? '' : d.toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) }
const named = (doc: AppraisalDoc | undefined) => ((doc && Array.isArray(doc.goals) ? doc.goals : []) as { name?: unknown }[]).filter((g) => g && String(g.name || '').trim()).length

function Form({ ctx: initial }: { ctx: FormContext }) {
  const t = useTexts()
  const f = t.form, r = t.form.review
  const labels = formTexts(useLang())
  const router = useRouter()
  const { user, roles } = useAuth()
  const [ctx, setCtx] = useState(initial)
  const [s, setS] = useState<ReviewState>(() => reviewStateFrom(initial))
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [ask, setAsk] = useState<null | 'blocked' | 'complete' | 'reopen' | 'leave' | 'replace'>(null)
  const [linked, setLinked] = useState<{ agreement?: AppraisalDoc; self?: AppraisalDoc } | null>(null)
  const [taken, setTaken] = useState(false)
  const autoApplied = useRef(false)
  useDirtyGuard(dirty)

  // Jahr der Beurteilung: bei einer bestehenden Unterlage ihr Beurteilungsjahr, sonst das Jahr aus der Adresse
  const year = initial.existing ? cycleYear(initial.existing) : docYear({ id: '', period: initial.period })
  const who = String(ctx.employee.name || s.formData.employee || '')

  // Verknüpfte Unterlagen desselben Jahres: Zielvereinbarung (Grundlage der Ziele) und Selbstreflexion (zum Vergleich)
  useEffect(() => {
    let alive = true
    fetchMemberDocs(initial.employee.id).then((docs) => {
      if (!alive) return
      const st = memberStatus(initial.employee, year, docs)
      setLinked({ agreement: st.goalsForReview, self: st.selfDigital })
    }).catch(() => { if (alive) setLinked({}) })
    return () => { alive = false }
  }, [initial.employee, year])

  // Neue Beurteilung ohne eigene Ziele: Ziele der Vereinbarung einmalig vorbelegen (bestehende Entwürfe nie verändern)
  useEffect(() => {
    if (!linked?.agreement || autoApplied.current || initial.existing) return
    autoApplied.current = true
    setS((old) => (old.goals.some((g) => String(g.name || '').trim()) ? old : { ...old, goals: agreementGoalsAsRows(linked.agreement, old.goals) }))
    setTaken(true)
  }, [linked, initial.existing])

  const change = (patch: Partial<ReviewState>) => { setS((old) => ({ ...old, ...patch })); setDirty(true) }
  const fd = (patch: Partial<ReviewState['formData']>) => change({ formData: { ...s.formData, ...patch } })
  const rate = (key: 'core' | 'lead', i: number, patch: Partial<Rated>) => change({ [key]: s[key].map((c, k) => (k === i ? { ...c, ...patch } : c)) } as Partial<ReviewState>)
  const measure = (i: number, patch: Partial<DevMeasure>) => change({ devPlan: s.devPlan.map((d, k) => (k === i ? { ...d, ...patch } : d)) })
  const scores = reviewScores(s)
  const check = completionCheck('review', s.goals, s.devPlan)
  const history = Array.isArray(ctx.existing?.versionHistory) ? ctx.existing.versionHistory.length : 0

  // Vorschlag der Zielerreichung aus dem letzten gemessenen Zwischenstand (nur messbare Ziele; nur solange der
  // Bogen einen anderen Wert trägt). Übernommen wird erst auf Knopfdruck.
  const suggestions = goalRows(linked?.agreement).filter((row) => row.measure && row.pct !== null && s.goals.some((g) => String(g.name || '').trim() === row.name && Number(g.achievement) !== row.pct))
    .map((row) => ({ name: row.name, pct: row.pct!, at: row.history.find((c) => c.value !== undefined)!.at }))
  const takeGoals = () => {
    setAsk(null)
    const rows = agreementGoalsAsRows(linked?.agreement, s.goals)
    change({ goals: rows })
    setTaken(true)
    useUiStore.getState().showToast(r.take.toast(rows.length), 'success')
  }

  // HR ändert eine abgeschlossene Beurteilung einer anderen Führungskraft: Bei inhaltlicher Änderung ist eine Begründung Pflicht
  // Abgeschlossenes Jahr: ansehen ja, ändern nur HR
  const locked = !canWriteYear(year, useClosedYears(user?.uid).years, roles.includes('hr'))
  const hrEdit = roles.includes('hr') && !!ctx.existing && ctx.existing.status === 'completed' && ctx.existing.userId !== user?.uid
  const [reasonFor, setReasonFor] = useState<DocStatus | null>(null)
  const [reason, setReason] = useState('')
  async function save(status: DocStatus, why?: string) {
    if (locked) { useUiStore.getState().showToast(f.locked.blocked(year), 'error'); return }
    if (!user) return
    setAsk(null)
    if (hrEdit && !why && reviewContentChanged(ctx.existing!, buildReviewDoc(ctx, s, status))) { setReason(''); setReasonFor(status); return }
    setReasonFor(null)
    setSaving(true)
    try {
      const saved = await saveDocument(buildReviewDoc(ctx, s, status, new Date(), why ? { reason: why, by: user.email || '' } : undefined), user)
      if (why) void logHrChange(user, saved, why, ctx.existing)
      setDirty(false)
      if (status === 'draft') {
        setCtx({ ...ctx, appraisalId: saved.id, existing: saved })
        useUiStore.getState().showToast(f.savedDraft(f.reviewName, who, new Date().toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })), 'success')
      } else {
        useUiStore.getState().showToast(f.completed(f.reviewName, who), 'success')
        router.push('/team')
      }
    } catch (err) {
      const code = (err as { code?: string }).code
      useUiStore.getState().showToast(code === 'permission-denied' ? f.denied : code === 'unavailable' || (typeof navigator !== 'undefined' && navigator.onLine === false) ? f.offline : f.notSaved, 'error')
    } finally { setSaving(false) }
  }

  const selfScores = (key: 'selfCoreScores' | 'selfLeaderScores') => ((linked?.self?.[key] && typeof linked.self[key] === 'object' ? linked.self[key] : {}) as Record<string, unknown>)
  const selfComments = (key: 'selfCoreComments' | 'selfLeaderComments') => ((linked?.self?.[key] && typeof linked.self[key] === 'object' ? linked.self[key] : {}) as Record<string, unknown>)

  const bonus = bonusPayout(s.goals, s.formData.plannedBonus)
  const eur = (v: number) => `${Math.round(v).toLocaleString(locale())} €`
  const selfWish = String(((linked?.self?.formData || {}) as Record<string, unknown>).wishesNextYear || '').trim()
  const competencies = (key: 'core' | 'lead', names: string[]) => (
    <ol className="divide-y divide-line" data-testid={`comp-${key}`}>
      {s[key].map((c, i) => {
        const self = Number(selfScores(key === 'core' ? 'selfCoreScores' : 'selfLeaderScores')[c.id]) || 0
        const selfNote = String(selfComments(key === 'core' ? 'selfCoreComments' : 'selfLeaderComments')[c.id] || '').trim()
        return (
          <li key={c.id} data-comp={c.id} className="py-4 first:pt-0 last:pb-0">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-ink">{names[i]}</div>
                <p className="mt-0.5 text-sm text-ink-60" data-testid="anchor">{labels.anchors[c.id as keyof typeof labels.anchors]?.[c.rating - 1] || ''}</p>
              </div>
              <LevelPicker label={r.rating(names[i])} value={c.rating} onChange={(n) => rate(key, i, { rating: n })} />
            </div>
            {self > 0 && (
              <p className="mt-2 inline-flex flex-wrap items-center gap-2 text-sm text-ink-60" data-testid="self-rating">
                <Chip tone="brand">{r.self.label}: {self}</Chip>{selfNote && <span className="min-w-0">„{selfNote}“</span>}
              </p>
            )}
            {self > 0 && Math.abs(c.rating - self) >= 2 && <p className="mt-1 text-xs text-warn" data-testid="deviation">{f.deviation(Math.abs(c.rating - self))}</p>}
            <Field className="mt-2" label={r.comment} optional={f.fields.optional} rows={2} value={c.comment} onChange={(v) => rate(key, i, { comment: v })} />
          </li>
        )
      })}
    </ol>
  )

  const result = (
    <Pane>
      <PaneHeader title={r.sections.result} />
      <div className="p-4" aria-live="polite">
        <div className="text-center">
          <div className="eyebrow">GPS</div>
          <div className="mt-1 text-[44px] font-semibold leading-none tracking-[-.02em] tnum text-nw-blue" data-testid="review-gps">{fmt(scores.gps)}</div>
        </div>
        <dl className="mt-4 space-y-2 border-t border-line pt-3 text-sm">
          <div className="flex items-baseline justify-between gap-3"><dt className="text-ink-60">{t.gps.was}</dt><dd className="font-semibold tnum text-ink" data-testid="review-was">{fmt(scores.was)}</dd></div>
          <div className="flex items-baseline justify-between gap-3"><dt className="text-ink-60">{t.gps.wie}</dt><dd className="font-semibold tnum text-ink" data-testid="review-wie">{fmt(scores.wieCore)}</dd></div>
          {s.isLeader && <div className="flex items-baseline justify-between gap-3"><dt className="text-ink-60">{t.gps.wieLead}</dt><dd className="font-semibold tnum text-ink">{fmt(scores.wieLead)}</dd></div>}
        </dl>
        <Link href="/wissen/gps" className="mt-3 inline-flex items-center gap-1 rounded-sm text-sm font-medium text-nw-blue underline-offset-2 hover:underline">{t.knowledge.gps.title}<Icon name="arrow-right" size={14} /></Link>
        {history > 0 && (
          <details className="mt-3 border-t border-line pt-3 text-xs text-ink-60" data-testid="review-versions">
            <summary className="cursor-pointer">{r.versions(history)}</summary>
            <ol className="mt-2 space-y-1.5">
              {(ctx.existing!.versionHistory as Record<string, unknown>[]).map((v, i) => (
                <li key={i}>
                  <span className="tnum text-ink">{f.versions.row(day(v.savedAt), fmt(Number(v.gpsScore) || 0))}</span>
                  {v.changeReason ? <span className="block text-ink" data-testid="version-reason">{f.versions.byHr(String(v.changedBy || ''), String(v.changeReason))}</span> : null}
                </li>
              ))}
            </ol>
          </details>
        )}
      </div>
    </Pane>
  )

  return (
    <>
      <PageHeader title={f.reviewTitle(year)} meta={<><span className="font-medium text-ink">{who}</span>{ctx.employee.position && <><span aria-hidden>·</span><span>{ctx.employee.position}</span></>}</>} actions={<StatusChip status={ctx.existing?.status as string | undefined} />} />
      {locked && <div role="status" data-testid="year-locked" className="mb-4 flex items-start gap-2 rounded-lg border border-warn/30 bg-white px-3 py-2.5 text-sm text-ink"><Icon name="lock" size={16} className="mt-0.5 shrink-0" /><span><span className="font-semibold">{f.locked.title(year)}.</span> {f.locked.text}</span></div>}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0">
          <StepFlow steps={[f.sections.talk, f.sections.goals, r.sections.comps, r.sections.strengths, r.sections.career, r.sections.feedback]}>
          <Section n={1} title={f.sections.talk} testid="sec-talk">
            <div className="grid gap-3 md:grid-cols-2">
              <Field label={f.fields.employee} value={s.formData.employee} onChange={(v) => fd({ employee: v })} />
              <Field label={f.fields.position} value={s.formData.position} onChange={(v) => fd({ position: v })} />
              <Field label={f.fields.manager} value={s.formData.manager} onChange={(v) => fd({ manager: v })} />
              <Field label={f.fields.date} type="date" value={s.formData.date} onChange={(v) => fd({ date: v })} />
              <Field label={f.fields.bonus} optional={f.fields.optional} inputMode="decimal" value={s.formData.plannedBonus} onChange={(v) => fd({ plannedBonus: v })} />
            </div>
            {linked && (
              <p className="mt-3 flex items-start gap-2 text-sm text-ink-60" data-testid="self-note">
                <Icon name="info" size={16} className="mt-0.5 shrink-0" />
                {!linked.self ? r.self.none : linked.self.status === 'draft' ? r.self.draft(day(linked.self.updatedAt || linked.self.createdAt)) : r.self.has(day(linked.self.submittedAt || linked.self.updatedAt || linked.self.createdAt))}
              </p>
            )}
          </Section>

          <Section n={2} title={f.sections.goals} hint={r.hints.goals} testid="sec-goals">
            {linked && (
              <div data-testid="take-goals" className={`mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3 py-2.5 ${linked.agreement ? 'border-nw-blue-25 bg-nw-blue-06' : 'border-warn/30 bg-white'}`}>
                <span className="text-sm text-ink">
                  {!linked.agreement ? r.take.none(year) : taken ? r.take.taken(docYear(linked.agreement)) : r.take.has(docYear(linked.agreement), named(linked.agreement))}
                </span>
                {linked.agreement && !taken && <Button size="sm" onClick={() => (s.goals.some((g) => String(g.name || '').trim()) ? setAsk('replace') : takeGoals())}>{r.take.button}</Button>}
              </div>
            )}
            <GoalsEditor goals={s.goals} onChange={(goals) => change({ goals })} withAchievement />
            {suggestions.length > 0 && (
              <ul className="mt-3 space-y-2" data-testid="goal-suggestions">
                {suggestions.map((x) => (
                  <li key={x.name} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-nw-blue-25 bg-nw-blue-06 px-3 py-2 text-sm text-ink">
                    <span><span className="font-medium">{x.name}:</span> {t.progress.suggest(x.pct, day(x.at))}</span>
                    <Button size="sm" aria-label={`${t.progress.suggestTake}: ${x.name}`} onClick={() => change({ goals: s.goals.map((g) => (String(g.name || '').trim() === x.name ? { ...g, achievement: x.pct } : g)) })}>{t.progress.suggestTake}</Button>
                  </li>
                ))}
              </ul>
            )}
            {bonus.planned > 0 && s.goals.length > 0 && (
              <div className="mt-4 rounded-lg border border-line p-3" data-testid="bonus-calc">
                <h3 className="mb-2 text-sm font-semibold text-nw-blue">{f.bonusCalc.title}</h3>
                <div className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-nw-blue" tabIndex={0}>
                  <table className="w-full text-sm">
                    <thead><tr className="border-b border-line text-left text-xs text-ink-60"><th scope="col" className="py-1.5 pr-2 font-medium">{f.bonusCalc.goal}</th><th scope="col" className="px-2 py-1.5 text-right font-medium">{f.bonusCalc.weight}</th><th scope="col" className="px-2 py-1.5 text-right font-medium">{f.bonusCalc.share}</th><th scope="col" className="px-2 py-1.5 text-right font-medium">{f.bonusCalc.achieved}</th><th scope="col" className="py-1.5 pl-2 text-right font-medium">{f.bonusCalc.payout}</th></tr></thead>
                    <tbody>{bonus.rows.map((b, i) => <tr key={i} className="border-b border-line last:border-0"><th scope="row" className="py-1.5 pr-2 text-left font-normal text-ink">{b.name || f.goal.n(i + 1)}</th><td className="px-2 py-1.5 text-right tnum text-ink-60">{b.weight} %</td><td className="px-2 py-1.5 text-right tnum text-ink-60">{eur(b.share)}</td><td className="px-2 py-1.5 text-right tnum text-ink-60">{b.achievement} %</td><td className="py-1.5 pl-2 text-right font-semibold tnum text-ink">{eur(b.payout)}</td></tr>)}</tbody>
                  </table>
                </div>
                <p className="mt-2 flex flex-wrap justify-between gap-2 text-sm"><span className="text-ink-60">{f.bonusCalc.planned}: <span className="tnum">{eur(bonus.planned)}</span></span><span className="font-semibold text-nw-blue" data-testid="bonus-total">{f.bonusCalc.total}: <span className="tnum">{eur(bonus.total)} ({Math.round(bonus.percent)} %)</span></span></p>
                <p className="mt-1 text-xs text-ink-60">{f.bonusCalc.note}</p>
              </div>
            )}
          </Section>

          <Section n={3} title={r.sections.comps} hint={r.hints.comps} testid="sec-comps">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-nw-blue">{t.gps.core}</h3>
              <Link href="/wissen/kompetenzen" target="_blank" className="rounded-sm text-sm font-medium text-nw-blue underline-offset-2 hover:underline">{r.anchors}</Link>
            </div>
            {competencies('core', t.gps.coreNames)}
            <div className="mt-4 border-t border-line pt-4">
              <Toggle checked={s.isLeader} onChange={(v) => change({ isLeader: v })} label={t.gps.leader} />
              <p className="mt-1 text-xs text-ink-60">{t.gps.leaderHint}</p>
              {s.isLeader && <div className="mt-4"><h3 className="mb-2 text-sm font-semibold text-nw-blue">{t.gps.lead2}</h3>{competencies('lead', t.gps.leadNames)}</div>}
            </div>
          </Section>

          <div className="mb-5 lg:hidden">{result}</div>

          <Section n={4} title={r.sections.strengths} testid="sec-strengths">
            <div className="grid gap-3">
              <Field label={labels.strengthsProfessional} rows={3} value={s.formData.strengths1} onChange={(v) => fd({ strengths1: v })} />
              <Field label={labels.strengthsPersonal} rows={3} value={s.formData.strengths2} onChange={(v) => fd({ strengths2: v })} />
            </div>
            <h3 className="mb-1 mt-5 text-sm font-semibold text-nw-blue">{r.measure.title}</h3>
            <p className="mb-3 text-sm text-ink-60">{labels.devIntro}</p>
            <ol className="space-y-3" data-testid="measures">
              {s.devPlan.map((d, i) => (
                <li key={d.id} className="rounded-lg border border-line p-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="eyebrow">{r.measure.n(i + 1)}</span>
                    <Button variant="ghost" size="sm" icon="trash" iconOnly aria-label={r.measure.remove(i + 1)} title={r.measure.remove(i + 1)} onClick={() => change({ devPlan: s.devPlan.filter((_, k) => k !== i) })} />
                  </div>
                  <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_200px_170px]">
                    <Field label={r.measure.measure} value={d.measure || ''} onChange={(v) => measure(i, { measure: v })} />
                    <Field label={r.measure.responsible} value={d.responsible || ''} onChange={(v) => measure(i, { responsible: v })} />
                    <Field label={r.measure.deadline} type="date" value={d.deadline || ''} onChange={(v) => measure(i, { deadline: v })} />
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-3"><Button icon="plus" onClick={() => change({ devPlan: [...s.devPlan, { id: Date.now(), measure: '', responsible: '', deadline: '' }] })}>{r.measure.add}</Button></div>
          </Section>

          <Section n={5} title={r.sections.career} hint={labels.careerIntro} testid="sec-career">
            <ul className="grid gap-2 sm:grid-cols-2">
              {labels.careerOptions.map((label, i) => (
                <li key={label}>
                  <label className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg border border-line px-3 py-2 text-sm text-ink transition-colors duration-150 hover:border-nw-blue-25">
                    <input type="checkbox" className="h-4 w-4 accent-[#232f89]" checked={!!s.careerChecks[i]} onChange={(e) => change({ careerChecks: Array.from({ length: Math.max(s.careerChecks.length, i + 1) }, (_, k) => (k === i ? e.target.checked : !!s.careerChecks[k])) })} />
                    {label}
                  </label>
                </li>
              ))}
            </ul>
            <Field className="mt-3" label={labels.comments} rows={2} value={s.formData.careerComment} onChange={(v) => fd({ careerComment: v })} />
            {selfWish && selfWish !== String(s.formData.wishesNextYear || '') && (
              <div className="mt-3 flex flex-wrap items-start justify-between gap-2 rounded-lg border border-nw-blue-25 bg-nw-blue-06 px-3 py-2 text-sm" data-testid="self-wish">
                <span className="min-w-0 text-ink"><span className="font-medium">{f.wishes.fromSelf}:</span> <span className="whitespace-pre-wrap">{selfWish}</span></span>
                <Button size="sm" onClick={() => fd({ wishesNextYear: selfWish })}>{f.wishes.take}</Button>
              </div>
            )}
            <Field className="mt-3" label={f.wishes.label} optional={f.fields.optional} rows={2} value={String(s.formData.wishesNextYear || '')} onChange={(v) => fd({ wishesNextYear: v })} />
          </Section>

          <Section n={6} title={r.sections.feedback} hint={labels.feedbackIntro} testid="sec-feedback">
            <div className="grid gap-3">
              {(['feedbackQ1', 'feedbackQ2', 'feedbackQ3', 'feedbackQ4', 'feedbackQ5', 'feedbackQ6'] as const).map((q) => (
                <Field key={q} label={labels[q]} rows={2} value={String(s.formData[q] ?? '')} onChange={(v) => fd({ [q]: v })} />
              ))}
              <div>
                <div className="dlg-label">{labels.feedbackQ7}</div>
                <LevelPicker label={labels.feedbackQ7} value={Number(s.formData.feedbackQ7) || 0} onChange={(n) => fd({ feedbackQ7: n })} />
              </div>
            </div>
          </Section>
          </StepFlow>
          <InternalNote appraisalId={ctx.appraisalId} employeeId={String(ctx.employee.id || '')} saved={!!ctx.existing} />
        </div>

        <aside className="hidden lg:sticky lg:top-6 lg:block lg:self-start">{result}</aside>
      </div>

      <FormBar dirty={dirty} saving={saving} onDraft={() => (ctx.existing?.status === 'completed' ? setAsk('reopen') : save('draft'))} onComplete={() => setAsk(check.blockedTotal !== null ? 'blocked' : 'complete')} onClose={() => (dirty ? setAsk('leave') : router.push('/team'))} />

      {ask === 'blocked' && <Confirm title={f.check.blockedTitle} text={f.check.blockedText(check.blockedTotal ?? 0)} note={f.check.blockedNote} okLabel={f.check.understood} cancelLabel={f.check.keep} onOk={() => setAsk(null)} onCancel={() => setAsk(null)} />}
      {ask === 'complete' && (() => { const gaps = gapTexts(check, f.check); return <Confirm title={f.check.title(f.reviewName)} text={gaps.length ? f.check.open : undefined} items={gaps} okLabel={gaps.length ? f.check.anyway : f.complete} cancelLabel={f.check.keep} onOk={() => save('completed')} onCancel={() => setAsk(null)} /> })()}
      {ask === 'reopen' && <Confirm danger title={f.reopen.title} text={f.reopen.text} okLabel={f.reopen.ok} onOk={() => save('draft')} onCancel={() => setAsk(null)} />}
      {ask === 'leave' && <Confirm danger title={f.leave.title} text={f.leave.text} okLabel={f.leave.ok} cancelLabel={f.leave.keep} onOk={() => { setDirty(false); router.push('/team') }} onCancel={() => setAsk(null)} />}
      {reasonFor && (
        <Modal title={f.reason.title} onClose={() => setReasonFor(null)}>
          <p className="text-sm text-ink-60">{f.reason.text}</p>
          <label htmlFor="change-reason" className="dlg-label mt-3">{f.reason.label}</label>
          <textarea id="change-reason" rows={3} className="dlg-input w-full" value={reason} onChange={(e) => setReason(e.target.value)} />
          <DialogButtons okLabel={f.reason.ok} okDisabled={!cleanReason(reason)} onOk={() => save(reasonFor, cleanReason(reason)!)} onCancel={() => setReasonFor(null)} />
        </Modal>
      )}
      {ask === 'replace' && <Confirm title={r.take.replaceTitle} text={r.take.replaceText} okLabel={r.take.replaceOk} onOk={takeGoals} onCancel={() => setAsk(null)} />}
    </>
  )
}

export function ReviewFormScreen() {
  const load = useFormContext('review')
  if (load.status === 'loading') return <div aria-busy="true" className="space-y-3"><Skeleton className="h-10 w-1/2" /><Skeleton className="h-40 w-full" /><Skeleton className="h-64 w-full" /></div>
  if (load.status !== 'ready') return <FormNotice kind={load.status} />
  return <Form key={load.stamp} ctx={load.ctx} />
}
