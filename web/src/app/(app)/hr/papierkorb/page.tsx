import type { Metadata } from 'next'
import { TrashScreen } from '@/features/hr/TrashScreen'

export const metadata: Metadata = { title: 'Papierkorb' }

export default function Page() {
  return <TrashScreen />
}
