import type { MetadataRoute } from 'next'

import { absoluteUrl } from '@/lib/paths'
import { getPayloadClient } from '@/lib/payload'

export const revalidate = 3600

export default async function robots(): Promise<MetadataRoute.Robots> {
  let discourage = false
  try {
    const payload = await getPayloadClient()
    discourage = Boolean((await payload.findGlobal({ slug: 'site-settings', depth: 0 })).discourageIndexing)
  } catch {
    /* default: allow */
  }
  if (discourage) return { rules: [{ userAgent: '*', disallow: '/' }] }
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin/', '/api/', '/next/'] }],
    sitemap: absoluteUrl('/sitemap.xml'),
  }
}
