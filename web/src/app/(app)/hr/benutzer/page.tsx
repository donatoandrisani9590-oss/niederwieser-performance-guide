import type { Metadata } from 'next'
import { UsersScreen } from '@/features/hr/UsersScreen'

export const metadata: Metadata = { title: 'Benutzer' }

export default function Page() {
  return <UsersScreen />
}
