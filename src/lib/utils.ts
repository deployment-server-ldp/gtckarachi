import clsx, { type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

import type { Media } from '@/payload-types'

const twMerge = extendTailwindMerge({
  extend: { theme: { text: ['display', 'h1', 'h2', 'h3'] } },
})

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs))

export const asMedia = (value: unknown): Media | null =>
  value && typeof value === 'object' && 'url' in (value as Media) ? (value as Media) : null

export const asDoc = <T,>(value: unknown): T | null =>
  value && typeof value === 'object' ? (value as T) : null

export const formatDate = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : ''

export const whatsappHref = (base?: string | null, message?: string | null) => {
  const url = base || 'https://wa.me/923011111184'
  return message ? `${url}${url.includes('?') ? '&' : '?'}text=${encodeURIComponent(message)}` : url
}

export const pad = (n: number) => String(n).padStart(2, '0')
