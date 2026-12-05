import type { Metadata } from 'next'
import { HrScreen } from '@/features/hr/HrScreen'

export const metadata: Metadata = { title: 'HR' }

export default function Page() {
  return <HrScreen />
}
