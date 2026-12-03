'use client'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import type { User } from 'firebase/auth'
import { LangSwitch } from '@/features/common/LangSwitch'
import { SelfReflectionForm } from '@/features/forms/SelfForm'
import { loadGuestContext, type SelfContext } from '@/data/selfDoc'
import { IS_LIVE } from '@/data/firebase'
import { useTexts } from '@/i18n'
import { TourLayer, TourReplay } from '@/features/tour/Tour'
import { Tag } from '@/ui/components/Badge'
import { Button } from '@/ui/components/Button'
import { EmptyState, Pane, Skeleton } from '@/ui/components/Layout'

// Selbstreflexion über den Mitarbeiter-Link (?accessCode=…): ohne Konto, nur der eigene Bogen.
export function GuestSelfScreen() {
  const t = useTexts()
  const code = useSearchParams().get('accessCode') || ''
  const [state, setState] = useState<{ code: string; loaded: { user: User; ctx: SelfContext } | null; bad: boolean; stamp: number }>({ code: '', loaded: null, bad: false, stamp: 0 })
  useEffect(() => {
    let alive = true
    const done = (loaded: { user: User; ctx: SelfContext } | null) => { if (alive) setState({ code, loaded, bad: !loaded, stamp: Date.now() }) }
    if (!code) { done(null); return }
    loadGuestContext(code).then(done).catch(() => done(null))
    return () => { alive = false }
  }, [code])
  const mine = state.code === code && state.stamp > 0 ? state : null
  // Willkommensseite vor dem ersten Ausfüllen; wer schon begonnen hat, landet direkt im Bogen
  const [started, setStarted] = useState(0)
  const w = t.selfForm.welcome

  // Der Rundgang gehört zum Bogen, nicht zur Begrüßung davor
  const formShown = !!mine && !mine.bad && !!mine.loaded && (!!mine.loaded.ctx.existing || started === mine.stamp)

  return (
    <div className="min-h-screen">
      <header className="no-print flex h-14 items-center gap-3 border-b border-line bg-white px-4 md:px-8">
        {/* eslint-disable-next-line @next/next/no-img-element -- SVG-Wortmarke, keine Bildoptimierung nötig */}
        <img src="/nw-logo.svg" alt={t.app.company} width={140} height={33} className="h-auto w-[140px] max-sm:w-[116px]" />
        <span className="hidden text-sm font-semibold text-nw-blue sm:inline">{t.app.name}</span>
        {!IS_LIVE && <Tag tone="warn">{t.app.testData}</Tag>}
        <span className="ml-auto flex items-center gap-2">{formShown && <TourReplay pathname="/s" compact />}<LangSwitch /></span>
      </header>
      <main id="nw-main" className="px-4 pb-16 pt-5 md:px-8 lg:pt-7">
        <div className="mx-auto w-full max-w-5xl">
          {!mine ? <div aria-busy="true" className="space-y-3"><Skeleton className="h-10 w-1/2" /><Skeleton className="h-40 w-full" /><Skeleton className="h-64 w-full" /></div>
            : mine.bad || !mine.loaded ? <Pane><div role="alert" data-testid="bad-link"><EmptyState icon="alert-triangle" title={<span className="font-semibold text-ink">{t.selfForm.badLinkTitle}</span>} hint={t.selfForm.badLinkText} /></div></Pane>
            : !mine.loaded.ctx.existing && started !== mine.stamp ? (
              <Pane className="mx-auto max-w-2xl p-6">
                <div data-testid="guest-welcome">
                  <h1 className="text-xl font-semibold tracking-[-.02em] text-nw-blue">{w.title(String(mine.loaded.ctx.member?.name || ''))}</h1>
                  <p className="mt-2 text-sm text-ink">{w.lead}</p>
                  <p className="mt-3 text-sm font-semibold text-ink">{w.what} <span className="font-normal text-ink-60">({w.time})</span></p>
                  <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm text-ink">{w.steps.map((x) => <li key={x}>{x}</li>)}</ol>
                  <p className="mt-3 text-sm text-ink-60">{w.note}</p>
                  <div className="mt-5"><Button variant="primary" size="lg" onClick={() => setStarted(mine.stamp)}>{w.start}</Button></div>
                </div>
              </Pane>
            )
            : <><SelfReflectionForm key={mine.stamp} ctx={mine.loaded.ctx} user={mine.loaded.user} guest /><TourLayer pathname="/s" /></>}
        </div>
      </main>
    </div>
  )
}
