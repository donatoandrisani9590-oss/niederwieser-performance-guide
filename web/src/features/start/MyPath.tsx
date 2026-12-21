'use client'
import { isSubmitted, myPath, type MyAreaYear, type PathState, type PathStep } from '@/domain/myArea'
import { locale, useTexts } from '@/i18n'
import { Pane, PaneHeader } from '@/ui/components/Layout'
import { Icon } from '@/ui/components/Icon'

// „So geht es weiter“ (Rollen-Durchgang M1, 21.12.2026): für alle ohne eigenes Team. Nach dem Abschicken der Selbstreflexion
// stand hier nur „nichts zu tun“; jetzt steht da, wer als Nächstes am Zug ist und wann man wieder etwas hört.
// Nur Anzeige und nur aus Unterlagen, die die Person selbst sehen darf (myPath).
const STEPS: PathStep[] = ['self', 'review', 'share', 'read']
const day = (raw: unknown) => { if (!raw) return ''; const d = new Date(String(raw)); return isNaN(d.getTime()) ? '' : d.toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) }

export function MyPath({ y }: { y: MyAreaYear | null }) {
  const t = useTexts().start.path
  const path = myPath(y)
  const sent = y?.self && isSubmitted(y.self) ? day(y.self.submittedAt || y.self.updatedAt || y.self.createdAt) : ''
  const text = (step: PathStep, state: PathState) => {
    if (state !== 'done') return state === 'now' ? t.now[step] : t.later[step]
    if (step === 'self') return sent ? t.sent(sent) : t.finished
    if (step === 'share') return t.shared(day(y?.review?.sharedChangedAt || y?.review?.sharedWithEmployeeAt))
    return step === 'read' ? t.confirmed(day(y?.review?.employeeAcknowledgedAt)) : t.finished
  }
  return (
    <Pane className="mb-5">
      <PaneHeader title={t.title} />
      <ol data-testid="my-path" className="grid gap-x-6 gap-y-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((step, i) => {
          const state = path[step]
          return (
            <li key={step} data-step={step} data-state={state} aria-current={state === 'now' ? 'step' : undefined} className="flex min-w-0 gap-3">
              <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-semibold tnum ${state === 'done' ? 'bg-ok-bg text-ok' : state === 'now' ? 'bg-nw-blue text-white' : 'bg-nw-grey-40 text-ink-60'}`}>{state === 'done' ? <Icon name="check" size={14} /> : i + 1}</span>
              <span className="min-w-0">
                <span className={`block text-sm font-semibold ${state === 'later' ? 'text-ink-60' : 'text-nw-blue'}`}>{t.steps[step]}{state === 'done' && <span className="sr-only"> ({t.finished})</span>}</span>
                <span className="mt-0.5 block text-sm text-ink-60">{text(step, state)}</span>
              </span>
            </li>
          )
        })}
      </ol>
    </Pane>
  )
}
