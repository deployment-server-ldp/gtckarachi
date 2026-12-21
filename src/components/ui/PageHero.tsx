import type { ReactNode } from 'react'

import type { Crumb } from '@/lib/schema'
import { cn } from '@/lib/utils'

import { Breadcrumbs } from './Breadcrumbs'
import { MediaImage } from './MediaImage'
import { SplitText } from './SplitText'

/** Dark editorial hero shared by inner pages. */
export const PageHero = ({
  eyebrow,
  heading,
  intro,
  image,
  crumbs,
  children,
  size = 'md',
  aside,
}: {
  eyebrow?: string | null
  heading: string
  intro?: string | null
  image?: unknown
  crumbs: Crumb[]
  children?: ReactNode
  size?: 'sm' | 'md' | 'lg'
  aside?: ReactNode
}) => (
  <section className="grain relative overflow-hidden bg-ink text-white">
    {image ? (
      <div className="absolute inset-0" aria-hidden>
        <MediaImage media={image} className="h-full w-full opacity-45" priority sizes="100vw" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/80 to-ink/30" />
      </div>
    ) : (
      <>
        <div className="pointer-events-none absolute inset-0 blueprint" aria-hidden />
        <div className="pointer-events-none absolute -right-32 -top-32 h-[36rem] w-[36rem] rounded-full bg-red/20 blur-[130px]" aria-hidden />
      </>
    )}
    <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" aria-hidden />
    <div
      className={cn(
        'container-site relative',
        size === 'sm' && 'pb-16 pt-36 lg:pb-20 lg:pt-44',
        size === 'md' && 'pb-20 pt-40 lg:pb-28 lg:pt-52',
        size === 'lg' && 'pb-24 pt-44 lg:pb-36 lg:pt-56',
      )}
    >
      <Breadcrumbs items={crumbs} className="mb-10" />
      <div className={cn('grid gap-12', aside && 'lg:grid-cols-12 lg:items-end')}>
        <div className={cn(aside && 'lg:col-span-7')}>
          {eyebrow && <p className="eyebrow mb-7 text-white/65" style={{ animation: 'rise 0.9s var(--ease-premium) both' }}>{eyebrow}</p>}
          <h1 className="max-w-5xl text-h1 font-semibold tracking-[-0.03em]">
            <SplitText text={heading} mode="load" />
          </h1>
          {intro && (
            <p className="mt-8 max-w-2xl text-lg leading-relaxed text-white/65" style={{ animation: 'rise 1s var(--ease-premium) 0.15s both' }}>
              {intro}
            </p>
          )}
          {children && <div className="mt-10" style={{ animation: 'rise 1s var(--ease-premium) 0.25s both' }}>{children}</div>}
        </div>
        {aside && <div className="lg:col-span-5">{aside}</div>}
      </div>
    </div>
  </section>
)
