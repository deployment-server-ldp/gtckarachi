import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

import { SplitText } from './SplitText'

type Props = {
  eyebrow?: string | null
  heading?: string | null
  intro?: ReactNode
  dark?: boolean
  align?: 'left' | 'center' | 'split'
  as?: 'h1' | 'h2'
  className?: string
  action?: ReactNode
  /** id for the heading element, so sections can reference it with aria-labelledby */
  id?: string
}

export const SectionHeading = ({ eyebrow, heading, intro, dark, align = 'left', as: Tag = 'h2', className, action, id }: Props) => {
  if (!heading && !eyebrow) return null
  if (align === 'split') {
    return (
      <div className={cn('grid gap-8 lg:grid-cols-12 lg:items-end', className)} data-reveal>
        <div className="lg:col-span-7">
          {eyebrow && <p className={cn('eyebrow mb-6', dark ? 'text-white/70' : 'text-ink/60')}>{eyebrow}</p>}
          {heading && <Tag id={id} className={cn('text-h2 font-semibold tracking-[-0.02em]', dark ? 'text-white' : 'text-ink')}><SplitText text={heading} /></Tag>}
        </div>
        <div className="lg:col-span-5">
          {intro && <div className={cn('text-base leading-relaxed lg:text-lg', dark ? 'text-white/65' : 'text-ink/65')}>{intro}</div>}
          {action && <div className="mt-6">{action}</div>}
        </div>
      </div>
    )
  }
  return (
    <div className={cn(align === 'center' && 'mx-auto max-w-3xl text-center', className)} data-reveal>
      {eyebrow && (
        <p className={cn('eyebrow mb-6', dark ? 'text-white/70' : 'text-ink/60', align === 'center' && 'justify-center')}>{eyebrow}</p>
      )}
      {heading && <Tag id={id} className={cn('text-h2 font-semibold tracking-[-0.02em]', dark ? 'text-white' : 'text-ink')}><SplitText text={heading} /></Tag>}
      {intro && <div className={cn('mt-6 max-w-2xl text-base leading-relaxed lg:text-lg', align === 'center' && 'mx-auto', dark ? 'text-white/65' : 'text-ink/65')}>{intro}</div>}
      {action && <div className="mt-8">{action}</div>}
    </div>
  )
}
