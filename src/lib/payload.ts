import 'server-only'

import config from '@payload-config'
import { draftMode } from 'next/headers'
import { getPayload, type Where } from 'payload'
import { cache } from 'react'

import type {
  AboutPage,
  Footer,
  Header,
  Homepage,
  LandingPage,
  SiteSetting,
} from '@/payload-types'

export const getPayloadClient = cache(() => getPayload({ config }))

/** True when an editor is previewing drafts from the CMS. */
export const isDraft = async () => {
  try {
    return (await draftMode()).isEnabled
  } catch {
    return false
  }
}

/** Visitors only ever see published content. */
export const publishedWhere = (draft: boolean, extra?: Where): Where | undefined => {
  if (draft) return extra
  const published: Where = { _status: { equals: 'published' } }
  return extra ? { and: [published, extra] } : published
}

/* ── Globals ───────────────────────────────────────────────── */
const global = async <T,>(slug: 'site-settings' | 'header' | 'footer' | 'homepage' | 'about-page' | 'landing-pages', depth = 1) => {
  const payload = await getPayloadClient()
  return (await payload.findGlobal({ slug, depth })) as T
}
export const getSettings = cache(() => global<SiteSetting>('site-settings'))
export const getHeader = cache(() => global<Header>('header', 2))
export const getFooter = cache(() => global<Footer>('footer', 2))
export const getHomepage = cache(() => global<Homepage>('homepage', 2))
export const getAboutPage = cache(() => global<AboutPage>('about-page', 2))
export const getLandingPages = cache(() => global<LandingPage>('landing-pages', 1))

/* ── Collections ───────────────────────────────────────────── */
export const getServices = cache(async () => {
  const payload = await getPayloadClient()
  const draft = await isDraft()
  const res = await payload.find({
    collection: 'services',
    where: publishedWhere(draft),
    draft,
    sort: 'order',
    limit: 50,
    depth: 1,
  })
  return res.docs
})

export const getProducts = cache(async (limit = 50) => {
  const payload = await getPayloadClient()
  const draft = await isDraft()
  const res = await payload.find({
    collection: 'products',
    where: publishedWhere(draft),
    draft,
    sort: '_order',
    limit,
    depth: 1,
  })
  return res.docs
})

export const getContinents = cache(async () => {
  const payload = await getPayloadClient()
  const draft = await isDraft()
  const [continents, countries] = await Promise.all([
    payload.find({ collection: 'continents', where: publishedWhere(draft), draft, sort: 'order', limit: 50, depth: 1 }),
    payload.find({
      collection: 'countries',
      where: publishedWhere(draft),
      draft,
      sort: 'name',
      limit: 500,
      depth: 0,
      select: { name: true, slug: true, continent: true, excerpt: true },
    }),
  ])
  return continents.docs.map((c) => ({
    ...c,
    countryList: countries.docs.filter((k) => (typeof k.continent === 'object' ? k.continent?.id : k.continent) === c.id),
  }))
})

export const getApprovedStats = cache(async (placement: 'capabilities' | 'experience' | 'about') => {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'statistics',
    where: { and: [{ status: { equals: 'approved' } }, { placement: { contains: placement } }] },
    sort: 'order',
    limit: 12,
    depth: 0,
  })
  return res.docs
})

export const getLatestPosts = cache(async (limit = 3) => {
  const payload = await getPayloadClient()
  const draft = await isDraft()
  const res = await payload.find({
    collection: 'posts',
    where: publishedWhere(draft),
    draft,
    sort: '-publishedAt',
    limit,
    depth: 1,
    select: { title: true, slug: true, excerpt: true, featuredImage: true, categories: true, publishedAt: true },
  })
  return res.docs
})

export const getApprovedTestimonials = cache(async () => {
  const payload = await getPayloadClient()
  const res = await payload.find({ collection: 'testimonials', where: { approved: { equals: true } }, limit: 12, depth: 0 })
  return res.docs
})
