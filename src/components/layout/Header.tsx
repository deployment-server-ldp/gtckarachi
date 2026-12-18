import { paths } from '@/lib/paths'
import { resolveLink } from '@/lib/links'
import { getContinents, getHeader, getProducts, getServices, getSettings } from '@/lib/payload'
import { asMedia } from '@/lib/utils'

import { HeaderClient, type NavItem } from './HeaderClient'

/** Loads navigation data server-side and hands a minimal, serialisable shape to the client header. */
export const Header = async () => {
  const [header, settings, services, products, continents] = await Promise.all([
    getHeader(),
    getSettings(),
    getServices(),
    getProducts(20),
    getContinents(),
  ])

  const items: NavItem[] = (header.items ?? [])
    .map((item) => {
      const link = resolveLink(item.link as never, settings.whatsappUrl)
      if (!link) return null
      const nav: NavItem = { ...link, dropdown: (item.dropdown ?? 'none') as NavItem['dropdown'] }
      if (item.dropdown === 'custom') {
        nav.children = (item.children ?? [])
          .map((c) => {
            const l = resolveLink(c.link as never, settings.whatsappUrl)
            return l ? { ...l, description: c.description ?? undefined } : null
          })
          .filter(Boolean) as NavItem['children']
      }
      return nav
    })
    .filter(Boolean) as NavItem[]

  const limit = header.megaMenuProductLimit ?? 10
  const logo = asMedia(settings.logo)
  const logoDark = asMedia(settings.logoOnDark) || logo

  return (
    <HeaderClient
      items={items}
      siteName={settings.siteName || 'General Tobacco Karachi'}
      logo={logo ? { url: logo.url!, alt: logo.alt, width: logo.width ?? 200, height: logo.height ?? 60 } : null}
      logoDark={logoDark ? { url: logoDark.url!, alt: logoDark.alt, width: logoDark.width ?? 200, height: logoDark.height ?? 60 } : null}
      whatsappUrl={settings.whatsappUrl || 'https://wa.me/923011111184'}
      ctaLabel={header.showCta === false ? null : settings.ctaShortLabel || 'Contact Our Team'}
      services={services.map((s) => ({ href: paths.service(s.slug), label: s.shortTitle || s.title, description: s.excerpt }))}
      products={products
        .filter((p) => p.showInMenu !== false)
        .slice(0, limit)
        .map((p) => {
          const img = asMedia(p.image)
          const brand = typeof p.brand === 'object' && p.brand ? p.brand.name : null
          return {
            href: paths.product(p.slug),
            name: p.name,
            series: p.seriesLabel || brand || '',
            accent: p.accentColor || '#C4161C',
            image: img?.url ? { url: img.sizes?.card?.url || img.url, alt: img.alt || p.name } : null,
          }
        })}
      continents={continents.map((c) => ({
        href: paths.continent(c.slug),
        name: c.name,
        region: c.mapRegion || c.slug,
        countries: c.countryList.slice(0, 6).map((k) => ({ href: paths.country(c.slug, k.slug as string), name: k.name as string })),
        countryCount: c.countryList.length,
      }))}
    />
  )
}
