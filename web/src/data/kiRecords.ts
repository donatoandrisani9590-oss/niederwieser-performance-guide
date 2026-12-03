'use client'
// KI-Assistent: die Unterlagen, die mit einer Frage mitgehen dürfen. NUR LESEN, mit den Rechten der angemeldeten
// Person (dieselben Abfragen wie „Mein Bereich“ und wie der geöffnete Bogen). Was jemand nicht sehen darf, kann
// auch die KI nicht sehen.
import type { User } from 'firebase/auth'
import { isSubmitted } from '@/domain/myArea'
import type { AppraisalDoc } from '@/domain/placement'
import { fetchMemberDocs } from './memberDocs'
import { loadMyArea } from './myArea'

const KEEP_MS = 60_000
let kept: { key: string; at: number; docs: Promise<AppraisalDoc[]> } | null = null

/**
 * Ohne memberId: die eigenen Unterlagen (wie „Mein Bereich“). Mit memberId: die Unterlagen der Person im geöffneten
 * Bogen; eine Selbstreflexion, die noch Entwurf ist, bleibt dabei verborgen (wie in der Oberfläche).
 */
export function kiRecords(user: User, memberId?: string): Promise<AppraisalDoc[]> {
  const key = `${user.uid}|${memberId || ''}`
  if (kept && kept.key === key && Date.now() - kept.at < KEEP_MS) return kept.docs
  const docs = memberId
    ? fetchMemberDocs(memberId).then((list) => list.filter((d) => !d.deletedAt && !(/^self/.test(String(d.type || '')) && !isSubmitted(d))))
    : loadMyArea(user).then((d) => d.docs)
  kept = { key, at: Date.now(), docs }
  docs.catch(() => { if (kept?.key === key) kept = null })
  return docs
}
