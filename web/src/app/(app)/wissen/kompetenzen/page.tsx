import type { Metadata } from 'next'
import { CompetenciesScreen } from '@/features/wissen/CompetenciesScreen'

export const metadata: Metadata = { title: 'Kompetenzen' }

export default function Page() {
  return <CompetenciesScreen />
}
