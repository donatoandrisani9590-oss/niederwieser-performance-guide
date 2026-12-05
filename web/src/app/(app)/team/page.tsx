import { Suspense } from 'react'
import type { Metadata } from 'next'
import { TeamScreen } from '@/features/team/TeamScreen'
import { Skeleton } from '@/ui/components/Layout'

export const metadata: Metadata = { title: 'Mein Team' }

export default function Page() {
  // Jahr und Filter stehen in der Adresse (U02); die liest erst der Browser. Bis dahin derselbe Platzhalter wie beim
  // Laden des Teams, damit keine leere Fläche aufblitzt.
  return (
    <Suspense fallback={<div aria-busy="true" className="space-y-3"><Skeleton className="h-10 w-1/2" /><Skeleton className="h-20 w-full" /><Skeleton className="h-56 w-full" /></div>}>
      <TeamScreen />
    </Suspense>
  )
}
