import { Plus } from 'lucide-react'

import { faqSchema, graph } from '@/lib/schema'
import { cn } from '@/lib/utils'

import { JsonLd } from './JsonLd'

type Item = { question: string; answer: string }

/** Accessible accordion (native <details>) with question headings; FAQPage schema only when enabled. */
export const FAQList = ({
  items,
  heading = 'Frequently asked questions',
  eyebrow = 'FAQ',
  withSchema = false,
  dark,
  className,
}: {
  items: Item[]
  heading?: string | null
  eyebrow?: string
  withSchema?: boolean
  dark?: boolean
  className?: string
}) => {
  if (!items?.length) return null
  return (
    <div className={cn('grid gap-12 lg:grid-cols-12', className)}>
      <div className="lg:col-span-4" data-reveal>
        <p className={cn('eyebrow mb-6', dark ? 'text-white/70' : 'text-ink/60')}>{eyebrow}</p>
        <h2 className={cn('text-h2 font-semibold tracking-[-0.02em]', dark ? 'text-white' : 'text-ink')}>{heading}</h2>
      </div>
      <div className="lg:col-span-8">
        {items.map((item, i) => (
          <details
            key={i}
            className={cn('group border-b py-1', dark ? 'border-white/15' : 'border-ink/10')}
            data-reveal
            style={{ ['--reveal-delay' as string]: `${i * 60}ms` }}
          >
            <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-6 [&::-webkit-details-marker]:hidden">
              <h3 className={cn('text-lg font-medium leading-snug', dark ? 'text-white' : 'text-ink')}>{item.question}</h3>
              <span className={cn('mt-1 grid size-8 shrink-0 place-items-center rounded-full border transition-all duration-500 group-open:rotate-45 group-open:border-red group-open:bg-red group-open:text-white', dark ? 'border-white/25 text-white' : 'border-ink/15')}>
                <Plus className="size-4" aria-hidden />
              </span>
            </summary>
            <p className={cn('max-w-3xl pb-7 text-base leading-relaxed', dark ? 'text-white/65' : 'text-ink/65')}>{item.answer}</p>
          </details>
        ))}
      </div>
      {withSchema && <JsonLd data={graph(faqSchema(items))} />}
    </div>
  )
}
