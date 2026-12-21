import type { Metadata } from 'next'

import { Manifesto } from '@/components/experience/Manifesto'
import { Marquee } from '@/components/experience/Marquee'
import { Hero } from '@/components/home/Hero'
import {
  BrandsSection,
  CapabilitiesSection,
  ExperienceSection,
  ExportSection,
  InsightsSection,
  IntroSection,
  ProcessSection,
  ServicesSection,
  WhySection,
} from '@/components/home/Sections'
import { CTASection } from '@/components/ui/CTASection'
import { getHomepage, getServices } from '@/lib/payload'
import { buildMetadata } from '@/lib/seo'

export const revalidate = 3600

export async function generateMetadata(): Promise<Metadata> {
  const home = await getHomepage()
  return buildMetadata({ seo: home.seo, title: home.heroHeading, description: home.heroText, path: '/', absoluteTitle: true })
}

export default async function HomePage() {
  const [home, services] = await Promise.all([getHomepage(), getServices()])
  // Marquee falls back to the published service names until custom words are entered in the CMS.
  const marquee = home.marqueeItems?.length ? home.marqueeItems.map((m) => m.text) : services.map((s) => s.shortTitle || s.title)
  return (
    <>
      <Hero home={home} />
      <Marquee items={marquee} />
      <IntroSection home={home} />
      {home.manifesto && <Manifesto text={home.manifesto} eyebrow="Our approach" />}
      <ServicesSection home={home} />
      <CapabilitiesSection home={home} />
      <BrandsSection home={home} />
      <WhySection home={home} />
      <ExportSection home={home} />
      <ProcessSection home={home} />
      <ExperienceSection home={home} />
      <InsightsSection home={home} />
      <CTASection heading={home.ctaHeading} text={home.ctaText} label={home.ctaLabel} />
    </>
  )
}
