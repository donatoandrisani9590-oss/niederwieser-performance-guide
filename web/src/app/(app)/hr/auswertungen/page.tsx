import type { Metadata } from 'next'
import { AnalyticsScreen } from '@/features/hr/AnalyticsScreen'

export const metadata: Metadata = { title: 'Auswertungen' }

export default function Page() {
  return <AnalyticsScreen />
}
