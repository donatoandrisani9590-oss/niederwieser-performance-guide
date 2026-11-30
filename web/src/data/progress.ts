'use client'
// Zwischenstand, Messgrößen und Status der Maßnahmen speichern. Jede Funktion liest die Unterlage frisch und
// schreibt genau EIN neues Feld (goalMeasures, goalCheckins oder measureStatus); alles andere bleibt unberührt.
import { updateDoc } from '@/data/write'
import { doc } from 'firebase/firestore'
import { firebase } from './firebase'
import { fetchDocument } from './documents'
import { checkinUpdate, measureStatusUpdate, measureUpdate, type GoalMeasure, type Light, type MeasureState } from '@/domain/progress'
import type { AppraisalDoc } from '@/domain/placement'

type Who = { uid: string; email?: string | null }
async function patch(id: string, change: (fresh: AppraisalDoc) => Record<string, unknown>): Promise<AppraisalDoc> {
  const fresh = await fetchDocument(id)
  if (!fresh) throw new Error('nw/doc-missing')
  const update = change(fresh)
  await updateDoc(doc(firebase().db, 'teamAppraisals', id), update)
  return { ...fresh, ...update }
}
export const saveGoalMeasure = (goalsDocId: string, goalId: string, m: GoalMeasure | null) => patch(goalsDocId, (d) => measureUpdate(d, goalId, m))
export const addCheckin = (goalsDocId: string, entry: { goalId: string; light: Light; value?: number | null; note: string }, who: Who) => patch(goalsDocId, (d) => checkinUpdate(d, entry, who))
export const saveMeasureStatus = (reviewId: string, key: string, v: { state: MeasureState; followUp: string; note: string }, who: Who) => patch(reviewId, (d) => measureStatusUpdate(d, key, v, who.email || ''))
