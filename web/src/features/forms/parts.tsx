'use client'
import { smartTips } from '@/domain/smart'
import { locale } from '@/i18n'
import { createContext, useContext, useEffect, useId, useState, type ReactNode } from 'react'
import { create } from 'zustand'
import { Segmented } from '@/ui/components/Tabs'
import { useRouter } from 'next/navigation'
import { achievementToLevel } from '@/domain/gps'
import type { CompletionCheck, Goal } from '@/domain/documents'
import { useTexts } from '@/i18n'
import type { Texts } from '@/i18n/de'
import { Chip } from '@/ui/components/Badge'
import { Button } from '@/ui/components/Button'
import { Icon } from '@/ui/components/Icon'
import { EmptyState, Pane } from '@/ui/components/Layout'
import { DialogButtons, Modal } from '@/ui/components/Modal'
import { useFormGuard } from './guard'
import { useUiStore } from '@/state/uiStore'
import { KiSmart, KiWrite } from '@/features/ki/Ki'

// Bausteine der Bögen: Abschnitt, Felder, Ziel-Zeilen mit Gewichts-Leiste, Fußleiste, Nachfragen.

// Geführter Ablauf: Wer mag, füllt den Bogen Schritt für Schritt aus (ein Abschnitt je Bildschirm) statt auf einer
// langen Seite. Die Wahl bleibt gemerkt (Browser-Schlüssel nw_web_form_mode, nur in der neuen App). Alle Abschnitte
// bleiben dabei im Bogen: Es geht nichts verloren, gespeichert und geprüft wird immer der ganze Bogen.
type FlowMode = 'all' | 'steps'
const MODE_KEY = 'nw_web_form_mode'
// Am Handy ist „Schritt für Schritt“ die Vorgabe (ein Abschnitt je Bildschirm), solange niemand selbst gewählt hat
const readMode = (): FlowMode => {
  try {
    if (typeof window === 'undefined') return 'all'
    const kept = window.localStorage.getItem(MODE_KEY)
    if (kept === 'steps' || kept === 'all') return kept
    return window.matchMedia('(max-width: 639px)').matches ? 'steps' : 'all'
  } catch { return 'all' }
}
const useFlowMode = create<{ mode: FlowMode; setMode: (mode: FlowMode) => void }>((set) => ({
  mode: readMode(),
  setMode: (mode) => { try { window.localStorage.setItem(MODE_KEY, mode) } catch { /* ohne Speicher gilt die Wahl bis zum Neuladen */ } set({ mode }) },
}))
const FlowContext = createContext<{ mode: FlowMode; current: number } | null>(null)

export function StepFlow({ steps, children }: { steps: string[]; children: ReactNode }) {
  const t = useTexts().form.flow
  const { mode, setMode } = useFlowMode()
  const [step, setStep] = useState(1)
  const current = Math.min(Math.max(1, step), steps.length)
  const go = (n: number) => { setStep(n); document.getElementById('step-flow')?.scrollIntoView({ block: 'start' }) }
  return (
    <FlowContext.Provider value={{ mode, current }}>
      <div id="step-flow" data-testid="step-flow" className="no-print mb-4 scroll-mt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Segmented size="sm" ariaLabel={t.label} value={mode} onChange={setMode} options={[{ value: 'all', label: t.all }, { value: 'steps', label: t.steps }]} />
          {mode === 'steps' && <span className="text-sm text-ink-60" role="status" data-testid="step-count">{t.count(current, steps.length)}</span>}
        </div>
        {mode === 'steps' && (
          <ol className="mt-3 flex gap-1.5 overflow-x-auto pb-1" aria-label={t.label}>
            {steps.map((title, i) => {
              const n = i + 1, on = n === current
              return (
                <li key={n} className="shrink-0">
                  <button type="button" aria-current={on ? 'step' : undefined} onClick={() => go(n)}
                    className={`flex h-9 items-center gap-2 rounded-lg border px-2.5 text-sm font-medium transition-colors duration-150 ${on ? 'border-nw-blue bg-nw-blue text-white' : 'border-line bg-white text-ink hover:border-nw-blue-25 hover:text-nw-blue'}`}>
                    <span aria-hidden className={`grid h-5 w-5 place-items-center rounded-full text-xs font-semibold tnum ${on ? 'bg-white text-nw-blue' : 'bg-nw-blue-06 text-nw-blue'}`}>{n}</span>{title}
                  </button>
                </li>
              )
            })}
          </ol>
        )}
      </div>
      {children}
      {mode === 'steps' && (
        <div className="no-print mb-5 flex items-center justify-between gap-2" data-testid="step-nav">
          <Button icon="chevron-left" disabled={current <= 1} onClick={() => go(current - 1)}>{t.back}</Button>
          <Button variant="primary" disabled={current >= steps.length} onClick={() => go(current + 1)}>{t.next}</Button>
        </div>
      )}
    </FlowContext.Provider>
  )
}

