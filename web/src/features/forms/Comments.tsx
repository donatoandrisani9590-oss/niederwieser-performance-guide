'use client'
import { useEffect, useState } from 'react'
import { useAuth } from '@/features/auth/auth'
import { addReply, addThread, markRead, setResolved } from '@/data/comments'
import { isReadOnly } from '@/data/write'
import { COMMENT_MAX, isUnread, openThreads, sortThreads, threadsAt, type CommentKind, type CommentThread } from '@/domain/comments'
import { mailName } from '@/domain/memberActions'
import { locale, useTexts } from '@/i18n'
import { useUiStore } from '@/state/uiStore'
import { Button } from '@/ui/components/Button'
import { Icon } from '@/ui/components/Icon'
import { Modal } from '@/ui/components/Modal'
import { Chip } from '@/ui/components/Badge'
import { LevelPicker } from './parts'

// Kommentare zur Beurteilung, wie in einem Word-Dokument: an einer Stelle des Bogens schreiben Führungskräfte, die sich
// eine Person teilen, was sie anders sehen. Die Beurteilung selbst wird dadurch nie verändert, gedruckt wird nichts davon,
// und die beurteilte Person sieht die Kommentare nicht.

export interface CommentAnchor { key: string; label: string; value: string; scale?: boolean }
const when = (iso: string) => (iso ? new Date(iso).toLocaleString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '')
const toast = (text: string, tone: 'success' | 'error' = 'success') => useUiStore.getState().showToast(text, tone)

/** Kleine Marke an einer Stelle des Bogens: zeigt offene Kommentare und öffnet sie. */
export function CommentMark({ threads, anchor, onOpen, quiet = false }: { threads: CommentThread[]; anchor: CommentAnchor; onOpen: (a: CommentAnchor) => void; quiet?: boolean }) {
  const c = useTexts().form.comments
  const { user } = useAuth()
  const here = threadsAt(threads, anchor.key)
  const open = openThreads(here).length
  const unread = !!user && here.some((t) => isUnread(t, user.uid))
  const shown = open > 0 ? c.open(open) : here.length > 0 ? c.done(here.length) : c.add
  // Kompetenz-Karte K8 (U6): leise in der Fußzeile der Karte. Ohne Kommentar erscheint die Marke am Rechner nur bei Zeiger
  // über der Karte oder Fokus in ihr, ohne Zeiger (Handy) immer; mit Kommentar steht sie wie bisher immer da. Leise ist sie
  // 24 px hoch; am Handy und mit Touch bleibt die Tippfläche 44 px.
  const calm = quiet && here.length === 0
  // Offen: gelbe Plakette. Kompetenz-Karte K8: Schrift dunkel statt Amber (Amber auf dem gelben Grund nur 4,45:1, WCAG AA
  // verlangt 4,5:1), das Symbol bleibt Amber, wie in der Zeile über dem Bogen (CommentsBar)
  const look = open > 0 ? 'border-warn bg-warn-bg text-ink'
    : calm ? 'border-transparent text-ink-60 hover:bg-nw-blue-06 hover:text-nw-blue [@media(hover:hover)]:opacity-0 group-hover/card:opacity-100 group-focus-within/card:opacity-100 focus-visible:opacity-100'
      : 'border-line bg-white text-ink-60 hover:border-nw-blue-25 hover:text-nw-blue'
  return (
    // Kompetenz-Karte K8: Der Name beginnt mit dem sichtbaren Text (WCAG 2.5.3) und sagt, wer Kommentare sieht. Nachbesserung:
    // „neu für dich“ steht im Namen hinter dem sichtbaren Text, denn das aria-label ersetzt den Inhalt des Knopfs (der Punkt
    // ist nur Schmuck). data-calm: leise und noch ohne Kommentar, daran erkennt die Karte, dass unter ihr nichts zu sehen ist
    // (Gesamtprüfung: wieder gesetzt, seit die Marke wieder in der Fußzeile steht).
    <button type="button" data-testid="comment-mark" data-anchor={anchor.key} data-open={open} data-calm={calm || undefined} onClick={() => onOpen(anchor)} aria-label={c.markLabel(anchor.label, shown, unread)}
      className={`no-print inline-flex items-center gap-1.5 rounded-lg border px-2 text-xs font-medium duration-150 max-sm:min-h-11 ${quiet ? 'min-h-6 pointer-coarse:min-h-11' : 'mt-2 min-h-7'} ${calm ? 'transition' : 'transition-colors'} ${look}`}>
      <Icon name="message" size={13} className={open > 0 ? 'text-warn' : undefined} />
      <span>{shown}</span>
      {unread && <span aria-hidden data-testid="comment-unread" className="h-2 w-2 rounded-full bg-nw-blue" title={c.unread} />}
    </button>
  )
}

