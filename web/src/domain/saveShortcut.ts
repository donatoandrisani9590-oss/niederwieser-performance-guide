// Strg/⌘+S in den Bögen (U04): Das Kürzel löst denselben „Entwurf speichern“ aus wie der Knopf in der Fußleiste.
// Reine Entscheidung ohne DOM und ohne Speicherlogik: Gespeichert wird weiter nur über den Handler des Bogens.

/** Die Teile eines Tastendrucks, auf die es ankommt (passt zu KeyboardEvent). */
export interface SaveKey { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; shiftKey: boolean; isComposing: boolean; repeat: boolean }

/**
 * pass: nicht das Speichern-Kürzel, die Taste bleibt beim Browser.
 * hold: Kürzel abfangen (kein Browser-Fenster „Seite speichern“), sonst nichts tun. Gilt für eine gehaltene Taste.
 * save: Kürzel abfangen; gespeichert wird, wenn der Bogen es gerade zulässt (draftOnKey).
 */
export type SaveKeyAction = 'pass' | 'hold' | 'save'

export function saveKeyAction(e: SaveKey): SaveKeyAction {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.isComposing) return 'pass'
  if (typeof e.key !== 'string' || e.key.toLowerCase() !== 's') return 'pass'
  return e.repeat ? 'hold' : 'save'
}

/**
 * Speichert das Kürzel jetzt? Nur wenn der Bogen einen Entwurf-Knopf hat, etwas ungespeichert ist, nicht schon
 * gespeichert wird und kein Dialog den Tastendruck hat (sonst würde ein Strg+S im KI-Fenster den Bogen dahinter
 * speichern).
 */
export function draftOnKey(s: { canDraft: boolean; dirty: boolean; saving: boolean; inDialog: boolean }): boolean {
  return s.canDraft && s.dirty && !s.saving && !s.inDialog
}
