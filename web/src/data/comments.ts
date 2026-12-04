'use client'
// Kommentare zur Beurteilung (reviewComments). Eigene Sammlung; die Beurteilung wird nie angefasst.
import { useEffect, useState } from 'react'
import { addDoc, updateDoc } from '@/data/write'
import { arrayUnion, collection, doc, onSnapshot, query, where } from 'firebase/firestore'
import { firebase } from './firebase'
import { buildPost, buildThread, resolveUpdate, toThread, type CommentKind, type CommentThread, type Who } from '@/domain/comments'

export type CommentsState = { threads: CommentThread[]; state: 'loading' | 'ready' | 'unavailable' }
/** Fäden einer Beurteilung, laufend aktuell. Lässt sich die Sammlung nicht lesen (Regel noch nicht eingespielt), bleibt die Funktion unsichtbar. */
export function useComments(appraisalId: string, employeeId: string, enabled: boolean): CommentsState {
  const [state, setState] = useState<CommentsState>({ threads: [], state: 'loading' })
  useEffect(() => {
    if (!enabled || !appraisalId || !employeeId) return
    return onSnapshot(query(collection(firebase().db, 'reviewComments'), where('employeeId', '==', employeeId), where('appraisalId', '==', appraisalId)),
      (s) => setState({ threads: s.docs.map((d) => toThread(d.id, d.data())), state: 'ready' }),
      () => setState({ threads: [], state: 'unavailable' }))
  }, [appraisalId, employeeId, enabled])
  return enabled ? state : { threads: [], state: 'loading' }
}
export async function addThread(v: { appraisalId: string; employeeId: string; anchor: { key: string; label: string }; valueAtCreate: string; kind: CommentKind; proposal?: number; text: string }, who: Who) {
  const built = buildThread(v, who)
  if (!built) throw new Error('empty')
  await addDoc(collection(firebase().db, 'reviewComments'), built)
}
export async function addReply(threadId: string, text: string, who: Who) {
  const post = buildPost(text, who)
  if (!post.text.trim()) throw new Error('empty')
  await updateDoc(doc(firebase().db, 'reviewComments', threadId), { posts: arrayUnion(post), updatedAt: post.at, [`readBy.${who.uid}`]: post.at })
}
export const setResolved = (threadId: string, resolve: boolean, who: Who) => updateDoc(doc(firebase().db, 'reviewComments', threadId), resolveUpdate(resolve, who))
export const markRead = (threadId: string, who: Who) => updateDoc(doc(firebase().db, 'reviewComments', threadId), { [`readBy.${who.uid}`]: new Date().toISOString() })
