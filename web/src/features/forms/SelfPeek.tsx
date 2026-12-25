'use client'
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from 'react'
import { Drawer } from 'vaul'
import { formTexts } from '@/content/formTexts'
import type { AppraisalDoc } from '@/domain/placement'
import { locale, useLang, useTexts } from '@/i18n'
import { wlbAnswer, wlbQuestion } from '@/domain/wlb'
import { Chip } from '@/ui/components/Badge'
import { Button } from '@/ui/components/Button'

// Die Selbstreflexion neben dem Beurteilungsbogen: eine Leiste am rechten Rand, nur zum Lesen. Der Bogen bleibt
// dabei bedienbar (kein Dialog, der ihn sperrt). Geschrieben wird hier nichts.
const str = (v: unknown) => String(v ?? '').trim()
const obj = (v: unknown) => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {})

// schmaler als die Desktop-Ansicht (unter 1024 px)
const NARROW = '(max-width: 1023px)'
const isNarrow = () => window.matchMedia(NARROW).matches
const subscribeNarrow = (cb: () => void) => { const m = window.matchMedia(NARROW); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb) }

export interface PeekRating { name: string; rating: number; comment: string; anchor: string }

function Part({ title, children }: { title: string; children: ReactNode }) {
  return <section className="border-t border-line px-4 py-3.5 first:border-0"><h3 className="eyebrow mb-2">{title}</h3><div className="grid gap-2.5 text-sm text-ink">{children}</div></section>
}
function Text({ label, value }: { label: string; value: unknown }) {
  if (!str(value)) return null
  return <div><div className="text-xs font-medium text-ink-60">{label}</div><p className="mt-0.5 whitespace-pre-wrap break-words">{str(value)}</p></div>
}

