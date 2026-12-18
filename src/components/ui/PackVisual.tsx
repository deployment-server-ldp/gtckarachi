import Image from 'next/image'

import type { Media } from '@/payload-types'
import { asMedia, cn } from '@/lib/utils'

/**
 * Displays the uploaded product artwork exactly as supplied (object-contain, no filters).
 * If no artwork is uploaded yet, shows a neutral, clearly-labelled pack silhouette.
 */
export const PackVisual = ({
  image,
  name,
  accent = '#C4161C',
  className,
  sizes = '(min-width: 1024px) 20vw, 45vw',
  priority,
}: {
  image: unknown
  name: string
  accent?: string | null
  className?: string
  sizes?: string
  priority?: boolean
}) => {
  const m = asMedia(image) as Media | null
  if (m?.url) {
    return (
      <div className={cn('relative', className)}>
        <Image src={m.url} alt={m.alt || name} fill sizes={sizes} priority={priority} className="object-contain" />
      </div>
    )
  }
  const c = accent || '#C4161C'
  return (
    <div className={cn('relative flex items-center justify-center', className)} role="img" aria-label={`${name} — product image pending upload`}>
      <div className="relative aspect-[5/7] h-[88%] max-h-full [perspective:900px]">
        <div
          className="absolute inset-0 rounded-[4px] border border-white/10 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.7)] [transform:rotateY(-14deg)]"
          style={{ background: `linear-gradient(160deg, #2a2a2a 0%, #151515 55%, #0d0d0d 100%)` }}
        >
          <div className="absolute inset-x-0 top-0 h-[22%] rounded-t-[4px] border-b border-white/10" style={{ background: `linear-gradient(180deg, ${c}, ${c}cc)` }} />
          <div className="absolute inset-x-[14%] top-[36%] h-px bg-white/25" />
          <div className="absolute inset-x-[14%] top-[40%] text-center text-[clamp(0.5rem,1.1vw,0.72rem)] font-semibold uppercase tracking-[0.2em] text-white/80">
            {name}
          </div>
          <div className="absolute inset-x-[14%] bottom-[12%] text-center text-[0.5rem] uppercase tracking-[0.22em] text-white/35">
            Artwork pending
          </div>
          <div className="absolute inset-y-0 right-0 w-[18%] rounded-r-[4px] bg-gradient-to-l from-black/50 to-transparent" />
        </div>
      </div>
    </div>
  )
}
