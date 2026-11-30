import type { Metadata } from 'next'
import { VersionsScreen } from '@/features/hr/VersionsScreen'

export const metadata: Metadata = { title: 'Versionen' }

export default function Page() {
  return <VersionsScreen />
}
