import type { Metadata } from 'next'
import { HandoverScreen } from '@/features/hr/HandoverScreen'

export const metadata: Metadata = { title: 'Übergabe' }

export default function Page() {
  return <HandoverScreen />
}