export function Section({ n, title, hint, children, testid }: { n: number; title: string; hint?: string; children: ReactNode; testid?: string }) {
  const flow = useContext(FlowContext)
  // Im geführten Ablauf ist nur der aktuelle Abschnitt zu sehen; im Druck immer alle
  const away = !!flow && flow.mode === 'steps' && flow.current !== n
  return (
    <div className={away ? 'hidden print:block' : undefined}>
      <Pane as="section" className="mb-5">
        <div data-testid={testid}>
          <div className="flex items-start gap-3 border-b border-line px-4 py-3">
            <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-nw-blue-06 text-sm font-semibold tnum text-nw-blue">{n}</span>
            <div className="min-w-0"><h2 className="text-base font-semibold text-nw-blue">{title}</h2>{hint && <p className="mt-0.5 text-sm text-ink-60">{hint}</p>}</div>
          </div>
          <div className="p-4">{children}</div>
        </div>
      </Pane>
    </div>
  )
}

export function Field({ label, optional, value, onChange, type = 'text', placeholder, className, inputMode, rows, min, max }: {
  label: string; optional?: string; value: string | number; onChange: (v: string) => void
  type?: 'text' | 'date' | 'number'; placeholder?: string; className?: string; inputMode?: 'decimal' | 'numeric'; rows?: number; min?: number; max?: number
}) {
  const id = useId()
  return (
    <div className={rows ? `group relative ${className ?? ''}` : className}>
      <label htmlFor={id} className={rows ? 'dlg-label pr-7' : 'dlg-label'}>{label}{optional && <span className="ml-1 font-normal text-ink-60">{optional}</span>}</label>
      {rows
        ? <><textarea id={id} rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="dlg-input w-full" /><KiWrite value={String(value ?? '')} onApply={onChange} /></>
        : <input id={id} type={type} inputMode={inputMode} min={min} max={max} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="dlg-input w-full" />}
    </div>
  )
}

const weightOf = (g: Goal) => parseFloat(String(g.weight)) || 0

export function WeightBar({ goals }: { goals: Goal[] }) {
  const t = useTexts().form.weights
  const sum = Math.round(goals.reduce((s, g) => s + weightOf(g), 0) * 100) / 100
  const ok = Math.abs(sum - 100) <= 0.5
  return (
    <div className="mt-3">
      <div role="progressbar" aria-label={t.label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.max(0, sum))} className="h-1.5 overflow-hidden rounded-full bg-nw-blue-12">
        <div className={`h-full rounded-full transition-[width,background-color] duration-300 ${ok ? 'bg-nw-green' : sum > 100 ? 'bg-danger' : 'bg-nw-blue'}`} style={{ width: `${Math.min(100, Math.max(0, sum))}%` }} />
      </div>
      <p role="status" data-testid="weight-sum" className={`mt-1.5 text-sm font-medium ${ok ? 'text-ok' : sum > 100 ? 'text-danger' : 'text-ink-60'}`}>{ok ? t.ok : sum > 100 ? t.over(sum) : t.rest(sum)}</p>
    </div>
  )
}

/** Ziel-Zeilen. Mit withAchievement (Beurteilung) kommen Erreichung und Stufe dazu. Unbekannte Felder eines Ziels bleiben erhalten. */
/** Vermerk „Eingetragen von …“ unter einem Feld: nur am Bildschirm im Bogen der Führungskräfte, nie im Druck. */
export function AuthorNote({ text }: { text: string }) {
  return <p className="no-print mt-1 flex items-center gap-1 text-xs text-ink-60" data-testid="author-note"><Icon name="user" size={12} />{text}</p>
}

