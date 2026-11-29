'use client'
import { create } from 'zustand'

// Merkt, ob ein Bogen ungespeicherte Eingaben hat. Die Hülle fragt nach, bevor sie die Seite wechselt.
export const useFormGuard = create<{ dirty: boolean; setDirty: (dirty: boolean) => void }>((set) => ({ dirty: false, setDirty: (dirty) => set({ dirty }) }))