export function SelfPeek({ doc, name, ratings, onClose }: { doc: AppraisalDoc; name: string; ratings: PeekRating[]; onClose: () => void }) {
  const t = useTexts()
  const p = t.form.selfPeek, sf = t.selfForm
  const labels = formTexts(useLang())
  const fd = obj(doc.formData)
  const day = (raw: unknown) => { const d = new Date(str(raw)); return isNaN(d.getTime()) ? '' : d.toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) }
  const goals = (Array.isArray(doc.goals) ? doc.goals : []).map(obj).filter((g) => str(g.name))
  const career = (Array.isArray(doc.careerChecks) ? doc.careerChecks : []).map((on, i) => (on ? labels.careerOptions[i] : null)).filter((x): x is string => !!x)
  const questions = (['feedbackQ1', 'feedbackQ2', 'feedbackQ3', 'feedbackQ4', 'feedbackQ5', 'feedbackQ6'] as const).filter((q) => str(fd[q]))
  const hasStrengths = !!(str(fd.strengths1) || str(fd.strengths2) || str(fd.development1) || str(fd.development2))
  const hasCareer = career.length > 0 || !!str(fd.careerComment) || !!str(fd.wishesNextYear)
  const hasFeedback = questions.length > 0 || Number(fd.feedbackQ7) > 0 || !!str(fd.feedbackManager)
  // Fokus in die Leiste: Am Handy verdeckt sie den Bogen, dort darf der Fokus nicht dahinter bleiben
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => { closeRef.current?.focus() }, [])
  // Am großen Bildschirm rückt der Bogen zur Seite, damit die Leiste nichts verdeckt
  useEffect(() => { document.body.classList.add('nw-peek'); return () => document.body.classList.remove('nw-peek') }, [])
  useEffect(() => {
    // am Fenster, nicht am Dokument: Ein Esc, das ein Dialog oder Menü schon verbraucht hat, schließt die Leiste nicht mit
    const onKey = (ev: KeyboardEvent) => { if (ev.key === 'Escape' && !ev.defaultPrevented) onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const narrow = useSyncExternalStore(subscribeNarrow, isNarrow, () => false)
  const titleEl = <h2 className="text-md font-semibold text-nw-blue">{p.title}</h2>
  const header = (
    <header className="flex items-start justify-between gap-3 border-b border-line px-4 py-3.5">
      <div className="min-w-0">
        {narrow ? <Drawer.Title asChild>{titleEl}</Drawer.Title> : titleEl}
        <p className="mt-0.5 text-xs text-ink-60">{p.lead(name)}</p>
        <div className="mt-2">{doc.status === 'draft' ? <Chip tone="warn" icon="pencil">{p.draft}</Chip> : day(doc.submittedAt || doc.updatedAt || doc.createdAt) ? <Chip tone="ok" icon="check">{p.sent(day(doc.submittedAt || doc.updatedAt || doc.createdAt))}</Chip> : null}</div>
      </div>
      <Button ref={closeRef} variant="ghost" size="sm" icon="x" iconOnly aria-label={p.close} title={p.close} onClick={onClose} />
    </header>
  )
  const body = (
      <div role="region" aria-label={p.title} className="min-h-0 flex-1 overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:outline-nw-blue" tabIndex={0}>
        {goals.length > 0 && (
          <Part title={p.goals}>
            <ul className="grid gap-1.5">
              {goals.map((g, i) => (
                <li key={i} className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 break-words">{str(g.name)}</span>
                  <span className="shrink-0 font-semibold tnum text-nw-blue">{str(g.achievement) || '0'} %</span>
                </li>
              ))}
            </ul>
          </Part>
        )}
        {ratings.length > 0 && (
          <Part title={p.comps}>
            <ul className="grid gap-2.5">
              {ratings.map((c) => (
                <li key={c.name}>
                  <div className="flex items-baseline justify-between gap-3"><span className="font-medium">{c.name}</span><span className="shrink-0 font-semibold tnum text-nw-blue">{c.rating}</span></div>
                  {c.anchor && <p className="text-xs text-ink-60">{c.anchor}</p>}
                  {c.comment && <p className="mt-0.5 whitespace-pre-wrap break-words">„{c.comment}“</p>}
                </li>
              ))}
            </ul>
          </Part>
        )}
        {hasStrengths && (
          <Part title={p.strengths}>
            <Text label={labels.strengthsProfessional} value={fd.strengths1} />
            <Text label={labels.strengthsPersonal} value={fd.strengths2} />
            <Text label={p.development} value={[str(fd.development1), str(fd.development2)].filter(Boolean).join('\n')} />
          </Part>
        )}
        {hasCareer && (
          <Part title={p.career}>
            {career.length > 0 && <ul className="flex flex-wrap gap-1.5">{career.map((c) => <li key={c}><Chip tone="brand">{c}</Chip></li>)}</ul>}
            <Text label={labels.comments} value={fd.careerComment} />
            <Text label={p.wishes} value={fd.wishesNextYear} />
          </Part>
        )}
        {hasFeedback && (
          <Part title={p.feedback}>
            {questions.map((q) => <Text key={q} label={labels[q]} value={fd[q]} />)}
            {Number(fd.feedbackQ7) > 0 && <Text label={wlbQuestion(labels.feedbackQ7)} value={wlbAnswer(fd.feedbackQ7, t.gps.wlbLevels)} />}
            <Text label={sf.fields.feedbackManager} value={fd.feedbackManager} />
          </Part>
        )}
        {goals.length === 0 && ratings.length === 0 && !hasStrengths && !hasCareer && !hasFeedback && <p className="px-4 py-6 text-sm text-ink-60">{p.empty}</p>}
      </div>
  )

  // Handy und Tablet: als Blatt von unten (Vaul). Fokus bleibt darin, Wischen nach unten schließt.
  if (narrow) {
    return (
      <Drawer.Root open onOpenChange={(o) => { if (!o) onClose() }}>
        <Drawer.Portal>
          <Drawer.Overlay className="no-print fixed inset-0 z-30 bg-ink/30" />
          <Drawer.Content data-testid="self-peek" aria-describedby={undefined} className="no-print fixed inset-x-0 bottom-0 z-30 flex max-h-[88vh] flex-col rounded-t-xl bg-white shadow-sheet outline-none">
            <span aria-hidden className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-line" />
            {header}
            {body}
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    )
  }
  return (
    <aside aria-label={p.lead(name)} data-testid="self-peek"
      className="no-print fixed inset-y-0 right-0 z-30 flex w-[min(400px,100vw)] animate-fade-in flex-col border-l border-line bg-white shadow-sheet">
      {header}
      {body}
    </aside>
  )
}
