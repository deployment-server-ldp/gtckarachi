import Image from 'next/image'

import type { Media } from '@/payload-types'
import { asMedia, cn } from '@/lib/utils'

import { ArtPlaceholder } from './ArtPlaceholder'

type Props = {
  media: unknown
  className?: string
  imgClassName?: string
  sizes?: string
  priority?: boolean
  fill?: boolean
  /** Label shown on the placeholder when no image is uploaded yet */
  placeholderLabel?: string
  placeholderTone?: 'dark' | 'light'
  fit?: 'cover' | 'contain'
}

/** CMS image with responsive next/image delivery (AVIF/WebP) and a designed fallback when empty. */
export const MediaImage = ({
  media,
  className,
  imgClassName,
  sizes = '100vw',
  priority,
  fill = true,
  placeholderLabel,
  placeholderTone = 'dark',
  fit = 'cover',
}: Props) => {
  const m = asMedia(media) as Media | null
  if (!m?.url) {
    return <ArtPlaceholder className={className} label={placeholderLabel} tone={placeholderTone} />
  }
  const focal = m.focalX != null && m.focalY != null ? `${m.focalX}% ${m.focalY}%` : undefined
  return (
    <div className={cn('relative overflow-hidden', className)}>
      <Image
        src={m.url}
        alt={m.alt || ''}
        fill={fill}
        width={fill ? undefined : m.width || undefined}
        height={fill ? undefined : m.height || undefined}
        sizes={sizes}
        priority={priority}
        className={cn(fit === 'cover' ? 'object-cover' : 'object-contain', imgClassName)}
        style={focal ? { objectPosition: focal } : undefined}
      />
    </div>
  )
}
