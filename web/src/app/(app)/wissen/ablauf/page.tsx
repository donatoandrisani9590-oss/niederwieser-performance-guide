import type { Metadata } from 'next'
import { CycleScreen } from '@/features/wissen/CycleScreen'

export const metadata: Metadata = { title: 'Der Ablauf im Jahr' }

export default function Page() {
  return <CycleScreen />
}
