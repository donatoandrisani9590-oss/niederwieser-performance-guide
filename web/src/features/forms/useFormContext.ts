'use client'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useAuth } from '@/features/auth/auth'
import { fetchDocument, fetchMember } from '@/data/documents'
import { fetchMemberDocs } from '@/data/memberDocs'
import { managesMember } from '@/domain/roles'
import { displayNameOf, type FormContext } from '@/domain/documents'
import { currentCycleYear, isGoalDoc, memberStatus, type AppraisalDoc } from '@/domain/placement'
import { coAssessorOf, goalsFor, goalsServerCheck, keepEmptyManagerName, ownerForNewDoc } from '@/domain/goalsBackfill'
import { zieleNachtragOn } from '@/data/goalsBackfillFlag'
import { fetchOwnerProfile, findGoalsOnServer } from '@/data/goalsBackfill'

// Öffnet einen Bogen: Mitarbeiter (?m=), Jahr (?jahr=) und, wenn es die Unterlage schon gibt, ihre Kennung (?id=).
// Passt die Unterlage nicht zum Bogen oder zur Person, wird nichts geöffnet (und nichts überschrieben).
// Geöffnet wird nur für die eigene Führungskraft, eine eingeladene Führungskraft und HR. Ohne Kennung wird zuerst die
// vorhandene Unterlage für Person und Jahr gesucht (dieselbe, die die Team-Übersicht zeigt), damit kein Doppel entsteht.
// Ziele-Nachtrag Z1: Mit Schalter gehört eine NEUE Zielvereinbarung, die HR oder ein Mitbeurteilender anlegt, der
// Führungskraft der Person (ownerForNewDoc in domain/goalsBackfill.ts); ohne Schalter und bei vorhandenen Unterlagen wie bisher.
// Besitzer Beurteilung B1: ebenso eine NEUE Beurteilung, die HR anlegt (nur HR, Mitbeurteilende wie heute). Derselbe
// Zweig, dieselben Unterlagen; onBehalf löst im Beurteilungsbogen nur Name und KI-Namen aus, keinen ZV-Weg. Bei einer
// VORHANDENEN Unterlage mit leerem managerName bleibt der Name im Bogen für HR und Mitbeurteilende leer
// (keepEmptyManagerName, seit 22.12.2026 ohne Schalter), sonst schriebe das Speichern den eigenen Namen hinein.
// Ziele-Nachtrag Z2: Nur im Zielvereinbarungsbogen ohne Kennung, nur mit Schalter und nur, wenn im Namen der
// Führungskraft angelegt würde (goalsServerCheck), kommen die Unterlagen vom Server statt aus fetchMemberDocs. Eine
// vorhandene digitale Zielvereinbarung wird geöffnet (hint 'goals-opened'); liegt nur ein PDF vor, bleibt das Anlegen
// erlaubt (hint 'goals-pdf', das PDF wird nie angefasst). Ein Lesefehler öffnet nichts ('error'). Der Weg der
// Führungskraft, jeder Weg ohne Schalter und der Beurteilungsbogen bleiben unverändert, ohne zusätzliches Lesen.
export type GoalsHint = 'goals-opened' | 'goals-pdf'
export type FormLoad = { status: 'loading' } | { status: 'missing' } | { status: 'wrong' } | { status: 'denied' } | { status: 'error' } | { status: 'ready'; ctx: FormContext; stamp: number; hint?: GoalsHint }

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
      let docs: AppraisalDoc[] = []
      let hint: GoalsHint | undefined
      const on = zieleNachtragOn(), isCoAssessor = coAssessorOf(employee, user)
      if (existing) {
        const type = String(existing.type || '')
        const fits = kind === 'goals' ? isGoalDoc(existing) && type !== 'goals_pdf' : (type === 'review' || type === '') && !existing.isPdfUpload
        if (!fits || existing.employeeId !== employee.id) return done({ status: 'wrong' })
      } else {
        // Neue Unterlagen nur für ein sinnvolles Jahr (vorhandene öffnen immer, egal aus welchem Jahr)
        const y = Number(year)
        if (y < 2015 || y > Number(currentCycleYear()) + 2) return done({ status: 'missing' })
        if (goalsServerCheck({ kind, on, userUid: user.uid, isHr, isCoAssessor, member: employee })) {
          // Ziele-Nachtrag Z2: vom Server fragen (ein Fehler landet unten in 'error', es wird nichts angelegt)
          docs = await findGoalsOnServer(employee.id)
          const found = goalsFor(docs, employee, year)
          existing = found.digital || null
          hint = existing ? 'goals-opened' : found.pdf ? 'goals-pdf' : undefined
        } else {
          docs = await fetchMemberDocs(employee.id)
          existing = (kind === 'goals' ? memberStatus(employee, String(y - 1), docs).goalsDigital : memberStatus(employee, year, docs).reviewDigital) || null
        }
      }
      // Ziele-Nachtrag Z1: Besitzer und Name im Bogen. Das Profil der Führungskraft wird nur gelesen, wenn die Korrektur
      // greift (sonst kein zusätzliches Lesen); ein Lesefehler blockiert das Öffnen nicht (dann ohne Profil).
      const ownerInput = { kind, on, userUid: user.uid, isHr, isCoAssessor, isNew: !existing, member: employee, docs, fallbackName: displayNameOf(user) }
      let owner = ownerForNewDoc({ ...ownerInput, profile: null })
      if (owner.onBehalf && !owner.noOwner) owner = ownerForNewDoc({ ...ownerInput, profile: await fetchOwnerProfile(owner.managerId) })
      // Besitzer Beurteilung B1 (Nachbesserung): vorhandene Unterlage mit leerem managerName, geöffnet von HR oder
      // Mitbeurteilenden, auch ohne Schalter: Name im Bogen leer, damit beim Speichern nie der eigene Name hineinkommt
      const managerName = keepEmptyManagerName({ ...ownerInput, existing }) ? '' : owner.managerName
      done({
        status: 'ready', stamp: Date.now(), ...(hint ? { hint } : {}),
        ctx: {
          employee, existing,
          period: existing && existing.period != null && existing.period !== '' ? existing.period : year,
          appraisalId: existing ? existing.id : (kind === 'goals' ? 'goal_' : 'appr_') + Date.now(),
          managerId: owner.managerId, managerName,
          ...(owner.onBehalf ? { onBehalf: true } : {}), ...(owner.noOwner ? { noOwner: true } : {}),
        },
      })
    }).catch((err) => done({ status: (err as { code?: string }).code === 'permission-denied' ? 'denied' : 'error' }))
    // Beim Verlassen verwerfen: Die Seite bleibt im Hintergrund erhalten; beim Zurückkommen wird frisch geladen,
    // statt kurz den alten Bogen mit altem Stand zu zeigen.
    return () => { alive = false; setState({ key: '', load: { status: 'loading' } }) }
  }, [key, kind, m, year, id, user, isHr])

  return state.key === key ? state.load : { status: 'loading' }
}
