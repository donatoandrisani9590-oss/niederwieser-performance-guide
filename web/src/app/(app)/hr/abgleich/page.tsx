import type { Metadata } from 'next'
import { SyncScreen } from '@/features/hr/SyncScreen'

export const metadata: Metadata = { title: 'Abgleich mit dem Personalsystem' }

export default function Page() {
  return <SyncScreen />
}
