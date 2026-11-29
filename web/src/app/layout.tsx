import type { Metadata } from 'next'
import '@fontsource-variable/inter'
import './globals.css'
import { Providers } from './providers'

export const metadata: Metadata = {
  // Jede Seite nennt ihren Namen, der Rest wird angehängt: „Team · Performance Manager · Niederwieser“
  title: { default: 'Performance Manager · Niederwieser', template: '%s · Performance Manager · Niederwieser' },
  description: 'Zielvereinbarung, Selbstreflexion und Beurteilung an einem Ort.',
  robots: { index: false, follow: false },
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="de" className="h-full">
      <body className="min-h-full">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
