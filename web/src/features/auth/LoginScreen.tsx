'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/features/auth/auth'
import { LoginForm } from '@/features/auth/LoginForm'
import { LangSwitch } from '@/features/common/LangSwitch'
import { useTexts } from '@/i18n'
import { useLocalTitle } from '@/features/common/useLocalTitle'
import { IS_LIVE } from '@/data/firebase'
import { Tag } from '@/ui/components/Badge'

// Anmeldung: links Marke und ein Satz Nutzen, rechts das Formular. Am Handy untereinander.
export function LoginScreen() {
  const t = useTexts()
  useLocalTitle(t.login.title)
  const { user } = useAuth()
  const router = useRouter()
  useEffect(() => { if (user) router.replace('/') }, [user, router])

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <section className="relative flex flex-col justify-between gap-10 overflow-hidden bg-nw-blue px-8 py-8 text-white lg:px-12 lg:py-12">
        {/* ruhige Tiefe: zwei große Kreise in Markenblau, rein dekorativ */}
        <span aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/5" />
        <span aria-hidden className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-white/5" />
        <div className="relative flex flex-wrap items-center gap-3">
          {/* offizielles Logo unverändert in seinen Farben, deshalb auf weißer Fläche */}
          <span className="rounded-lg bg-white px-3 py-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/nw-logo.svg" alt={t.app.company} width={168} height={56} className="h-auto w-[168px]" data-testid="login-logo" />
          </span>
          <span className="text-sm text-white/80">{t.app.name}</span>
          {!IS_LIVE && <Tag tone="warn">{t.app.testData}</Tag>}
        </div>
        <div className="relative max-w-md">
          <p className="text-2xl font-semibold leading-8 tracking-[-.02em]">{t.login.heroTitle}</p>
          <p className="mt-3 text-md text-white/80">{t.login.heroText}</p>
        </div>
        <ol className="relative hidden text-sm lg:block">
          {t.cycle.steps.map((s, i) => (
            <li key={s.key} className="relative flex items-start gap-3 pb-3 last:pb-0">
              {i < t.cycle.steps.length - 1 && <span aria-hidden className="absolute left-3 top-6 h-full w-px bg-white/20" />}
              <span className="tnum relative grid h-6 w-6 shrink-0 place-items-center rounded-full border border-white/30 bg-nw-blue text-xs font-semibold text-white">{i + 1}</span>
              <span className="pt-0.5"><span className="font-medium text-white">{s.title}</span><span className="ml-2 text-white/80">{s.when}</span></span>
            </li>
          ))}
        </ol>
      </section>
      <main className="relative grid place-items-center bg-white px-6 py-14">
        <div className="absolute right-4 top-4"><LangSwitch /></div>
        <LoginForm />
      </main>
    </div>
  )
}