/** Zeile im Kopf des Bogens: wie viele Kommentare offen sind; ein Klick zeigt alle. */
export function CommentsBar({ threads, onOpen }: { threads: CommentThread[]; onOpen: () => void }) {
  const c = useTexts().form.comments
  const { user } = useAuth()
  if (threads.length === 0) return null
  const open = openThreads(threads).length
  const unread = !!user && threads.filter((t) => isUnread(t, user.uid)).length
  return (
    <div data-testid="comments-bar" className={`no-print mb-4 flex flex-wrap items-center gap-3 rounded-card border px-4 py-3 ${open > 0 ? 'border-warn bg-warn-bg' : 'border-line bg-white'}`}>
      <Icon name="message" size={18} className={open > 0 ? 'shrink-0 text-warn' : 'shrink-0 text-ink-60'} />
      <p className="min-w-0 flex-1 text-sm text-ink"><span className="font-semibold">{open > 0 ? c.barOpen(open) : c.barDone(threads.length)}</span>{unread ? ` · ${c.barUnread(unread)}` : ''} <span className="text-ink-60">{c.barHint}</span></p>
      <Button size="sm" onClick={onOpen}>{c.showAll}</Button>
    </div>
  )
}

function Thread({ t, showAnchor }: { t: CommentThread; showAnchor: boolean }) {
  const all = useTexts()
  const c = all.form.comments
  const { user, displayName } = useAuth()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  if (!user) return null
  const who = { uid: user.uid, email: user.email, name: displayName }
  const run = async (fn: () => Promise<unknown>, ok?: string) => { setBusy(true); try { await fn(); if (ok) toast(ok) } catch { toast(c.failed, 'error') } finally { setBusy(false) } }
  const name = (p: { uid: string; name: string; by: string }) => (p.uid === user.uid ? c.you : p.name || mailName(p.by))
  const done = t.status === 'resolved'
  return (
    <li data-testid="comment-thread" data-status={t.status} className={`rounded-lg border p-3 ${done ? 'border-line bg-ink-04' : 'border-line bg-white'}`}>
      <div className="flex flex-wrap items-center gap-2">
        <Chip tone={done ? 'neutral' : t.kind === 'differ' ? 'warn' : 'brand'}>{t.kind === 'differ' ? c.kindDiffer : c.kindNote}</Chip>
        {showAnchor && <span className="text-sm font-semibold text-nw-blue">{t.anchor.label}</span>}
        {t.valueAtCreate && <span className="text-xs text-ink-60">{c.valueThen(t.valueAtCreate)}</span>}
        {t.proposal ? <Chip tone="brand">{c.proposal(t.proposal)}</Chip> : null}
        {done && <span className="text-xs text-ink-60" data-testid="comment-resolved">{c.resolvedBy(mailName(t.resolvedBy || ''), when(t.resolvedAt || ''))}</span>}
      </div>
      <ol className="mt-2 space-y-2">
        {t.posts.map((p) => (
          <li key={p.id} data-testid="comment-post" className="text-sm">
            <div className="text-xs text-ink-60"><span className="font-semibold text-ink">{name(p)}</span> · {when(p.at)}</div>
            <p className="whitespace-pre-wrap text-ink">{p.text}</p>
          </li>
        ))}
      </ol>
      {!done && (
        <div className="mt-3">
          <label className="sr-only" htmlFor={`reply-${t.id}`}>{c.reply}</label>
          <textarea id={`reply-${t.id}`} rows={2} maxLength={COMMENT_MAX} className="dlg-input w-full" placeholder={c.replyPlaceholder} value={text} onChange={(e) => setText(e.target.value)} />
        </div>
      )}
      <div className="mt-2 flex flex-wrap justify-end gap-2">
        {done ? <Button size="sm" icon="undo" disabled={busy || isReadOnly()} onClick={() => run(() => setResolved(t.id, false, who), c.reopened)}>{c.reopen}</Button>
          : <>
            <Button size="sm" icon="check" disabled={busy || isReadOnly()} onClick={() => run(() => setResolved(t.id, true, who), c.resolved)}>{c.resolve}</Button>
            <Button size="sm" variant="primary" icon="send" disabled={busy || !text.trim() || isReadOnly()} onClick={() => run(async () => { await addReply(t.id, text, who); setText('') })}>{c.reply}</Button>
          </>}
      </div>
    </li>
  )
}

