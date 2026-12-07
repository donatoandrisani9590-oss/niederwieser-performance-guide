'use client'
import { useEffect, type ReactNode } from 'react'
import { AuthProvider } from '@/features/auth/auth'
import { restoreLang } from '@/i18n'
import { Toast } from '@/ui/components/Toast'

// Alles, was die ganze App braucht: Anmeldung, die gemerkte Sprache und die Meldungen (Toast) als dauerhaft gemountete Live-Region.
export function Providers({ children }: { children: ReactNode }) {
  useEffect(() => { restoreLang() }, [])
  return (
    <AuthProvider>
      {children}
      <Toast />
    </AuthProvider>
  )
}
