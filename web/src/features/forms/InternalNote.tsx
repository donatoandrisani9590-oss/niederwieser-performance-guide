'use client'
import { useEffect, useState } from 'react'
import { useAuth } from '@/features/auth/auth'
import { loadNote, saveNote } from '@/data/notes'
import { isReadOnly } from '@/data/write'
import { NOTE_MAX, type NoteDoc } from '@/domain/notes'
import { locale, useTexts } from '@/i18n'
import { useUiStore } from '@/state/uiStore'
import { Button } from '@/ui/components/Button'
import { Icon } from '@/ui/components/Icon'

// Interne Notiz zur Beurteilung: gehört nicht zur Beurteilung, wird nicht geteilt, nicht gedruckt und liegt in einer
// eigenen Sammlung, die die beurteilte Person nicht lesen kann. Jede Person sieht nur ihre eigene Notiz.
// folding (UX U9): am Handy im geführten Ablauf nur eine Zeile zum Aufklappen. Zugeklappt bleibt alles geladen, eine noch nicht
// gespeicherte Notiz geht also nicht verloren; die Zeile sagt dann „Nicht gespeichert“.
export function InternalNote({ appraisalId, employeeId, saved, folding = false }: { appraisalId: string; employeeId: string; saved: boolean; folding?: boolean }) {
  const t = useTexts().form.note
  const { user } = useAuth()
  const [stored, setStored] = useState<NoteDoc | null>(null)
  const [text, setText] = useState('')
  const [state, setState] = useState<'loading' | 'ready' | 'unavailable'>('loading')
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!user || !saved) return
    let alive = true
    loadNote(appraisalId, user.uid).then((n) => { if (alive) { setStored(n); setText(n?.note || ''); setState('ready') } }, () => { if (alive) setState('unavailable') })
    return () => { alive = false }
  }, [appraisalId, user, saved])

  const save = async () => {
    if (!user) return
    setBusy(true)
    try { setStored(await saveNote(stored, { appraisalId, employeeId, note: text }, user)); useUiStore.getState().showToast(t.saved, 'success') } catch { useUiStore.getState().showToast(t.failed, 'error') } finally { setBusy(false) }
  }
  const when = stored ? new Date(stored.updatedAt).toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) : ''
  const dirty = text.replace(/\s+$/, '') !== (stored?.note || '')
  const away = folding && !open

  return (
    <section aria-labelledby="internal-note-title" data-testid="internal-note" className={`mt-5 rounded-xl border border-dashed border-line bg-white print:hidden ${folding ? 'px-4 py-1' : 'p-4'}`}>
      <h2 id="internal-note-title" className="text-base font-semibold text-nw-blue">
        {folding
          ? <button type="button" aria-expanded={open} aria-controls="internal-note-body" data-testid="note-toggle" onClick={() => setOpen((v) => !v)} className="flex min-h-11 w-full items-center gap-2 text-left">
              <Icon name="lock" size={16} />{t.title}
              {dirty && state === 'ready' && <span className="text-xs font-normal text-ink-60">{t.unsaved}</span>}
              <Icon name={open ? 'chevron-up' : 'chevron-down'} size={16} className="ml-auto" />
            </button>
          : <span className="flex items-center gap-2"><Icon name="lock" size={16} />{t.title}</span>}
      </h2>
      <div id="internal-note-body" hidden={away} className={folding ? 'pb-3' : undefined}>
      <p className="mt-1 text-sm text-ink-60">{t.lead}</p>
      {!saved ? <p className="mt-3 text-sm text-ink-60" data-testid="note-later">{t.later}</p>
        : state === 'unavailable' ? <p role="status" className="mt-3 text-sm text-warn" data-testid="note-unavailable">{t.unavailable}</p>
        : (
          <>
            <label htmlFor="internal-note-text" className="sr-only">{t.title}</label>
            <textarea id="internal-note-text" rows={4} maxLength={NOTE_MAX} disabled={state !== 'ready'} className="dlg-input mt-3 w-full" value={text} onChange={(e) => setText(e.target.value)} />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-ink-60" data-testid="note-when">{stored ? t.savedOn(when) : ''}</span>
              <Button size="sm" icon="check" disabled={busy || !dirty || state !== 'ready' || isReadOnly()} onClick={save}>{t.save}</Button>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
