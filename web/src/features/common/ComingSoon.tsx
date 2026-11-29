'use client'
import { useTexts } from '@/i18n'
import { EmptyState, PageHeader, Pane } from '@/ui/components/Layout'
import { Tag } from '@/ui/components/Badge'
import type { IconName } from '@/ui/components/Icon'

// Platzhalter für Bereiche, die noch umziehen: ehrlich sagen, was kommt und wo man bis dahin arbeitet.
export function ComingSoon({ area, stage, icon }: { area: 'me' | 'team' | 'hr' | 'salary'; stage: number; icon: IconName }) {
  const t = useTexts()
  return (
    <>
      <PageHeader title={t.areas[area].title} meta={t.areas[area].text} />
      <Pane>
        <EmptyState icon={icon} title={<span className="font-semibold text-ink">{t.soon.title}</span>} hint={t.soon.hint}
          action={<Tag tone="brand">{t.soon.stage(stage)}</Tag>} />
      </Pane>
    </>
  )
}
