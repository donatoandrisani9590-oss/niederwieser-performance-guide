'use client'
import Link from 'next/link'
import { useTexts } from '@/i18n'
import { PageHeader } from '@/ui/components/Layout'
import { Icon, type IconName } from '@/ui/components/Icon'
import { Tag } from '@/ui/components/Badge'

// Wissen: die Erklärseiten als Karten. Fertige Seiten sind verlinkt, die anderen nennen ihre Etappe.
export function KnowledgeScreen() {
  const t = useTexts()
  const k = t.knowledge
  const cards: { title: string; text: string; icon: IconName; href?: string }[] = [
    { ...k.gps, icon: 'sliders', href: '/wissen/gps' },
    { ...k.levels, icon: 'table', href: '/wissen/stufen' },
    { ...k.competencies, icon: 'shield-check', href: '/wissen/kompetenzen' },
    { ...k.cycle, icon: 'calendar', href: '/wissen/ablauf' },
    { ...k.glossary, icon: 'info', href: '/wissen/glossar' },
  ]
  const body = (c: (typeof cards)[number]) => (
    <>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-nw-blue-06 text-nw-blue"><Icon name={c.icon} size={18} /></span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-md font-semibold text-nw-blue">{c.title}{!c.href && <Tag tone="neutral">{t.soon.stage(1)}</Tag>}</span>
        <span className="mt-0.5 block text-sm text-ink-60">{c.text}</span>
      </span>
    </>
  )
  return (
    <>
      <PageHeader title={k.title} meta={k.lead} />
      <ul className="grid gap-3 sm:grid-cols-2">
        {cards.map((c) => (
          <li key={c.title}>
            {c.href
              ? <Link href={c.href} className="group flex h-full items-start gap-3 rounded-card border border-line bg-white px-4 py-3.5 shadow-card transition-[border-color,box-shadow] duration-150 hover:border-nw-blue-25 hover:shadow-float">
                  {body(c)}
                  <Icon name="chevron-right" size={16} className="mt-1 shrink-0 text-ink-60 transition-transform duration-150 group-hover:translate-x-0.5" />
                </Link>
              : <div className="flex h-full items-start gap-3 rounded-card border border-line bg-white px-4 py-3.5">{body(c)}</div>}
          </li>
        ))}
      </ul>
    </>
  )
}
