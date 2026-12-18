/** Single source of truth for public URL structure. All paths end with a trailing slash. */
export type DocRef =
  | { relationTo: 'pages' | 'services' | 'products' | 'posts' | 'continents' | 'countries'; value: unknown }
  | null
  | undefined

export const paths = {
  home: () => '/',
  about: () => '/about-us/',
  contact: () => '/contact-us/',
  services: () => '/services/',
  service: (slug: string) => `/${slug}/`,
  page: (slug: string) => (slug === 'home' ? '/' : `/${slug}/`),
  brands: () => '/our-brands/',
  product: (slug: string) => `/product/${slug}/`,
  exports: () => '/global-exports/',
  continent: (slug: string) => `/global-exports/${slug}/`,
  country: (continent: string, slug: string) => `/global-exports/${continent}/${slug}/`,
  blog: (page = 1) => (page > 1 ? `/blog/page/${page}/` : '/blog/'),
  post: (slug: string) => `/blog/${slug}/`,
  category: (slug: string) => `/blog/category/${slug}/`,
  tag: (slug: string) => `/blog/tag/${slug}/`,
}

type Sluggable = { slug?: string | null; continent?: unknown }

/** Resolve a CMS relationship (populated) to its public path. */
export const pathForDoc = (collection: string, doc: unknown): string | null => {
  if (!doc || typeof doc !== 'object') return null
  const d = doc as Sluggable
  if (!d.slug) return null
  switch (collection) {
    case 'pages':
      return paths.page(d.slug)
    case 'services':
      return paths.service(d.slug)
    case 'products':
      return paths.product(d.slug)
    case 'posts':
      return paths.post(d.slug)
    case 'continents':
      return paths.continent(d.slug)
    case 'countries': {
      const c = d.continent as Sluggable | undefined
      return c && typeof c === 'object' && c.slug ? paths.country(c.slug, d.slug) : null
    }
    default:
      return null
  }
}

export const absoluteUrl = (path: string) => {
  const base = (process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000').replace(/\/$/, '')
  return path.startsWith('http') ? path : `${base}${path.startsWith('/') ? '' : '/'}${path}`
}
