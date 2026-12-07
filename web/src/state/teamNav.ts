'use client'
import { create } from 'zustand'
import { useAuth } from '@/features/auth/auth'
import { teamHrefFor } from '@/domain/teamView'

// Rückkehr in die Team-Liste. Alles hier lebt ausschließlich im Arbeitsspeicher: kein localStorage, kein sessionStorage,
// kein Cookie. Nach dem Neuladen ist es weg (Jahr und Filter stehen dann ohnehin in der Adresse).
//
// 1. Zuletzt geöffnete Person (U14): Wer aus einer Zeile einen Bogen, die Akte oder den Zwischenstand öffnet, findet
//    diese Person beim Zurückkommen wieder im Blick. Gemerkt wird nur die Mitglieds-ID (Modul-Variable). Die Team-Liste
//    liest sie genau einmal beim Aufbau, deshalb ohne zustand-Abo.
let remembered: string | null = null

/** Merkt die Person, deren Zeile gerade verlassen wird (ein späterer Aufruf ersetzt den früheren). */
export function rememberMember(id: string): void {
  remembered = id || null
}

/** Liefert die gemerkte Person und vergisst sie zugleich: Die Rückkehr wirkt nur einmal. */
export function takeRememberedMember(): string | null {
  const id = remembered
  remembered = null
  return id
}

// 2. Jahr und Filter der Liste (U02): Die Team-Liste schreibt bei jeder Änderung ihrer Adresse die bereinigte Query
//    hierher (domain/teamView.teamViewQuery, nie die Suche). Die Zurück-Wege der Bögen und der Wegweiser „Mein Team“
//    führen damit dorthin zurück. Je Konto wie die zuletzt Gesuchten der Suche (useRecent in CommandSearch): Nach einem
//    Kontowechsel im selben Fenster passt die uid nicht mehr, und der Rückweg ist wieder /team. Menüpunkt und
//    Start-Kachel führen bewusst weiter auf /team, „Jetzt dran“ seit U10 auf /team mit dem passenden Filter
//    (domain/teamView.teamHrefForSteps); beides ist ein frischer Einstieg im laufenden Jahr, ohne die gemerkte Query.
const useTeamView = create<{ uid: string; query: string }>(() => ({ uid: '', query: '' }))

/** Merkt die Query der Team-Liste für dieses Konto ('' = Standardansicht). */
export function rememberTeamView(uid: string, query: string): void {
  if (uid) useTeamView.setState({ uid, query })
}

/** Ziel für „zurück zur Team-Liste“: /team mit dem zuletzt gesehenen Jahr und Filter dieses Kontos, sonst /team. */
export function useTeamHref(): string {
  const uid = useAuth().user?.uid
  return useTeamView((s) => teamHrefFor(s, uid))
}
