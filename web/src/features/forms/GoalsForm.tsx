'use client'
import { canWriteYear } from '@/domain/notes'
import { Icon } from '@/ui/components/Icon'
import { useClosedYears } from '@/data/notes'
import { fetchMemberDocs } from '@/data/memberDocs'
import { devGoalsFromMeasures, missingMeasures, latestReview, measuresOf, type DevMeasure } from '@/domain/documents'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/features/auth/auth'
import { ChangedMeanwhile, DeletedMeanwhile, saveDocument } from '@/data/documents'
import { buildGoalsDoc, completionCheck, displayNameOf, goalsStateFrom, type DevGoal, type DocStatus, type FormContext, type GoalsState } from '@/domain/documents'
import { docYear } from '@/domain/placement'
import { goalsOpenSteps } from '@/domain/flowOpen'
import { locale, useTexts } from '@/i18n'
import { Button } from '@/ui/components/Button'
import { PageHeader, Skeleton } from '@/ui/components/Layout'
import { useUiStore } from '@/state/uiStore'
import { useTeamHref } from '@/state/teamNav'
import { DocReader } from '@/features/reader/DocReader'
import { PdfButton, Confirm, Field, FormBar, FormNotice, GoalsEditor, Section, StatusChip, gapTexts, leaveForm, sectionGaps, useDirtyGuard, useLeaveSave, StepFlow } from './parts'
import { useFormContext, type GoalsHint } from './useFormContext'
import { DeletedDialog } from './DeletedDialog'
import { KiOpen, KiProvider, useKiForm } from '@/features/ki/Ki'
import { isReadOnly } from '@/data/write'
import { teamLeaveSave } from '@/domain/leaveSave'
import { goalsFor, goalsRaceCheck, kiNames } from '@/domain/goalsBackfill'
import { findGoalsOnServer } from '@/data/goalsBackfill'
import { formHref } from '@/domain/teamView'
import type { AppraisalDoc } from '@/domain/placement'
import { OwnerNote } from './OwnerNote'
import { GoalsOpenedNote, GoalsRaceDialog } from './GoalsCheck'

// Zielvereinbarung: Gesprächsdaten, Ziele mit Gewichten, Entwicklungsziele. Speichert in derselben Form wie die
// bisherige App (src/domain/documents.ts); Maßnahmen aus einer früheren Fassung (devPlan) bleiben unverändert erhalten.
const CATS = ['skill', 'leadership', 'certification', 'career', 'soft'] as const

