import { draftMode } from 'next/headers'
import { redirect } from 'next/navigation'
import type { NextRequest } from 'next/server'

import { getPayloadClient } from '@/lib/payload'
import { paths } from '@/lib/paths'

/** Enables Next.js draft mode for signed-in CMS users, then opens the requested document. */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams
  const secret = sp.get('secret')
  const collection = sp.get('collection') || ''
  const slug = sp.get('slug') || ''

  if (!process.env.PREVIEW_SECRET || secret !== process.env.PREVIEW_SECRET) {
    return new Response('Invalid preview token', { status: 403 })
  }
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: req.headers })
  if (!user) return new Response('Sign in to the CMS to preview drafts', { status: 401 })
  if (!/^[a-z0-9-]+$/.test(slug)) return new Response('Invalid slug', { status: 400 })

  let target = '/'
  switch (collection) {
    case 'posts':
      target = paths.post(slug)
      break
    case 'products':
      target = paths.product(slug)
      break
    case 'services':
    case 'pages':
      target = paths.page(slug)
      break
    case 'continents':
      target = paths.continent(slug)
      break
    case 'countries': {
      const id = sp.get('id')
      if (id) {
        const doc = await payload.findByID({ collection: 'countries', id, draft: true, depth: 1 }).catch(() => null)
        const c = doc && typeof doc.continent === 'object' ? doc.continent : null
        if (c?.slug) target = paths.country(c.slug, slug)
      }
      break
    }
  }
  ;(await draftMode()).enable()
  redirect(target)
}
