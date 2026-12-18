import type { Metadata } from 'next'

import { ServiceGrid } from '@/components/cards/ServiceGrid'
import { CTASection } from '@/components/ui/CTASection'
import { PageHero } from '@/components/ui/PageHero'
import { paths } from '@/lib/paths'
import { getLandingPages, getServices } from '@/lib/payload'
import { buildMetadata } from '@/lib/seo'

export const revalidate = 3600

export async function generateMetadata(): Promise<Metadata> {
  const { services } = await getLandingPages()
  return buildMetadata({ seo: services?.seo, title: services?.heading || 'Manufacturing Services', description: services?.intro, image: services?.heroImage, path: paths.services() })
}

export default async function ServicesIndex() {
  const [{ services: l }, services] = await Promise.all([getLandingPages(), getServices()])
  return (
    <>
      <PageHero eyebrow={l?.eyebrow} heading={l?.heading || 'Manufacturing Services'} intro={l?.intro} image={l?.heroImage} crumbs={[{ name: 'Services', path: paths.services() }]} />
      <section className="bg-smoke py-20 lg:py-28">
        <div className="container-site">
          <ServiceGrid services={services} />
        </div>
      </section>
      <CTASection />
    </>
  )
}
