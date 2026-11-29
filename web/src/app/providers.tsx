'use client'
import type { ReactNode } from 'react'
import { AuthProvider } from '@/features/auth/auth'
import { Toast } from '@/ui/components/Toast'

// Alles, was die ganze App braucht: Anmeldung und die Meldungen (Toast) als dauerhaft gemountete Live-Region.
export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      {children}
      <Toast />
    </AuthProvider>
  )
}
