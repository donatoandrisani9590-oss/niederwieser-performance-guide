import type { Metadata } from 'next'
import { KnowledgeScreen } from '@/features/wissen/KnowledgeScreen'

export const metadata: Metadata = { title: 'Wissen' }

export default function Page() {
  return <KnowledgeScreen />
}
