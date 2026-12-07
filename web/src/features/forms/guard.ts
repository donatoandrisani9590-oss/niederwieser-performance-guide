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
}>((set) => ({
  dirty: false, setDirty: (dirty) => set({ dirty }), leaveTo: null, askLeave: (leaveTo) => set({ leaveTo }),
  saveDraft: null, setSaveDraft: (saveDraft) => set({ saveDraft }),
}))
