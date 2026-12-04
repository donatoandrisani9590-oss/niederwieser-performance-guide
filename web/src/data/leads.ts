'use client'
// Hat diese Person ein eigenes Team? NUR LESEN. Grundlage für die Vorbelegung „Mit Führungsverantwortung“ in
// Selbstreflexion und Beurteilung (Wunsch des Auftraggebers vom 04.12.2026). Gezählt wird wie unter „Mein Team“:
// Mitarbeiter-Einträge, die dem Konto der Person gehören. Der eigene Eintrag zählt nicht. Schlägt das Lesen fehl
// (kein Konto, keine Rechte), gilt „kein Team“ und der Bogen verhält sich wie bisher.
import { collection, getDocs, query, where } from 'firebase/firestore'
import { firebase } from './firebase'

export async function leadsTeam(who: { uid?: string | null; email?: string | null }): Promise<boolean> {
  try {
    const { db } = firebase()
    const mail = String(who.email || '').trim().toLowerCase()
    const uids = new Set<string>(who.uid ? [who.uid] : [])
    if (!who.uid && mail) {
      const accounts = await getDocs(query(collection(db, 'registeredUsers'), where('email', '==', mail)))
      accounts.docs.forEach((d) => uids.add(String(d.data().uid || d.id)))
    }
    for (const uid of uids) {
      const team = await getDocs(query(collection(db, 'teamMembers'), where('userId', '==', uid)))
      if (team.docs.some((d) => !mail || String(d.data().email || '').trim().toLowerCase() !== mail)) return true
    }
  } catch { /* wie bisher: keine Vorbelegung */ }
  return false
}
