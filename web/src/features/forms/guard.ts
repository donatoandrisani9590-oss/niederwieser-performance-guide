'use client'
import { create } from 'zustand'

// Merkt, ob ein Bogen ungespeicherte Eingaben hat. Die Hülle fragt nach, bevor sie die Seite wechselt.
// `leaveTo`: wohin jemand wechseln will, solange die Rückfrage offen ist (auch aus der Suche heraus).
export const SIGN_OUT = '#abmelden'
export const useFormGuard = create<{ dirty: boolean; setDirty: (dirty: boolean) => void; leaveTo: string | null; askLeave: (href: string | null) => void }>((set) => ({
  dirty: false, setDirty: (dirty) => set({ dirty }), leaveTo: null, askLeave: (leaveTo) => set({ leaveTo }),
}))