/** Fenster mit den Kommentaren einer Stelle (oder allen) und dem Feld für einen neuen Kommentar. */
export function CommentsDialog({ threads, anchor, appraisalId, employeeId, onClose }: { threads: CommentThread[]; anchor: CommentAnchor | null; appraisalId: string; employeeId: string; onClose: () => void }) {
  const c = useTexts().form.comments
  const { user, displayName } = useAuth()
  const [kind, setKind] = useState<CommentKind>('differ')
  const [proposal, setProposal] = useState(0)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const list = sortThreads(anchor ? threadsAt(threads, anchor.key) : threads)
  const unreadIds = user ? list.filter((t) => isUnread(t, user.uid)).map((t) => t.id).join(',') : ''
  // Beim Öffnen gelten die gezeigten Kommentare als gelesen
  useEffect(() => {
    if (!user || !unreadIds || isReadOnly()) return
    for (const id of unreadIds.split(',')) markRead(id, { uid: user.uid }).catch(() => {})
  }, [unreadIds, user])
  if (!user) return null
  const save = async () => {
    if (!anchor) return
    setBusy(true)
    try {
      await addThread({ appraisalId, employeeId, anchor: { key: anchor.key, label: anchor.label }, valueAtCreate: anchor.value, kind, proposal: proposal || undefined, text }, { uid: user.uid, email: user.email, name: displayName })
      setText(''); setProposal(0); toast(c.saved)
    } catch { toast(c.failed, 'error') } finally { setBusy(false) }
  }
  return (
    <Modal title={anchor ? c.titleAt(anchor.label) : c.titleAll} subtitle={c.lead} onClose={onClose} size="lg" busy={busy}>
      <div data-testid="comments-dialog">
        {list.length === 0 ? <p className="text-sm text-ink-60" data-testid="comments-empty">{c.empty}</p>
          : <ul className="space-y-3">{list.map((t) => <Thread key={t.id} t={t} showAnchor={!anchor} />)}</ul>}
        {anchor && (
          <fieldset className="mt-4 rounded-lg border border-nw-blue-25 bg-nw-blue-06 p-3" data-testid="comment-new">
            <legend className="px-1 text-sm font-semibold text-nw-blue">{c.newTitle}</legend>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={c.kindLabel}>
              {(['differ', 'note'] as const).map((k) => (
                <button key={k} type="button" role="radio" aria-checked={kind === k} data-testid={`comment-kind-${k}`} onClick={() => setKind(k)}
                  className={`inline-flex min-h-9 items-center rounded-lg border px-3 text-sm font-medium transition-colors duration-150 max-sm:min-h-11 ${kind === k ? 'border-nw-blue bg-nw-blue text-white' : 'border-line bg-white text-ink hover:border-nw-blue-25'}`}>{k === 'differ' ? c.kindDiffer : c.kindNote}</button>
              ))}
            </div>
            {anchor.value && <p className="mt-2 text-xs text-ink-60">{c.valueNow(anchor.value)}</p>}
            {kind === 'differ' && anchor.scale && (
              <div className="mt-3"><div className="dlg-label">{c.proposalLabel}</div><LevelPicker label={c.proposalLabel} value={proposal} onChange={(n) => setProposal(n === proposal ? 0 : n)} /></div>
            )}
            <label className="dlg-label mt-3 block" htmlFor="comment-text">{c.reason}</label>
            <textarea id="comment-text" rows={3} maxLength={COMMENT_MAX} className="dlg-input w-full" value={text} onChange={(e) => setText(e.target.value)} />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-ink-60">{c.safe}</span>
              <Button size="sm" variant="primary" icon="check" disabled={busy || !text.trim() || isReadOnly()} onClick={save}>{c.save}</Button>
            </div>
          </fieldset>
        )}
      </div>
    </Modal>
  )
}
