'use client'
// Zugangs-Links (neue Sammlungen accessLinks und linkSessions, Ergänzung vom 02.12.2026): Je Zugangscode ein kleines
// Dokument, das auf den Mitarbeiter-Eintrag zeigt. Damit findet der Mitarbeiter-Link seinen Eintrag, ohne dass die
// Mitarbeiterliste für jede Anmeldung lesbar sein muss (Regeln Stufe 2b). Vorhandene Unterlagen und
// Mitarbeiter-Einträge werden dabei nicht verändert; der Zugangscode am Eintrag bleibt, wie er ist.
import { isReadOnly, setDoc } from '@/data/write'
import { doc, getDoc } from 'firebase/firestore'
import { firebase } from './firebase'

const usable = (code: unknown): code is string => typeof code === 'string' && code.length >= 4 && code !== 'pending' && !code.includes('/')
const link = (code: string) => doc(firebase().db, 'accessLinks', code)

/** Legt das Dokument zum Zugangscode an (beim Anlegen eines Mitarbeiters). Ein Fehler stört das Anlegen nicht. */
export async function writeAccessLink(memberId: string, code: unknown, uid: string): Promise<void> {
  if (!usable(code)) return
  try { await setDoc(link(code), { memberId, createdAt: new Date().toISOString(), createdByUid: uid }) } catch (err) { console.warn('Zugangs-Link nicht angelegt:', (err as { code?: string }).code || err) }
}

const checked = new Set<string>()
/**
 * Nachziehen für Einträge, die es schon gibt (auch aus der bisherigen App): Fehlt das Dokument zum Zugangscode,
 * wird es angelegt. Läuft still im Hintergrund, je Code einmal pro Sitzung; in der Leseprobe passiert nichts.
 */
export async function ensureAccessLinks(members: { id: string; accessCode?: unknown }[], uid: string): Promise<void> {
  if (isReadOnly()) return
  for (const m of members) {
    const code = m.accessCode
    if (!usable(code) || checked.has(code)) continue
    checked.add(code)
    try { if (!(await getDoc(link(code))).exists()) await setDoc(link(code), { memberId: m.id, createdAt: new Date().toISOString(), createdByUid: uid }) } catch { /* Regeln kennen die Sammlung noch nicht: dann bleibt es beim bisherigen Weg */ }
  }
}

/** Mitarbeiter-Link: Eintrag zum Zugangscode. null, wenn es das Dokument (noch) nicht gibt oder es nicht lesbar ist. */
export async function memberIdForCode(code: string): Promise<string | null> {
  if (!usable(code)) return null
  try { const snap = await getDoc(link(code)); return snap.exists() ? String(snap.data().memberId || '') || null : null } catch { return null }
}
