'use client'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useAuth } from '@/features/auth/auth'
import { fetchDocument, fetchMember } from '@/data/documents'
import { fetchMemberDocs } from '@/data/memberDocs'
import { managesMember } from '@/domain/roles'
import { displayNameOf, type FormContext } from '@/domain/documents'
import { currentCycleYear, isGoalDoc, memberStatus } from '@/domain/placement'

// Öffnet einen Bogen: Mitarbeiter (?m=), Jahr (?jahr=) und, wenn es die Unterlage schon gibt, ihre Kennung (?id=).
// Passt die Unterlage nicht zum Bogen oder zur Person, wird nichts geöffnet (und nichts überschrieben).
// Geöffnet wird nur für die eigene Führungskraft, eine eingeladene Führungskraft und HR. Ohne Kennung wird zuerst die
// vorhandene Unterlage für Person und Jahr gesucht (dieselbe, die die Team-Übersicht zeigt), damit kein Doppel entsteht.
export type FormLoad = { status: 'loading' } | { status: 'missing' } | { status: 'wrong' } | { status: 'denied' } | { status: 'error' } | { status: 'ready'; ctx: FormContext; stamp: number }

export function useFormContext(kind: 'goals' | 'review'): FormLoad {
  const params = useSearchParams()
  const { user, roles } = useAuth()
  const isHr = roles.includes('hr')
  const m = params.get('m') || '', year = params.get('jahr') || '', id = params.get('id') || ''
  const key = `${kind}|${m}|${year}|${id}|${user?.uid || ''}|${isHr ? 'hr' : ''}`
  const [state, setState] = useState<{ key: string; load: FormLoad }>({ key: '', load: { status: 'loading' } })

  useEffect(() => {
    if (!user) return
    let alive = true
    const done = (load: FormLoad) => { if (alive) setState({ key, load }) }
    if (!m || !/^\d{4}$/.test(year)) { done({ status: 'missing' }); return }
    Promise.all([fetchMember(m), id ? fetchDocument(id) : Promise.resolve(null)]).then(async ([employee, byId]) => {
      if (!employee || (id && !byId)) return done({ status: 'missing' })
      if (!managesMember(employee, user, isHr)) return done({ status: 'denied' })
      let existing = byId
      if (existing) {
        const type = String(existing.type || '')
        const fits = kind === 'goals' ? isGoalDoc(existing) && type !== 'goals_pdf' : (type === 'review' || type === '') && !existing.isPdfUpload
        if (!fits || existing.employeeId !== employee.id) return done({ status: 'wrong' })
      } else {
        // Neue Unterlagen nur für ein sinnvolles Jahr (vorhandene öffnen immer, egal aus welchem Jahr)
        const y = Number(year)
        if (y < 2015 || y > Number(currentCycleYear()) + 2) return done({ status: 'missing' })
        const docs = await fetchMemberDocs(employee.id)
        existing = (kind === 'goals' ? memberStatus(employee, String(y - 1), docs).goalsDigital : memberStatus(employee, year, docs).reviewDigital) || null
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
    }).catch((err) => done({ status: (err as { code?: string }).code === 'permission-denied' ? 'denied' : 'error' }))
    // Beim Verlassen verwerfen: Die Seite bleibt im Hintergrund erhalten; beim Zurückkommen wird frisch geladen,
    // statt kurz den alten Bogen mit altem Stand zu zeigen.
    return () => { alive = false; setState({ key: '', load: { status: 'loading' } }) }
  }, [key, kind, m, year, id, user, isHr])

  return state.key === key ? state.load : { status: 'loading' }
}
