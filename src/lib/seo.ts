import type { Metadata } from 'next'

import type { Media, SiteSetting } from '@/payload-types'

import { absoluteUrl } from './paths'
import { getSettings } from './payload'
import { asMedia } from './utils'

export type SeoGroup = {
  title?: string | null
  description?: string | null
  canonical?: string | null
  ogTitle?: string | null
  ogDescription?: string | null
  ogImage?: unknown
  noIndex?: boolean | null
  noFollow?: boolean | null
} | null | undefined

type BuildArgs = {
  seo?: SeoGroup
  /** Fallback title (usually the document title) */
  title?: string | null
  /** Fallback description (excerpt / intro) */
  description?: string | null
  /** Fallback image */
  image?: unknown
  /** Public path of the page, e.g. /about-us/ */
  path: string
  type?: 'website' | 'article'
  publishedTime?: string | null
  modifiedTime?: string | null
  /** Use the title verbatim (no template) */
  absoluteTitle?: boolean
}

const imageUrl = (m: Media | null) => {
  if (!m?.url) return null
  const og = m.sizes?.og?.url
  return absoluteUrl(og || m.url)
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s)

/** Builds complete Next.js metadata for any page from its CMS SEO group with sensible fallbacks. */
export async function buildMetadata(args: BuildArgs): Promise<Metadata> {
  const settings = (await getSettings().catch(() => null)) as SiteSetting | null
  const seo = args.seo || {}
  const template = settings?.titleTemplate || '%s | General Tobacco Karachi'
  const baseTitle = seo.title || args.title || settings?.defaultTitle || 'General Tobacco Karachi'
  const fullTitle = (seo.title || args.absoluteTitle) ? baseTitle : template.replace('%s', baseTitle)
  const description = clip(seo.description || args.description || settings?.defaultDescription || '', 170)
  const canonical = seo.canonical || absoluteUrl(args.path)
  const img =
    imageUrl(asMedia(seo.ogImage)) || imageUrl(asMedia(args.image)) || imageUrl(asMedia(settings?.defaultOgImage))
  const sitewideNoIndex = Boolean(settings?.discourageIndexing)
  const index = !(seo.noIndex || sitewideNoIndex)
  const follow = !(seo.noFollow || sitewideNoIndex)

  return {
    title: { absolute: fullTitle },
    description,
    alternates: { canonical },
    robots: {
      index,
      follow,
      googleBot: { index, follow, 'max-image-preview': 'large', 'max-snippet': -1 },
    },
    openGraph: {
      type: args.type || 'website',
      url: canonical,
      siteName: settings?.siteName || 'General Tobacco Karachi',
      title: seo.ogTitle || seo.title || args.title || fullTitle,
      description: seo.ogDescription || description,
      locale: 'en_US',
      ...(img ? { images: [{ url: img, width: 1200, height: 630 }] } : {}),
      ...(args.type === 'article'
        ? { publishedTime: args.publishedTime || undefined, modifiedTime: args.modifiedTime || undefined }
        : {}),
    },
    twitter: {
      card: img ? 'summary_large_image' : 'summary',
      title: seo.ogTitle || seo.title || args.title || fullTitle,
      description: seo.ogDescription || description,
      ...(settings?.twitterHandle ? { site: settings.twitterHandle } : {}),
      ...(img ? { images: [img] } : {}),
    },
  }
}
