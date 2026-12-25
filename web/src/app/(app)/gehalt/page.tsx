import type { Metadata } from 'next'
import { SalaryScreen } from '@/features/salary/SalaryScreen'

export const metadata: Metadata = { title: 'Gehaltsrunde' }

export default function Page() {
  return <SalaryScreen />
}
