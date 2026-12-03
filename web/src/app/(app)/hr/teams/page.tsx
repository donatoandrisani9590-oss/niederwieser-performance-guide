import type { Metadata } from 'next'
import { TeamsScreen } from '@/features/hr/TeamsScreen'

export const metadata: Metadata = { title: 'Teams der Führungskräfte' }

export default function Page() {
  return <TeamsScreen />
}
