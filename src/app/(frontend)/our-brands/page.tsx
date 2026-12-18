import type { Metadata } from 'next'

import { ProductGrid } from '@/components/cards/ProductCard'
import { CTASection } from '@/components/ui/CTASection'
import { PageHero } from '@/components/ui/PageHero'
import { paths } from '@/lib/paths'
import { getLandingPages, getProducts } from '@/lib/payload'
import { buildMetadata } from '@/lib/seo'

export const revalidate = 3600

export async function generateMetadata(): Promise<Metadata> {
  const { brands } = await getLandingPages()
  return buildMetadata({ seo: brands?.seo, title: brands?.heading || 'Our Brands', description: brands?.intro, image: brands?.heroImage, path: paths.brands() })
}

export default async function BrandsPage() {
  const [{ brands: l }, products] = await Promise.all([getLandingPages(), getProducts(100)])
  return (
    <>
      <PageHero eyebrow={l?.eyebrow} heading={l?.heading || 'Our Brands'} intro={l?.intro} image={l?.heroImage} crumbs={[{ name: 'Our Brands', path: paths.brands() }]} />
      <section className="bg-ink py-20 lg:py-28">
        <div className="container-site">
          {products.length ? <ProductGrid products={products} dark /> : <p className="text-white/60">Products will be published soon.</p>}
        </div>
      </section>
      <CTASection />
    </>
  )
}
