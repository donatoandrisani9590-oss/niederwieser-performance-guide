'use client'
import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { fetchMember } from '@/data/documents'
import { fetchMemberDocs } from '@/data/memberDocs'
import { memberStatus, type AppraisalDoc, type MemberDoc } from '@/domain/placement'
import { useTexts } from '@/i18n'
import { EmptyState, Pane, Skeleton } from '@/ui/components/Layout'
import { Button } from '@/ui/components/Button'
import { DocReader } from './DocReader'

// Die Führungskraft liest die Selbstreflexion eines Mitarbeiters (dieselbe Unterlage, die die Team-Übersicht zeigt).
export function TeamSelfReader() {
  const t = useTexts()
  const router = useRouter()
  const params = useSearchParams()
  const m = params.get('m') || '', year = params.get('jahr') || ''
  const key = `${m}|${year}`
  const [state, setState] = useState<{ key: string; member: MemberDoc | null; doc: AppraisalDoc | null; error: boolean }>({ key: '', member: null, doc: null, error: false })
  useEffect(() => {
    let alive = true
    Promise.all([fetchMember(m), fetchMemberDocs(m)]).then(([member, docs]) => {
      if (!alive) return
      const doc = member && /^\d{4}$/.test(year) ? memberStatus(member, year, docs).selfDigital || null : null
      setState({ key, member, doc, error: false })
    }).catch(() => { if (alive) setState({ key, member: null, doc: null, error: true }) })
    return () => { alive = false }
  }, [key, m, year])
  if (state.key !== key) return <div aria-busy="true" className="space-y-3"><Skeleton className="h-10 w-1/2" /><Skeleton className="h-56 w-full" /></div>
  if (!state.doc) {
    return <Pane><div data-testid="form-notice"><EmptyState icon="info" title={<span className="font-semibold text-ink">{state.error ? t.form.wrong.error : t.reader.noSelf}</span>} action={<Button onClick={() => router.push('/team')}>{t.form.wrong.back}</Button>} /></div></Pane>
  }
  return <DocReader doc={state.doc} kind="self" year={year} title={t.reader.selfOf(String(state.member?.name || ''), year)} onBack={() => router.push('/team')}
    extra={state.doc.status === 'draft' ? <p className="mb-4 text-sm text-ink-60">{t.reader.draftNote}</p> : undefined} />
}
