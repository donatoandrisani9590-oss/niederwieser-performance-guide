'use client'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useAuth } from '@/features/auth/auth'
import { fetchDocument, fetchMember } from '@/data/documents'
import { displayNameOf, type FormContext } from '@/domain/documents'
import { isGoalDoc } from '@/domain/placement'

// Öffnet einen Bogen: Mitarbeiter (?m=), Jahr (?jahr=) und, wenn es die Unterlage schon gibt, ihre Kennung (?id=).
// Passt die Unterlage nicht zum Bogen oder zur Person, wird nichts geöffnet (und nichts überschrieben).
export type FormLoad = { status: 'loading' } | { status: 'missing' } | { status: 'wrong' } | { status: 'error' } | { status: 'ready'; ctx: FormContext; stamp: number }

export function useFormContext(kind: 'goals' | 'review'): FormLoad {
  const params = useSearchParams()
  const { user } = useAuth()
  const m = params.get('m') || '', year = params.get('jahr') || '', id = params.get('id') || ''
  const key = `${kind}|${m}|${year}|${id}|${user?.uid || ''}`
  const [state, setState] = useState<{ key: string; load: FormLoad }>({ key: '', load: { status: 'loading' } })

  useEffect(() => {
    if (!user) return
    let alive = true
    const done = (load: FormLoad) => { if (alive) setState({ key, load }) }
    if (!m || !/^\d{4}$/.test(year)) { done({ status: 'missing' }); return }
    Promise.all([fetchMember(m), id ? fetchDocument(id) : Promise.resolve(null)]).then(([employee, existing]) => {
      if (!employee || (id && !existing)) return done({ status: 'missing' })
      if (existing) {
        const type = String(existing.type || '')
        const fits = kind === 'goals' ? isGoalDoc(existing) && type !== 'goals_pdf' : (type === 'review' || type === '') && !existing.isPdfUpload
        if (!fits || existing.employeeId !== employee.id) return done({ status: 'wrong' })
      }
      done({
        status: 'ready', stamp: Date.now(),
        ctx: {
          employee, existing,
          period: existing && existing.period != null && existing.period !== '' ? existing.period : year,
          appraisalId: existing ? existing.id : (kind === 'goals' ? 'goal_' : 'appr_') + Date.now(),
          managerId: user.uid, managerName: displayNameOf(user),
        },
      })
    }).catch(() => done({ status: 'error' }))
    // Beim Verlassen verwerfen: Die Seite bleibt im Hintergrund erhalten; beim Zurückkommen wird frisch geladen,
    // statt kurz den alten Bogen mit altem Stand zu zeigen.
    return () => { alive = false; setState({ key: '', load: { status: 'loading' } }) }
  }, [key, kind, m, year, id, user])

  return state.key === key ? state.load : { status: 'loading' }
}