export function GoalsEditor({ goals, onChange, withAchievement, bonus = 0, note }: { goals: Goal[]; onChange: (goals: Goal[]) => void; withAchievement?: boolean; bonus?: number; note?: (g: Goal) => ReactNode }) {
  const t = useTexts()
  const f = t.form.goal
  const set = (i: number, patch: Partial<Goal>) => onChange(goals.map((g, k) => (k === i ? { ...g, ...patch } : g)))
  // Grenzen (Entscheidung vom 02.12.2026): Gewicht 0 bis 100 %, Erreichung 0 bis 300 %. Gilt nur für neue Eingaben;
  // gespeicherte Werte werden beim Öffnen nicht verändert.
  const num = (v: string, max: number): number | string => (v === '' ? '' : Number.isFinite(Number(v)) ? Math.min(Math.max(Number(v), 0), max) : v)
  return (
    <>
      <ol className="space-y-3" data-testid="goal-rows">
        {goals.map((g, i) => (
          <li key={g.id} className="relative rounded-lg border border-line p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="eyebrow">{f.n(i + 1)}</span>
              <Button variant="ghost" size="sm" icon="trash" iconOnly aria-label={f.remove(i + 1)} title={f.remove(i + 1)} onClick={() => onChange(goals.filter((_, k) => k !== i))} />
            </div>
            <div className={`grid gap-3 ${withAchievement ? 'md:grid-cols-[minmax(0,1fr)_110px_120px_70px]' : 'md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_110px]'}`}>
              <Field label={f.name} value={String(g.name ?? '')} placeholder={f.namePh} onChange={(v) => set(i, { name: v })} />
              {!withAchievement && <Field label={f.target} value={String(g.target ?? '')} placeholder={f.targetPh} onChange={(v) => set(i, { target: v })} />}
              <Field label={f.weight} type="number" inputMode="decimal" min={0} max={100} value={g.weight ?? ''} onChange={(v) => set(i, { weight: num(v, 100) })} />
              {withAchievement && <Field label={t.form.achievement} type="number" inputMode="decimal" min={0} max={300} value={g.achievement ?? ''} onChange={(v) => set(i, { achievement: num(v, 300) })} />}
              {withAchievement && (
                <div><div className="dlg-label">{t.gps.level}</div><div className="grid h-9 place-items-center rounded-lg bg-nw-blue-06 text-sm font-semibold tnum text-nw-blue" data-testid={`goal-level-${i}`}>{achievementToLevel(g.achievement)}</div></div>
              )}
            </div>
            {!withAchievement && (String(g.name || '').trim() || String(g.target || '').trim()) && smartTips(g).length > 0 && <p className="mt-2 text-xs text-ink-60" data-testid={`smart-${i}`}><span className="font-medium">{t.form.smart.lead}</span> {smartTips(g).map((k) => t.form.smart[k]).join(' · ')}</p>}
            {!withAchievement && bonus > 0 && (parseFloat(String(g.weight)) || 0) > 0 && <p className="mt-1 text-xs tnum text-ink-60" data-testid={`goal-bonus-${i}`}>{t.form.bonusCalc.at100}: {Math.round(bonus * (parseFloat(String(g.weight)) || 0) / 100).toLocaleString(locale())} €</p>}
            {withAchievement && <Field className="mt-3" label={t.form.review.goalComment} optional={t.form.fields.optional} value={String(g.comment ?? '')} onChange={(v) => set(i, { comment: v })} />}
            {!withAchievement && <KiSmart n={i + 1} goal={g} />}
            {note?.(g)}
          </li>
        ))}
      </ol>
      <div className="mt-3"><Button icon="plus" onClick={() => onChange([...goals, withAchievement ? { id: Date.now(), name: '', weight: 0, achievement: 0, comment: '' } : { id: Date.now(), name: '', weight: 0, target: '', type: 'performance' }])}>{f.add}</Button></div>
      <WeightBar goals={goals} />
    </>
  )
}

/** Stufe 1 bis 5 wählen. */
export function LevelPicker({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div role="group" aria-label={label} className="inline-flex items-center gap-1 max-sm:flex max-sm:w-full max-sm:gap-2">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" aria-pressed={value === n} aria-label={`${label}: ${n}`} onClick={() => onChange(n)}
          className={`grid h-9 w-9 place-items-center rounded-full border text-sm font-semibold tnum max-sm:h-11 max-sm:w-auto max-sm:flex-1 max-sm:text-base transition-colors duration-150 ${value === n ? 'border-nw-blue bg-nw-blue text-white' : 'border-line bg-white text-ink-60 hover:border-nw-blue-25 hover:text-nw-blue'}`}>
          {n}
        </button>
      ))}
    </div>
  )
}

