import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  GlobalAfterChangeHook,
} from 'payload'

/**
 * Content is statically generated and cached. Whenever content changes in the CMS
 * we purge the full-route cache so the public site reflects edits immediately.
 * The site is small enough that a layout-wide purge is simpler and safer than
 * tracking every page that embeds a given document (menus, cards, footers…).
 */
const purge = async (reason: string, payloadLogger?: { info: (m: string) => void }) => {
  if (process.env.PAYLOAD_DISABLE_REVALIDATE === 'true') return
  try {
    const { revalidatePath } = await import('next/cache')
    revalidatePath('/', 'layout')
    payloadLogger?.info(`Revalidated site cache (${reason})`)
  } catch {
    // Outside a Next.js request (seed scripts, CLI) there is no cache to purge.
  }
}

export const revalidateAfterChange: CollectionAfterChangeHook = async ({ doc, collection, req, context }) => {
  if (!context?.skipRevalidate) await purge(`${collection.slug} changed`, req.payload.logger)
  return doc
}

export const revalidateAfterDelete: CollectionAfterDeleteHook = async ({ doc, collection, req, context }) => {
  if (!context?.skipRevalidate) await purge(`${collection.slug} deleted`, req.payload.logger)
  return doc
}

export const revalidateGlobal: GlobalAfterChangeHook = async ({ doc, global, req, context }) => {
  if (!context?.skipRevalidate) await purge(`${global.slug} changed`, req.payload.logger)
  return doc
}

export const revalidateHooks = {
  afterChange: [revalidateAfterChange],
  afterDelete: [revalidateAfterDelete],
}
