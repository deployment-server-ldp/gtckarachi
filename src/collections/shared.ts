import type { CollectionConfig } from 'payload'

/** Draft/publish workflow with autosave, revision history and scheduled publishing. */
export const draftVersions: CollectionConfig['versions'] = {
  maxPerDoc: 50,
  drafts: {
    autosave: { interval: 2000 },
    schedulePublish: true,
    validate: false,
  },
}

/** Opens the public page in draft mode from the admin "Preview" button. */
export const previewFor =
  (collection: string) =>
  (doc: Record<string, unknown>): string | null => {
    if (!doc?.slug) return null
    const params = new URLSearchParams({
      collection,
      slug: String(doc.slug),
      secret: process.env.PREVIEW_SECRET || '',
    })
    if (collection === 'countries' && doc.continent) {
      params.set('id', String(doc.id ?? ''))
    }
    return `/next/preview?${params.toString()}`
  }
