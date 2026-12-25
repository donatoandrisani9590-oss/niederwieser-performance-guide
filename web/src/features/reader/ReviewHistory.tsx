'use client'
// Nachträgliche Änderungen einer freigegebenen Beurteilung (Entscheidungen vom 21.12.2026): je Änderung Datum, wer, die
// Begründung und die Liste alt → neu, neueste zuerst. Jede frühere Fassung lässt sich nur lesend öffnen.
import { sharedHistoryOf, type SharedHistoryEntry } from '@/domain/reviewChanges'
import { locale, useTexts } from '@/i18n'
import { Button } from '@/ui/components/Button'
import { ChangeList } from './ChangeList'

const day = (raw: string) => { const d = new Date(raw); return isNaN(d.getTime()) ? '' : d.toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) }

export function ReviewHistory({ doc, onOpenPrev }: { doc: Record<string, unknown>; onOpenPrev: (e: SharedHistoryEntry) => void }) {
  const c = useTexts().reshare
  const entries = sharedHistoryOf(doc).slice().reverse()
  if (!entries.length) return null
  return (
    <section className="no-print mb-4 rounded-card border border-nw-blue-25 bg-white px-4 py-3" data-testid="review-history" aria-labelledby="review-history-title">
      <h2 id="review-history-title" className="text-sm font-semibold text-nw-blue">{c.historyTitle}</h2>
      <ol className="mt-2 divide-y divide-line">
        {entries.map((e) => (
          <li key={e.at} className="py-3 first:pt-1 last:pb-1" data-testid="review-history-entry">
            <p className="text-sm font-medium text-ink">{c.changedOn(day(e.at), e.byName || e.by)}</p>
            {e.reason && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-ink"><span className="text-xs font-medium text-ink-60">{c.reasonLabel}: </span>{e.reason}</p>}
            <div className="mt-2"><ChangeList changes={e.changes} /></div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {/* Kam die Änderung mit der ersten Freigabe, gibt es keine frühere freigegebene Fassung zu öffnen (22.12.2026) */}
              {Object.keys(e.prev).length > 0 && <Button size="sm" variant="ghost" icon="file-text" className="-ml-2 text-nw-blue" onClick={() => onOpenPrev(e)}>{c.openPrev(day(e.prevAt || e.at))}</Button>}
              {e.prevAcknowledgedAt && <span className="text-xs text-ink-60">{c.prevAck(day(e.prevAcknowledgedAt))}</span>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
