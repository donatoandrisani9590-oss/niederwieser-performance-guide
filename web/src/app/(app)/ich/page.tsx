import type { Metadata } from 'next'
import { MyAreaScreen } from '@/features/me/MyAreaScreen'

export const metadata: Metadata = { title: 'Mein Bereich' }

export default function Page() {
  return <MyAreaScreen />
}