function Form({ ctx: initial, hint }: { ctx: FormContext; hint?: GoalsHint }) {
  const t = useTexts()
  const f = t.form
  const router = useRouter()
  // Zurück in die Team-Liste mit dem zuletzt gewählten Jahr und Filter (U02)
  const teamHref = useTeamHref()
  const { user, roles } = useAuth()
  const [ctx, setCtx] = useState(initial)
  const [s, setS] = useState<GoalsState>(() => goalsStateFrom(initial))
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [savedAt, setSavedAt] = useState('')
  const [ask, setAsk] = useState<null | 'blocked' | 'complete' | 'reopen'>(null)
  const [paper, setPaper] = useState(false)
  useDirtyGuard(dirty)
  // Maßnahmen aus der letzten Beurteilung (nur lesen), zum Übernehmen als Entwicklungsziele
  const [measures, setMeasures] = useState<DevMeasure[]>([])
  const memberId = String(initial.employee.id || '')
  useEffect(() => {
    let alive = true
    if (!memberId) return
    fetchMemberDocs(memberId).then((docs) => { if (alive) setMeasures(measuresOf(latestReview(docs))) }, () => {})
    return () => { alive = false }
  }, [memberId])

  const change = (patch: Partial<GoalsState>) => { setS((old) => ({ ...old, ...patch })); setDirty(true) }
  const fd = (patch: Partial<GoalsState['formData']>) => change({ formData: { ...s.formData, ...patch } })
  const dev = (i: number, patch: Partial<DevGoal>) => change({ devGoals: s.devGoals.map((d, k) => (k === i ? { ...d, ...patch } : d)) })
  const year = docYear({ id: '', period: ctx.period })
  const who = String(ctx.employee.name || s.formData.employee || '')
  const check = completionCheck('goals', s.goals, s.devGoals)

  const locked = !canWriteYear(year, useClosedYears(user?.uid).years, roles.includes('hr'))
  const [conflict, setConflict] = useState<{ status: DocStatus; by: string; at: string } | null>(null)
  // Inzwischen gelöscht G2: Die geöffnete Unterlage war beim Speichern nicht mehr da (nichts gespeichert). Der Stand bleibt
  // für die Fußleiste, bis wieder gespeichert ist; open zeigt den Hinweis. Beim erneuten Speichern bleibt er offen.
  // again (Nachbesserung nach der Gesamtprüfung): „Erneut speichern“ aus dem offenen Hinweis ging wieder nicht durch.
  const [deleted, setDeleted] = useState<{ status: DocStatus; open: boolean; again?: boolean } | null>(null)
  // Ziele-Nachtrag Z2: inzwischen angelegte digitale Zielvereinbarung (vor dem ersten Schreiben gefunden, nichts gespeichert)
  const [race, setRace] = useState<AppraisalDoc | null>(null)
  // true nur, wenn die Unterlage gespeichert ist (U19: „Speichern und schließen“ wechselt erst dann die Seite)
  async function save(status: DocStatus, force = false): Promise<boolean> {
    if (locked) { useUiStore.getState().showToast(f.locked.blocked(year), 'error'); return false }
    if (!user) return false
    setAsk(null); setConflict(null)
    setSaving(true)
    try {
      // Ziele-Nachtrag Z2: Vor dem ersten Schreiben einer neuen Zielvereinbarung im Namen der Führungskraft noch einmal
      // den Server fragen (auch für „Speichern und schließen“). Gibt es inzwischen eine digitale, wird nichts geschrieben;
      // ein PDF stoppt nicht. Ein Lesefehler landet unten als Meldung, ebenfalls ohne Schreiben.
      if (goalsRaceCheck({ kind: 'goals', existing: ctx.existing, onBehalf: ctx.onBehalf })) {
        const other = goalsFor(await findGoalsOnServer(memberId), ctx.employee, year, ctx.appraisalId).digital
        if (other) { setRace(other); return false }
      }
      const saved = await saveDocument(buildGoalsDoc(ctx, s, status), user, { opened: ctx.existing, force })
      setDirty(false)
      setDeleted(null)
      if (status === 'draft') {
        setCtx({ ...ctx, appraisalId: saved.id, existing: saved })
        const at = new Date().toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })
        setSavedAt(at)
        useUiStore.getState().showToast(f.savedDraft(f.goalsName, who, at), 'success')
      } else {
        useUiStore.getState().showToast(f.completed(f.goalsName, who), 'success')
        router.push(teamHref)
      }
      return true
    } catch (err) {
      // Inzwischen gelöscht G2: Hinweis statt Meldung, die Eingaben bleiben (dirty bleibt)
      if (err instanceof DeletedMeanwhile) { setDeleted((d) => ({ status, open: true, again: !!d?.open })); return false }
      // Die Unterlage gibt es nachweislich (wieder): kein „Inzwischen gelöscht“ mehr in der Fußleiste
      if (err instanceof ChangedMeanwhile) { setDeleted(null); setConflict({ status, by: err.by, at: new Date(err.at).toLocaleString(locale(), { dateStyle: 'short', timeStyle: 'short' }) }); return false }
      const code = (err as { code?: string }).code
      // Andere Fehler: Hinweis zu, damit die Meldung zu sehen ist; der Stand in der Fußleiste bleibt
      setDeleted((d) => (d ? { ...d, open: false } : d))
      useUiStore.getState().showToast(code === 'permission-denied' ? f.denied : code === 'unavailable' || (typeof navigator !== 'undefined' && navigator.onLine === false) ? f.offline : f.notSaved, 'error')
      return false
    } finally { setSaving(false) }
  }

  // „Speichern und schließen“ in der Rückfrage der Hülle (U19), nur im einfachen Entwurfsfall: nicht abgeschlossen
  // (dort fragt „wieder öffnen?“), Jahr offen, keine Leseprobe. Gespeichert wird mit demselben save('draft') wie
  // „Entwurf speichern“. Läuft schon ein Speichern, wartet useLeaveSave zuerst dessen Ergebnis ab (sonst gäbe es eine
  // Doppel-Unterlage, N2a). Bei Zeitablauf liefert es 'timeout'; die Meldung zeigt die Hülle, aber nur, solange die
  // Rückfrage noch auf diesen Lauf wartet und der Bogen offen ist (N3).
  const leave = useRef({ saving, save })
  useEffect(() => { leave.current = { saving, save } })
  useLeaveSave(teamLeaveSave({ locked, status: ctx.existing?.status, readOnly: isReadOnly() }),
    () => leave.current.saving, () => leave.current.save('draft'))

  // Stand des Bogens als Text für den KI-Assistenten. Ohne Bonus und ohne Kennungen; Namen ersetzt der Server.
  useKiForm(() => {
    const p = t.ki.coach.parts, c = t.ki.copilot
    return [
      `${p.person}: ${who}`, ctx.employee.position ? `${p.position}: ${ctx.employee.position}` : '',
      `${p.goals}:`, ...s.goals.filter((g) => String(g.name || '').trim()).map((g, i) => `${i + 1}. ${String(g.name)} | ${c.target}: ${String(g.target || '-')} | ${c.weight}: ${String(g.weight ?? '-')} %`),
      ...(s.devGoals.some((d) => String(d.name || '').trim()) ? [`${f.sections.devGoals}:`, ...s.devGoals.filter((d) => String(d.name || '').trim()).map((d) => `- ${d.name}${d.target ? ` | ${f.dev.target}: ${d.target}` : ''}${d.deadline ? ` | ${f.dev.deadline}: ${d.deadline}` : ''}`)] : []),
    ].filter(Boolean).join('\n')
  }, false, memberId, String(year))
  const onDraft = () => (ctx.existing?.status === 'completed' ? setAsk('reopen') : save('draft'))
  const onComplete = () => setAsk(check.blockedTotal !== null ? 'blocked' : 'complete')
  const onClose = () => leaveForm(dirty, teamHref, (h) => router.push(h))

  if (paper && ctx.existing) return <DocReader doc={ctx.existing} kind="goals" year={year} title={`${f.goalsTitle(year)} · ${who}`} onBack={() => setPaper(false)} />

  return (
    <>
      <PageHeader title={f.goalsTitle(year)} meta={<><span className="font-medium text-ink">{who}</span>{ctx.employee.position && <><span aria-hidden>·</span><span>{ctx.employee.position}</span></>}</>} actions={<><PdfButton saved={!!ctx.existing} dirty={dirty} onOpen={() => setPaper(true)} /><KiOpen /><StatusChip status={ctx.existing?.status as string | undefined} /></>} />
      {locked && <div role="status" data-testid="year-locked" className="mb-4 flex items-start gap-2 rounded-lg border border-warn/30 bg-white px-3 py-2.5 text-sm text-ink"><Icon name="lock" size={16} className="mt-0.5 shrink-0" /><span><span className="font-semibold">{f.locked.title(year)}.</span> {f.locked.text}</span></div>}
      {/* Ziele-Nachtrag Z1: wem die neue Zielvereinbarung gehört (nur im Namen der Führungskraft, nur mit Schalter) */}
      <OwnerNote kind="goals" ctx={ctx} />
      {/* Ziele-Nachtrag Z2: vorhandene geöffnet bzw. nur ein PDF (Hinweis, kein Stopp; entfällt, sobald die digitale gespeichert ist) */}
      {hint === 'goals-opened' && <GoalsOpenedNote year={year} />}
      {hint === 'goals-pdf' && !ctx.existing && !isReadOnly() && <FormNotice kind="pdf" />}

      {/* „noch offen“ nur, solange sich der Bogen bearbeiten lässt (N2b): nicht im gesperrten Jahr, nicht in der Leseprobe */}
      <StepFlow steps={[f.sections.talk, f.sections.goals, f.sections.devGoals]} open={locked || isReadOnly() ? undefined : goalsOpenSteps(check)} gaps={locked || isReadOnly() ? undefined : sectionGaps(check, f.check, 3)}>
      <Section n={1} title={f.sections.talk} testid="sec-talk">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label={f.fields.employee} value={s.formData.employee} onChange={(v) => fd({ employee: v })} />
          <Field label={f.fields.position} value={s.formData.position} onChange={(v) => fd({ position: v })} />
          <Field label={f.fields.manager} value={s.formData.manager} onChange={(v) => fd({ manager: v })} />
          <Field label={f.fields.date} type="date" value={s.formData.date} onChange={(v) => fd({ date: v })} />
          <Field label={f.fields.bonus} optional={f.fields.optional} inputMode="decimal" value={s.formData.plannedBonus} onChange={(v) => fd({ plannedBonus: v })} />
        </div>
      </Section>

      <Section n={2} title={f.sections.goals} hint={f.hints.goals} testid="sec-goals">
        <GoalsEditor goals={s.goals} onChange={(goals) => change({ goals })} bonus={parseFloat(String(s.formData.plannedBonus)) || 0} />
      </Section>

      <Section n={3} title={f.sections.devGoals} hint={f.hints.devGoals} testid="sec-dev">
        {measures.length > 0 && (
          <div className="mb-4 rounded-lg border border-nw-blue-25 bg-nw-blue-06 px-3 py-2.5" data-testid="take-measures">
            <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-semibold text-ink">{f.measures.title}</span><Button size="sm" onClick={() => { const add = missingMeasures(s.devGoals, measures); if (!add.length) return useUiStore.getState().showToast(f.measures.none, 'info'); change({ devGoals: devGoalsFromMeasures(s.devGoals, add) }); useUiStore.getState().showToast(f.measures.done(add.length), 'success') }}>{f.measures.take}</Button></div>
            <p className="mt-1 text-sm text-ink-60">{f.measures.text}</p>
            <ul className="mt-2 list-disc pl-5 text-sm text-ink">{measures.map((d, i) => <li key={i}>{d.measure}{d.responsible ? ` · ${f.measures.responsible}: ${d.responsible}` : ''}{d.deadline ? ` · ${f.measures.until} ${new Date(d.deadline).toLocaleDateString(locale())}` : ''}</li>)}</ul>
          </div>
        )}
        <ol className="space-y-3">
          {s.devGoals.map((d, i) => (
            <li key={d.id} className="rounded-lg border border-line p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="eyebrow">{f.dev.n(i + 1)}</span>
                <Button variant="ghost" size="sm" icon="trash" iconOnly aria-label={f.dev.remove(i + 1)} title={f.dev.remove(i + 1)} onClick={() => change({ devGoals: s.devGoals.filter((_, k) => k !== i) })} />
              </div>
              <div className="grid gap-3 md:grid-cols-[240px_170px_minmax(0,1fr)]">
                <Field line className="col-span-full" label={f.dev.name} value={d.name || ''} onChange={(v) => dev(i, { name: v })} />
                <Field line="ki" context={f.dev.n(i + 1)} className="col-span-full" label={f.dev.target} value={d.target || ''} onChange={(v) => dev(i, { target: v })} />
                <div>
                  <label htmlFor={`dev-cat-${d.id}`} className="dlg-label">{f.dev.category}</label>
                  <select id={`dev-cat-${d.id}`} value={d.category || 'skill'} onChange={(e) => dev(i, { category: e.target.value })} className="dlg-input w-full">
                    {CATS.map((c) => <option key={c} value={c}>{f.dev.cats[c]}</option>)}
                  </select>
                </div>
                <Field label={f.dev.deadline} type="date" value={d.deadline || ''} onChange={(v) => dev(i, { deadline: v })} />
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-3"><Button icon="plus" onClick={() => change({ devGoals: [...s.devGoals, { id: Date.now(), name: '', target: '', deadline: '', category: 'skill' }] })}>{f.dev.add}</Button></div>
      </Section>
      </StepFlow>

      <FormBar dirty={dirty} saving={saving} stateText={deleted ? f.deleted.state : undefined} savedText={savedAt ? t.selfForm.savedDraft(savedAt) : undefined} onDraft={onDraft} onComplete={onComplete} onClose={onClose} />

      {ask === 'blocked' && <Confirm title={f.check.blockedTitle} text={f.check.blockedText(check.blockedTotal ?? 0)} note={f.check.blockedNote} okLabel={f.check.understood} cancelLabel={f.check.keep} onOk={() => setAsk(null)} onCancel={() => setAsk(null)} />}
      {ask === 'complete' && (() => { const gaps = gapTexts(check, f.check); return <Confirm title={f.check.title(f.goalsName)} text={gaps.length ? f.check.open : undefined} items={gaps} okLabel={gaps.length ? f.check.anyway : f.complete} cancelLabel={f.check.keep} onOk={() => save('completed')} onCancel={() => setAsk(null)} /> })()}
      {conflict && <Confirm danger title={f.conflict.title} text={f.conflict.text(conflict.by, conflict.at)} okLabel={f.conflict.ok} cancelLabel={f.conflict.cancel} onOk={() => save(conflict.status, true)} onCancel={() => setConflict(null)} />}
      {/* Inzwischen gelöscht G2: „Erneut speichern“ bewusst ohne force (eine erneute Konfliktfrage ist gewollt) */}
      {deleted?.open && <DeletedDialog variant="team" hr={roles.includes('hr')} busy={saving} again={deleted.again} onRetry={() => void save(deleted.status)} onBack={() => setDeleted({ ...deleted, open: false })} />}
      {ask === 'reopen' && <Confirm danger title={f.reopen.title} text={f.reopen.text} okLabel={f.reopen.ok} onOk={() => save('draft')} onCancel={() => setAsk(null)} />}
      {/* Ziele-Nachtrag Z2: „Vorhandene öffnen“ öffnet sie über die Kennung; die Eingaben hier werden bewusst verworfen */}
      {race && <GoalsRaceDialog year={year} onBack={() => setRace(null)} onOpen={() => { const to = formHref('ziele', memberId, year, race.id); setRace(null); setDirty(false); router.replace(to) }} />}
    </>
  )
}

export function GoalsFormScreen() {
  const load = useFormContext('goals')
  const { user } = useAuth()
  if (load.status === 'loading') return <div aria-busy="true" className="space-y-3"><Skeleton className="h-10 w-1/2" /><Skeleton className="h-40 w-full" /><Skeleton className="h-64 w-full" /></div>
  if (load.status !== 'ready') return <FormNotice kind={load.status} />
  // Ziele-Nachtrag Z1: Im Namen der Führungskraft wird zusätzlich der eigene Name ersetzt (sonst wie bisher)
  const names = kiNames({ employeeName: String(load.ctx.employee.name || ''), managerName: load.ctx.managerName, onBehalf: load.ctx.onBehalf, ownName: displayNameOf(user) })
  return <KiProvider kind="goals" copilot names={names}><Form key={load.stamp} ctx={load.ctx} hint={load.hint} /></KiProvider>
}
