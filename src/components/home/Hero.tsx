import { paths } from '@/lib/paths'
import { getProducts, getSettings } from '@/lib/payload'
import { asMedia } from '@/lib/utils'
import type { Homepage, Product } from '@/payload-types'

import { productSeries } from '../cards/ProductCard'
import { HeroScroll, type HeroProduct } from './HeroScroll'

export const Hero = async ({ home }: { home: Homepage }) => {
  const [settings, all] = await Promise.all([getSettings(), getProducts(50)])
  let selected = (home.heroProducts ?? []).filter((p): p is Product => typeof p === 'object' && p !== null && p._status !== 'draft')
  if (!selected.length) selected = all.filter((p) => p.showInHero)
  if (!selected.length) selected = all.slice(0, 5)

  const products: HeroProduct[] = selected.map((p) => {
    const img = asMedia(p.image)
    return {
      id: p.id,
      name: p.name,
      series: productSeries(p),
      href: paths.product(p.slug),
      accent: p.accentColor || '#C4161C',
      tagline: p.tagline,
      image: img?.url ? { url: img.sizes?.large?.url || img.url, alt: img.alt || p.name } : null,
      presentation: p.presentation3d === 'pack' ? 'pack' : 'photo',
    }
  })
  const bg = asMedia(home.heroBackground)

  return (
    <HeroScroll
      eyebrow={home.heroEyebrow}
      heading={home.heroHeading}
      text={home.heroText}
      primaryLabel={home.heroPrimaryLabel || 'Discuss Your Manufacturing Requirements'}
      secondaryLabel={home.heroSecondaryLabel || 'Explore Our Capabilities'}
      whatsappUrl={settings.whatsappUrl}
      secondaryHref="#capabilities"
      products={products}
      background={bg?.url ? { url: bg.url, alt: bg.alt } : null}
      webgl={settings.experience?.webgl !== false}
    />
  )
}
