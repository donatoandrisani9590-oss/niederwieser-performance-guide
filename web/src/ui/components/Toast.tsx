'use client'
import { useSyncExternalStore } from 'react'
import { Toaster, toast } from 'sonner'
import { useTexts } from '@/i18n'
import { Icon } from './Icon'

// Meldungen unten in der Mitte, auf Sonner aufgebaut: mehrere Meldungen stapeln sich (vorher verdrängte die neue
// die alte), sie lassen sich wegwischen, und beim Überfahren hält die Zeit an. Aussehen bleibt unser Designsystem:
// Sonner liefert nur Verhalten (unstyled). Aufruf überall gleich über useUiStore.getState().showToast(...).
export type ToastKind = 'info' | 'success' | 'error'
export interface ToastAction { label: string; run: () => void }

/** Meldung zeigen. Dieselbe Meldung zweimal ergibt eine Karte mit neuer Laufzeit, nicht zwei gleiche. */
export function pushToast(message: string, kind: ToastKind = 'info', action?: ToastAction) {
  // Mit Aktions-Knopf länger stehen lassen, Fehler länger als Erfolg
  const duration = action ? 8000 : kind === 'error' ? 6000 : 3500
  toast.custom((id) => (
    // role="status" zum Auffinden; angesagt wird über die Live-Region von Sonner (deshalb hier aria-live="off")
    <div role="status" aria-live="off" className="flex w-full items-center gap-2.5 rounded-card bg-ink px-3.5 py-2.5 text-sm text-white shadow-float">
      {kind === 'success' && <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-ok text-white"><Icon name="check" size={12} className="[stroke-width:3]" /></span>}
      {kind === 'error' && <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-danger text-white"><Icon name="x" size={12} className="[stroke-width:3]" /></span>}
      <span className="min-w-0 flex-1">{message}</span>
      {/* Am Handy mindestens 44 px hoch (Inzwischen gelöscht, Nachbesserung nach der Gesamtprüfung: erster Knopf in einer Meldung) */}
      {action && (
        <button type="button" onClick={() => { action.run(); toast.dismiss(id) }}
          className="shrink-0 rounded-md bg-white/15 px-2.5 py-1 text-xs font-semibold text-white max-sm:min-h-11 transition-[background-color,transform] duration-150 hover:scale-[1.02] hover:bg-white/25 active:scale-[.97]">
          {action.label}
        </button>
      )}
    </div>
  ), { id: `${kind}:${message}`, duration })
}

export function Toast() {
  const t = useTexts()
  // Am Handy stehen Meldungen oben unter der Kopfzeile: Unten liegen die Speicherleiste und die Fenster (Blatt von unten),
  // deren Knöpfe eine Meldung sonst verdeckt.
  const phone = useSyncExternalStore(
    (on) => { const m = window.matchMedia('(max-width: 639px)'); m.addEventListener('change', on); return () => m.removeEventListener('change', on) },
    () => window.matchMedia('(max-width: 639px)').matches, () => false)
  return <Toaster position={phone ? 'top-center' : 'bottom-center'} visibleToasts={3} gap={8} offset={24} mobileOffset={{ top: 'calc(64px + env(safe-area-inset-top))', left: 16, right: 16 }} containerAriaLabel={t.common.notices}
    toastOptions={{ unstyled: true }} style={{ '--width': 'min(560px, calc(100vw - 32px))' } as React.CSSProperties} />
}