export function Confirm({ title, text, items, note, okLabel, cancelLabel, danger, onOk, onCancel }: {
  title: string; text?: string; items?: string[]; note?: string; okLabel: string; cancelLabel?: string; danger?: boolean; onOk: () => void; onCancel: () => void
}) {
  return (
    <Modal title={title} onClose={onCancel}>
      {text && <p className="text-sm text-ink">{text}</p>}
      {items && items.length > 0 && <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink">{items.map((x) => <li key={x}>{x}</li>)}</ul>}
      {note && <p className="mt-2 text-sm text-ink-60">{note}</p>}
      <DialogButtons okLabel={okLabel} okDisabled={false} onOk={onOk} onCancel={onCancel} cancelLabel={cancelLabel} danger={danger} />
    </Modal>
  )
}

/** Offene Punkte der Abschluss-Prüfung als Sätze. */
export function gapTexts(c: CompletionCheck, t: Texts['form']['check']): string[] {
  const out: string[] = []
  if (c.noGoals) out.push(t.noGoals)
  if (c.unnamedWeighted > 0) out.push(t.unnamed(c.unnamedWeighted))
  if (c.noAchievement > 0) out.push(t.noAch(c.noAchievement, c.named))
  if (c.noDevelopment) out.push(t.noDev)
  return out
}

/** Merkt ungespeicherte Eingaben: Der Browser fragt beim Schließen des Fensters, die Hülle beim Seitenwechsel. */
export function useDirtyGuard(dirty: boolean) {
  const setDirty = useFormGuard((s) => s.setDirty)
  useEffect(() => { setDirty(dirty); return () => setDirty(false) }, [dirty, setDirty])
  useEffect(() => {
    if (!dirty) return
    const onUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', onUnload)
    return () => window.removeEventListener('beforeunload', onUnload)
  }, [dirty])
}

export function FormBar({ dirty, saving, onDraft, onComplete, onClose }: { dirty: boolean; saving: boolean; onDraft: () => void; onComplete: () => void; onClose: () => void }) {
  const t = useTexts().form
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-6 border-t border-line bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur md:-mx-8 md:px-8" data-testid="form-bar">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-end gap-2">
        {dirty && <span className="mr-auto text-sm text-ink-60" data-testid="form-dirty">{t.unsaved}</span>}
        <Button variant="ghost" onClick={onClose} disabled={saving}>{t.close}</Button>
        <Button className="max-sm:flex-1" onClick={onDraft} loading={saving} disabled={saving}>{t.saveDraft}</Button>
        <Button className="max-sm:flex-1" variant="primary" onClick={onComplete} disabled={saving}>{t.complete}</Button>
      </div>
    </div>
  )
}

/** In jedem Bogen sichtbar: den gespeicherten Stand als PDF ansehen und drucken. Ungespeicherte Eingaben zuerst speichern. */
export function PdfButton({ saved, dirty, onOpen }: { saved: boolean; dirty: boolean; onOpen: () => void }) {
  const t = useTexts().form.pdf
  return <Button size="sm" icon="download" data-testid="form-pdf" disabled={!saved} title={saved ? t.hint : t.needsSave}
    onClick={() => (dirty ? useUiStore.getState().showToast(t.dirty, 'info') : onOpen())}>{t.button}</Button>
}

export function StatusChip({ status }: { status: string | undefined }) {
  const t = useTexts().form.status
  return status === 'completed' ? <Chip tone="ok" icon="check">{t.completed}</Chip> : status === 'draft' ? <Chip tone="warn" icon="pencil">{t.draft}</Chip> : <Chip tone="brand">{t.fresh}</Chip>
}

/** Seite, wenn der Bogen nicht geöffnet werden kann: sagt warum und führt zurück. */
export function FormNotice({ kind }: { kind: 'missing' | 'wrong' | 'denied' | 'error' }) {
  const all = useTexts()
  const t = all.form.wrong
  const router = useRouter()
  return (
    <Pane>
      <div role="alert" data-testid="form-notice">
        <EmptyState icon="alert-triangle" title={<span className="font-semibold text-ink">{t.title}</span>} hint={kind === 'denied' ? all.progress.denied : kind === 'wrong' ? t.text : kind === 'missing' ? t.missing : t.error}
          action={<Button onClick={() => router.push('/team')}>{t.back}</Button>} />
      </div>
    </Pane>
  )
}
