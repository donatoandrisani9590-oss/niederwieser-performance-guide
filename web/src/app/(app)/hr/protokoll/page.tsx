import type { Metadata } from 'next'
import { AuditScreen } from '@/features/hr/AuditScreen'

export const metadata: Metadata = { title: 'Protokoll' }

export default function Page() {
  return <AuditScreen />
}
