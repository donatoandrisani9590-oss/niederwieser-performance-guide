'use client'
import { useEffect, useState } from 'react'
import { useAuth } from '@/features/auth/auth'
import { fetchMember } from '@/data/documents'
import { fetchMemberDocs } from '@/data/memberDocs'
import type { AppraisalDoc, MemberDoc } from '@/domain/placement'

// Lädt einen Mitarbeiter mit allen Unterlagen (einmalig). Zugriff wie in der Team-Übersicht: eigene Mitarbeiter,
// mit mir geteilte und, als HR, alle.
export type MemberFileLoad = { status: 'loading' } | { status: 'missing' } | { status: 'denied' } | { status: 'error' } | { status: 'ready'; member: MemberDoc; docs: AppraisalDoc[] }

export function useMemberFile(memberId: string): MemberFileLoad {
  const { user, roles } = useAuth()
  const isHr = roles.includes('hr')
  const key = `${memberId}|${user?.uid || ''}`
  const [state, setState] = useState<{ key: string; load: MemberFileLoad }>({ key: '', load: { status: 'loading' } })
  useEffect(() => {
    if (!user) return
    let alive = true
    const done = (load: MemberFileLoad) => { if (alive) setState({ key, load }) }
    if (!memberId) { done({ status: 'missing' }); return }
    fetchMember(memberId).then(async (member) => {
      if (!member) return done({ status: 'missing' })
      const mail = String(user.email || '').toLowerCase()
      const shared = Array.isArray(member.sharedWith) && (member.sharedWith as unknown[]).map((x) => String(x).toLowerCase()).includes(mail)
      if (!isHr && member.userId !== user.uid && !shared) return done({ status: 'denied' })
      done({ status: 'ready', member, docs: await fetchMemberDocs(member.id) })
    }).catch((err) => done({ status: (err as { code?: string }).code === 'permission-denied' ? 'denied' : 'error' }))
    return () => { alive = false; setState({ key: '', load: { status: 'loading' } }) }
  }, [key, memberId, user, isHr])
  return state.key === key ? state.load : { status: 'loading' }
}
