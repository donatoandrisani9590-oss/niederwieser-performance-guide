'use client'
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/features/auth/auth'
import { fetchMember } from '@/data/documents'
import { fetchMemberDocs } from '@/data/memberDocs'
import type { AppraisalDoc, MemberDoc } from '@/domain/placement'
import { fileActor } from '@/domain/personFile'

// Lädt einen Mitarbeiter mit allen Unterlagen (einmalig). Zugriff wie in der Team-Übersicht: eigene Mitarbeiter,
// mit mir geteilte und, als HR, alle. shared: mit mir geteilt und nicht mein eigener Mitarbeiter (Eigentum geht vor,
// wie in data/team).
export type MemberFileLoad = { status: 'loading' } | { status: 'missing' } | { status: 'denied' } | { status: 'error' } | { status: 'ready'; member: MemberDoc; docs: AppraisalDoc[]; shared: boolean }

export function useMemberFile(memberId: string): MemberFileLoad & { reload: () => void } {
  const { user, roles } = useAuth()
  const isHr = roles.includes('hr')
  // Ein Wechsel von Person, Konto oder Rolle zeigt wieder „lädt“ (Schlüssel-Abgleich unten)
  const key = `${memberId}|${user?.uid || ''}|${isHr ? 'hr' : ''}`
  // Stille Aktualisierung nach einer Aktion (U21): rev lädt neu, ohne den Schlüssel zu ändern. Der alte Stand bleibt
  // sichtbar, bis der neue da ist; offene Fenster (Aktionen, PDF, Teilen) bleiben dabei stehen.
  const [rev, setRev] = useState(0)
  const reload = useCallback(() => setRev((r) => r + 1), [])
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
      done({ status: 'ready', member, docs: await fetchMemberDocs(member.id), shared: fileActor(member, user)?.shared === true })
    }).catch((err) => done({ status: (err as { code?: string }).code === 'permission-denied' ? 'denied' : 'error' }))
    // Hier kein Zurücksetzen auf „lädt“: Eine stille Aktualisierung (rev) behält den alten Stand, bis der neue da ist
    return () => { alive = false }
  }, [key, memberId, user, isHr, rev])
  // N2a: Verstecken, Abbau oder neuer Schlüssel zeigen wieder „lädt“. Mit cacheComponents bleibt die Akte beim Wechsel in
  // einen Bogen als verstecktes Activity stehen; ohne dieses Zurücksetzen zeigte sie nach der Rückkehr kurz den alten
  // Stand (Kopf, nächster Schritt, Aktionen), und man könnte auf einen überholten Schritt klicken. Eigener Effekt nur
  // mit dem Schlüssel, damit reload() (U21) davon unberührt bleibt.
  useEffect(() => () => setState({ key: '', load: { status: 'loading' } }), [key])
  const load: MemberFileLoad = state.key === key ? state.load : { status: 'loading' }
  return { ...load, reload }
}
