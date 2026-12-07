'use client'
import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuth } from '@/features/auth/auth'
import { managesMember } from '@/domain/roles'
import { selfReadable } from '@/domain/selfDoc'
import { fetchMember } from '@/data/documents'
import { fetchMemberDocs } from '@/data/memberDocs'
import { memberStatus, type AppraisalDoc, type MemberDoc } from '@/domain/placement'
import { useTexts } from '@/i18n'
import { EmptyState, Pane, Skeleton } from '@/ui/components/Layout'
import { Button } from '@/ui/components/Button'
import { useTeamHref } from '@/state/teamNav'
import { DocReader } from './DocReader'

// Die Führungskraft liest die Selbstreflexion eines Mitarbeiters (dieselbe Unterlage, die die Team-Übersicht zeigt).
export function TeamSelfReader() {
  const t = useTexts()
  const router = useRouter()
  // Zurück in die Team-Liste mit dem zuletzt gewählten Jahr und Filter (U02)
  const teamHref = useTeamHref()
  const params = useSearchParams()
  const m = params.get('m') || '', year = params.get('jahr') || ''
  const { user, roles } = useAuth()
  const isHr = roles.includes('hr')
  const key = `${m}|${year}|${user?.uid || ''}|${isHr ? 'hr' : ''}`
  const [state, setState] = useState<{ key: string; member: MemberDoc | null; doc: AppraisalDoc | null; error: boolean; denied?: boolean }>({ key: '', member: null, doc: null, error: false })
  useEffect(() => {
    if (!user) return
    let alive = true
    // Nur die eigene oder eingeladene Führungskraft und HR lesen die Selbstreflexion
    fetchMember(m).then(async (member) => {
      if (member && !managesMember(member, user, isHr)) { if (alive) setState({ key, member: null, doc: null, error: false, denied: true }); return }
      const docs = member ? await fetchMemberDocs(m) : []
      if (!alive) return
      const doc = member && /^\d{4}$/.test(year) ? memberStatus(member, year, docs).selfDigital || null : null
      setState({ key, member, doc, error: false })
    }).catch((err) => { if (alive) setState({ key, member: null, doc: null, error: true, denied: (err as { code?: string }).code === 'permission-denied' }) })
    return () => { alive = false }
  }, [key, m, year, user, isHr])
  if (state.key !== key) return <div aria-busy="true" className="space-y-3"><Skeleton className="h-10 w-1/2" /><Skeleton className="h-56 w-full" /></div>
  // Entwurf: Die Führungskraft sieht nur, dass es ihn gibt. Den Inhalt liest sie nach dem Abschicken (HR sieht alles).
  if (state.doc && !selfReadable(state.doc, isHr)) {
    return <Pane><div data-testid="form-notice"><EmptyState icon="lock" title={<span className="font-semibold text-ink">{t.team.selfDraftHidden}</span>} action={<Button onClick={() => router.push(teamHref)}>{t.form.wrong.back}</Button>} /></div></Pane>
  }
  if (!state.doc) {
    return <Pane><div data-testid="form-notice"><EmptyState icon="info" title={<span className="font-semibold text-ink">{state.denied ? t.progress.denied : state.error ? t.form.wrong.error : t.reader.noSelf}</span>} action={<Button onClick={() => router.push(teamHref)}>{t.form.wrong.back}</Button>} /></div></Pane>
  }
  return <DocReader doc={state.doc} kind="self" year={year} title={t.reader.selfOf(String(state.member?.name || ''), year)} onBack={() => router.push(teamHref)} draftLabel={t.team.state.selfDraft}
    extra={state.doc.status === 'draft' ? <p className="mb-4 text-sm text-ink-60">{t.reader.draftNote}</p> : undefined} />
}
