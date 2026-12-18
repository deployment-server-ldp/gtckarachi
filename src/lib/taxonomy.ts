import { getPayloadClient } from './payload'

export const getTaxonomy = async (collection: 'categories' | 'tags', slug: string) => {
  const payload = await getPayloadClient()
  const res = await payload.find({ collection, where: { slug: { equals: slug } }, limit: 1, depth: 1 })
  return res.docs[0] ?? null
}
