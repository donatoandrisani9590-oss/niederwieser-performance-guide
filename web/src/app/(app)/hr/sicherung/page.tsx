import type { Metadata } from 'next'
import { BackupScreen } from '@/features/hr/BackupScreen'

export const metadata: Metadata = { title: 'Sicherung' }

export default function Page() {
  return <BackupScreen />
}
