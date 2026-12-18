import type { Metadata } from 'next'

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
import { getHomepage } from '@/lib/payload'
import { buildMetadata } from '@/lib/seo'

export const revalidate = 3600

export async function generateMetadata(): Promise<Metadata> {
  const home = await getHomepage()
  return buildMetadata({ seo: home.seo, title: home.heroHeading, description: home.heroText, path: '/', absoluteTitle: true })
}

export default async function HomePage() {
  const home = await getHomepage()
  return (
    <>
      <Hero home={home} />
      <IntroSection home={home} />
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
