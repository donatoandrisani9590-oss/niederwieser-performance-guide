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
      <section className="flex flex-col justify-between gap-10 bg-nw-blue px-8 py-8 text-white lg:px-12 lg:py-12">
        <div className="flex items-center gap-3">
          <span className="text-lg font-semibold tracking-[-.012em]">{t.app.company}</span>
          <span aria-hidden className="h-4 w-px bg-white/30" />
          <span className="text-sm text-white/80">{t.app.name}</span>
          {!IS_LIVE && <Tag tone="warn">{t.app.testData}</Tag>}
        </div>
        <div className="max-w-md">
          <p className="text-2xl font-semibold leading-8 tracking-[-.02em]">{t.login.heroTitle}</p>
          <p className="mt-3 text-md text-white/80">{t.login.heroText}</p>
        </div>
        <ol className="hidden gap-2 text-sm text-white/80 lg:grid">
          {t.cycle.steps.map((s, i) => (
            <li key={s.key} className="flex items-baseline gap-3">
              <span className="tnum w-4 text-white/80">{i + 1}</span>
              <span className="font-medium text-white">{s.title}</span>
              <span className="text-white/80">{s.when}</span>
            </li>
          ))}
        </ol>
      </section>
      <main className="relative grid place-items-center bg-white px-6 py-14">
        <LangSwitch className="absolute right-4 top-4" />
        <LoginForm />
      </main>
    </div>
  )
}
