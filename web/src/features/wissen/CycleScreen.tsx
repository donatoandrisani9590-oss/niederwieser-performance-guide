'use client'
import { YearCycle } from '@/features/common/YearCycle'
import { useTexts } from '@/i18n'
import { PageHeader, Pane, PaneHeader } from '@/ui/components/Layout'

// „Der Ablauf im Jahr“: der Kreis als Leiste, darunter je Schritt, was der Mitarbeiter und was die Führungskraft tut.
export function CycleScreen() {
  const t = useTexts().cycle
  return (
    <>
      <PageHeader title={t.title} meta={t.lead} />
      <div className="mb-5"><YearCycle /></div>
      <Pane className="mb-5">
        <PaneHeader title={t.tableTitle} />
        <div className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-nw-blue" tabIndex={0}>
          <table className="w-full text-sm" data-testid="cycle-table">
            <thead>
              <tr className="border-b border-line text-left text-xs text-ink-60">
                <th scope="col" className="px-4 py-2.5 font-medium">{t.cols.step}</th>
                <th scope="col" className="px-3 py-2.5 font-medium">{t.cols.when}</th>
                <th scope="col" className="px-3 py-2.5 font-medium">{t.cols.you}</th>
                <th scope="col" className="px-4 py-2.5 font-medium">{t.cols.lead}</th>
              </tr>
            </thead>
            <tbody>
              {t.steps.map((s, i) => (
                <tr key={s.key} className="border-b border-line last:border-0">
                  <th scope="row" className="min-w-[180px] px-4 py-3 text-left align-top font-semibold text-nw-blue"><span className="mr-2 tnum text-ink-60">{i + 1}</span>{s.title}</th>
                  <td className="whitespace-nowrap px-3 py-3 align-top text-ink-60">{s.when}</td>
                  <td className="min-w-[220px] px-3 py-3 align-top text-ink">{s.you}</td>
                  <td className="min-w-[220px] px-4 py-3 align-top text-ink">{s.lead}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Pane>
      <Pane>
        <PaneHeader title={t.yearTitle} />
        <p className="max-w-[72ch] p-4 text-sm text-ink">{t.yearText}</p>
      </Pane>
    </>
  )
}
