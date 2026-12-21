import type { Metadata, Viewport } from 'next'
import { draftMode } from 'next/headers'
import { Poppins } from 'next/font/google'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { ExperienceLayer } from '@/components/experience/ExperienceLayer'
import { Intro } from '@/components/experience/Intro'
import { Analytics } from '@/components/layout/Analytics'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { WhatsAppFab } from '@/components/layout/WhatsAppFab'
import { JsonLd } from '@/components/ui/JsonLd'
import { RevealProvider } from '@/components/ui/RevealProvider'
import { absoluteUrl } from '@/lib/paths'
import { getSettings } from '@/lib/payload'
import { graph, organizationSchema, websiteSchema } from '@/lib/schema'
import { asMedia } from '@/lib/utils'

import './globals.css'

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-poppins',
})

export const viewport: Viewport = {
  themeColor: '#111111',
  width: 'device-width',
  initialScale: 1,
}

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings()
  const favicon = asMedia(s.favicon)
  return {
    metadataBase: new URL(absoluteUrl('/')),
    applicationName: s.siteName,
    title: { default: s.defaultTitle || s.siteName, template: s.titleTemplate || '%s | General Tobacco Karachi' },
    description: s.defaultDescription || undefined,
    icons: favicon?.url ? { icon: favicon.url, apple: favicon.url } : { icon: '/favicon.svg' },
    verification: {
      google: s.googleVerification || undefined,
      other: s.bingVerification ? { 'msvalidate.01': s.bingVerification } : undefined,
    },
    formatDetection: { telephone: false },
  }
}

export default async function FrontendLayout({ children }: { children: ReactNode }) {
  const settings = await getSettings()
  const { isEnabled: preview } = await draftMode()
  const xp = settings.experience
  return (
    <html lang="en" className={poppins.variable} suppressHydrationWarning>
      <body>
        {xp?.intro !== false && !preview && <Intro siteName={settings.siteName} tagline={xp?.introTagline} />}
        <a href="#main" className="sr-only z-[100] rounded bg-red px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
          Skip to content
        </a>
        {preview && (
          <div className="fixed inset-x-0 bottom-0 z-[60] flex items-center justify-center gap-4 bg-red px-4 py-2 text-xs text-white">
            Preview mode — you are viewing unpublished drafts.
            <Link prefetch={false} href="/next/exit-preview" className="underline">Exit preview</Link>
          </div>
        )}
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <WhatsAppFab href={settings.whatsappUrl} />
        <RevealProvider />
        <ExperienceLayer smoothScroll={xp?.smoothScroll !== false} customCursor={xp?.customCursor !== false} />
        <JsonLd data={graph(organizationSchema(settings), websiteSchema(settings))} />
        <Analytics ga={settings.gaMeasurementId} gtm={settings.gtmId} />
      </body>
    </html>
  )
}
