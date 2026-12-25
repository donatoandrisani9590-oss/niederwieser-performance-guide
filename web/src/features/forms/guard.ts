'use client'
import { create } from 'zustand'
import type { LeaveSaveResult } from '@/domain/leaveSave'

// Merkt, ob ein Bogen ungespeicherte Eingaben hat. Die Hülle fragt nach, bevor sie die Seite wechselt.
// `leaveTo`: wohin jemand wechseln will, solange die Rückfrage offen ist (auch aus der Suche heraus).
// `saveDraft` (U19): Speicherfunktion des offenen Bogens für „Speichern und schließen“ in dieser Rückfrage. Nur
// flüchtiger Zustand (kein Browser-Speicher); der Bogen meldet sie im einfachen Entwurfsfall an und beim Verlassen ab.
// Sie speichert über denselben Weg wie „Entwurf speichern“ und meldet true nur, wenn das Speichern geklappt hat;
// 'timeout', wenn ein laufendes Speichern länger als die Wartezeit dauerte und deshalb nicht gespeichert wurde (N3).
export const SIGN_OUT = '#abmelden'
export type SaveDraft = () => Promise<LeaveSaveResult>
export const useFormGuard = create<{
  dirty: boolean; setDirty: (dirty: boolean) => void; leaveTo: string | null; askLeave: (href: string | null) => void
  saveDraft: SaveDraft | null; setSaveDraft: (saveDraft: SaveDraft | null) => void
  /** Ohne Rückfrage speichern und dann wechseln (Gehaltsrunde, D5): Die Seite speichert ohnehin selbst nach 2 Sekunden.
   *  Klappt das Speichern nicht (z. B. Konflikt), bleibt die Seite und zeigt ihre eigene Frage. */
  quiet: boolean; setQuiet: (quiet: boolean) => void
}>((set) => ({
  dirty: false, setDirty: (dirty) => set({ dirty }), leaveTo: null, askLeave: (leaveTo) => set({ leaveTo }),
  saveDraft: null, setSaveDraft: (saveDraft) => set({ saveDraft }),
  quiet: false, setQuiet: (quiet) => set({ quiet }),
}))

/**
 * Für Links außerhalb der Hülle (Glocke, KI-Fenster): Hat der offene Bogen ungespeicherte Eingaben, wird nicht
 * gewechselt, sondern dieselbe Rückfrage geöffnet wie beim Menü (Klick-Prüfung 19.12.2026). Sonst normaler Link.
 */
export const leaveGuard = (href: string) => (ev: { preventDefault: () => void }) => {
  const g = useFormGuard.getState()
  if (g.dirty && href !== window.location.pathname) { ev.preventDefault(); g.askLeave(href) }
}
