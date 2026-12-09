'use client'
// Ziele-Nachtrag Z1: Konto-Eintrag der Führungskraft (registeredUsers/<uid>) für ihren Namen im Bogen. Nur lesen.
// Ein Fehler blockiert das Öffnen nie: dann ohne Profil (Name aus den Unterlagen oder der Adresse, domain/goalsBackfill.ts).
import { doc, getDoc } from 'firebase/firestore'
import { firebase } from './firebase'
import type { OwnerProfile } from '@/domain/goalsBackfill'

export async function fetchOwnerProfile(uid: string): Promise<OwnerProfile | null> {
  if (!uid) return null
  try {
    const snap = await getDoc(doc(firebase().db, 'registeredUsers', uid))
    return snap.exists() ? (snap.data() as OwnerProfile) : null
  } catch { return null }
}
