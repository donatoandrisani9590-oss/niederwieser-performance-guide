import type { Metadata } from 'next'
import { ReportingScreen } from '@/features/hr/ReportingScreen'

export const metadata: Metadata = { title: 'Berichtslinien' }

export default function Page() {
  return <ReportingScreen />
}
