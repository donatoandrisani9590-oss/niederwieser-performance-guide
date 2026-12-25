'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/features/auth/auth'
import { bellOn, loadNotices, markNoticesSeen } from '@/data/notices'
import { isNewNotice, newCount, noticeHref, type Notice } from '@/domain/notices'
import { mailName } from '@/domain/memberActions'
import { locale, useTexts } from '@/i18n'
import { Icon, type IconName } from '@/ui/components/Icon'
import { Popover } from '@/ui/components/Menu'
import { leaveGuard } from '@/features/forms/guard'

// Glocke „Neu seit deinem letzten Besuch“ (Auftrag des Auftraggebers vom 07.12.2026, hinter dem Schalter bellOn).
// Zeigt Mitteilungen der letzten 60 Tage: abgegebene Selbstreflexionen im eigenen Team, die eigene freigegebene
// Beurteilung, Teilen begonnen und beendet. Öffnen merkt den Besuch; neue Einträge bleiben bis zum Schließen markiert.
const ICON: Record<Notice['kind'], IconName> = { self_submitted: 'file-text', review_shared: 'check-circle', share_started: 'users', share_ended: 'user-minus', review_changed: 'pencil', review_changed_hr: 'pencil' }
const POLL_MS = 120_000

export function Bell({ compact = false }: { compact?: boolean }) {
  const t = useTexts()
  const b = t.bell
  const { user } = useAuth()
  const [data, setData] = useState<{ seenAt: string; items: Notice[] } | null>(null)
  const [failed, setFailed] = useState(false)
  const [shownSeen, setShownSeen] = useState<string | null>(null)
  const button = useRef<HTMLButtonElement>(null)
  // Die Hülle zeichnet erst mit Anmeldung, also im Browser: Der Schalter (auch der Test-Schlüssel) lässt sich hier lesen
  const on = !!user && bellOn()
  useEffect(() => {
    if (!on) return
    let alive = true
    const load = () => loadNotices().then((d) => { if (alive) { setData(d); setFailed(false) } }, () => { if (alive) setFailed(true) })
    void load()
    const tick = () => { if (document.visibilityState === 'visible') void load() }
    const id = window.setInterval(tick, POLL_MS)
    window.addEventListener('focus', tick)
    return () => { alive = false; window.clearInterval(id); window.removeEventListener('focus', tick) }
  }, [on])
  if (!on) return null

  const count = data ? newCount(data.items, data.seenAt) : 0
  const label = count ? b.labelNew(count) : b.label
  const onTrigger = () => {
    // vor dem Umschalten: aria-expanded zeigt noch den alten Stand
    if (button.current?.getAttribute('aria-expanded') === 'true') { setShownSeen(null); return }
    if (!data) return
    setShownSeen(data.seenAt)
    if (count) void markNoticesSeen().then((r) => setData((d) => (d ? { ...d, seenAt: String(r.seenAt || d.seenAt) } : d))).catch(() => {})
  }
  const seenRef = shownSeen ?? data?.seenAt ?? ''
  const fresh = (data?.items || []).filter((n) => isNewNotice(n, seenRef))
  const older = (data?.items || []).filter((n) => !isNewNotice(n, seenRef))
  const when = (iso: string) => { const d = new Date(iso); return isNaN(d.getTime()) ? '' : d.toLocaleString(locale(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) }
  const textOf = (n: Notice) => {
    const m = n.memberName || '–', by = n.byName || (n.byEmail ? mailName(n.byEmail) : '–')
    const list = (n.others || '').split(',').map((e) => e.trim()).filter(Boolean)
    const others = (n.othersNames || '').split(',').map((e) => e.trim()).filter(Boolean).map((x) => (x.includes('@') ? mailName(x) : x)).join(', ') || list.map(mailName).join(', ')
    if (n.kind === 'self_submitted') return b.selfSubmitted(m, n.year || '')
    if (n.kind === 'review_shared') return b.reviewShared(n.year || '')
    if (n.kind === 'review_changed') return b.reviewChanged(n.year || '', by)
    if (n.kind === 'review_changed_hr') return b.reviewChangedHr(m, n.year || '', by)
    if (n.kind === 'share_started') return n.role === 'owner' ? b.shareStartedOwner(m, by, others) : b.shareStartedYou(m, by)
    return n.role === 'owner' ? b.shareEndedOwner(m, by, others, list.length === 1 && list[0] === (n.byEmail || '').toLowerCase()) : b.shareEndedYou(m, by)
  }
  const row = (n: Notice, isNew: boolean) => {
    const href = noticeHref(n)
    const inner = (
      <>
        <Icon name={ICON[n.kind]} size={16} className={`mt-0.5 shrink-0 ${isNew ? 'text-nw-blue' : 'text-ink-60'}`} />
        <span className="min-w-0 flex-1">
          <span className={`block text-sm ${isNew ? 'font-medium text-ink' : 'text-ink'}`}>{textOf(n)}</span>
          <span className="block text-xs text-ink-60 tnum">{when(n.at)}</span>
        </span>
      </>
    )
    const cls = `flex items-start gap-2.5 rounded-lg px-2 py-2 ${isNew ? 'bg-nw-blue-06' : ''}`
    return (
      <li key={n.id} data-notice={n.kind}>
        {href ? <Link href={href} onClick={leaveGuard(href)} data-popover-close className={`${cls} transition-colors duration-150 hover:bg-nw-grey-40/60`}>{inner}</Link> : <div className={cls}>{inner}</div>}
      </li>
    )
  }
  const trigger = (
    <button ref={button} type="button" onClick={onTrigger} aria-label={label} title={b.label} data-testid="bell"
      className={`relative grid shrink-0 place-items-center rounded-lg text-ink-60 transition-colors duration-150 hover:text-ink ${compact ? 'h-10 w-10 hover:bg-nw-grey-40/60' : 'h-9 w-9 border border-line bg-white hover:border-nw-blue-25 hover:text-nw-blue'}`}>
      <Icon name="bell" size={compact ? 18 : 16} />
      {count > 0 && <span aria-hidden data-testid="bell-count" className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-nw-blue px-1 text-xs font-semibold leading-none text-white tnum">{count > 9 ? '9+' : count}</span>}
    </button>
  )
  return (
    <Popover trigger={trigger} align={compact ? 'right' : 'left'} title={b.label} className="w-[min(360px,calc(100vw-24px))]">
      <div data-testid="bell-panel" className="max-h-[min(70vh,520px)] overflow-y-auto">
        {failed && !data ? <p role="alert" className="text-sm text-danger">{b.failed}</p>
          : data && data.items.length === 0 ? <p className="text-sm text-ink-60">{b.empty}</p>
          : (
            <>
              {fresh.length > 0 && <section aria-label={b.newSince}><h3 className="mb-1 text-xs font-semibold text-nw-blue">{b.newSince}</h3><ul className="space-y-0.5">{fresh.map((n) => row(n, true))}</ul></section>}
              {older.length > 0 && <section aria-label={b.earlier} className={fresh.length ? 'mt-3' : ''}><h3 className="mb-1 text-xs font-semibold text-ink-60">{b.earlier}</h3><ul className="space-y-0.5">{older.map((n) => row(n, false))}</ul></section>}
            </>
          )}
      </div>
    </Popover>
  )
}
