import { pathForDoc } from './paths'

export type CmsLink = {
  type?: 'reference' | 'custom' | 'whatsapp' | null
  label?: string | null
  reference?: { relationTo: string; value: unknown } | null
  url?: string | null
  newTab?: boolean | null
}

export type ResolvedLink = { href: string; label: string; external: boolean; newTab: boolean }

export const resolveLink = (link: CmsLink | null | undefined, whatsappUrl?: string | null): ResolvedLink | null => {
  if (!link) return null
  let href: string | null = null
  if (link.type === 'whatsapp') href = whatsappUrl || 'https://wa.me/923011111184'
  else if (link.type === 'reference' && link.reference) href = pathForDoc(link.reference.relationTo, link.reference.value)
  else href = link.url || null
  if (!href) return null
  const external = /^https?:\/\//.test(href)
  return { href, label: link.label || '', external, newTab: Boolean(link.newTab) || link.type === 'whatsapp' }
}
