'use client'
// Ziele-Nachtrag Z1: Konto-Eintrag der Führungskraft (registeredUsers/<uid>) für ihren Namen im Bogen. Nur lesen.
// Ein Fehler blockiert das Öffnen nie: dann ohne Profil (Name aus den Unterlagen oder der Adresse, domain/goalsBackfill.ts).
// Ziele-Nachtrag Z2: Unterlagen der Person vom Server (findGoalsOnServer), damit keine zweite digitale Zielvereinbarung
// entsteht. Nur lesen; ein Fehler wird weitergegeben (dann wird nichts angelegt).
import { collection, doc, getDoc, getDocsFromServer, query, where } from 'firebase/firestore'
import { firebase } from './firebase'
import type { OwnerProfile } from '@/domain/goalsBackfill'
import type { AppraisalDoc } from '@/domain/placement'

export async function fetchOwnerProfile(uid: string): Promise<OwnerProfile | null> {
  if (!uid) return null
  try {
    const snap = await getDoc(doc(firebase().db, 'registeredUsers', uid))
    return snap.exists() ? (snap.data() as OwnerProfile) : null
  } catch { return null }
}

/**
 * Ziele-Nachtrag Z2: Alle Unterlagen der Person, nur vom Server (ein veralteter Stand aus dem Zwischenspeicher könnte eine
 * Zielvereinbarung übersehen; Muster data/selfDoc.ts). Gleiche Abfrage wie fetchMemberDocs. Ein Fehler wird weitergegeben.
 */
export async function findGoalsOnServer(memberId: string): Promise<AppraisalDoc[]> {
  const snap = await getDocsFromServer(query(collection(firebase().db, 'teamAppraisals'), where('employeeId', '==', memberId)))
  return snap.docs.map((d) => ({ ...d.data(), id: d.id }) as AppraisalDoc)
}
