import { ArrowUpRight } from 'lucide-react'
import Link from 'next/link'

import { paths } from '@/lib/paths'
import { cn } from '@/lib/utils'
import type { Service } from '@/payload-types'

import { MediaImage } from '../ui/MediaImage'

/** Asymmetric services layout: one tall feature card + staggered cards. */
export const ServiceGrid = ({ services }: { services: Service[] }) => {
  const layout = [
    'lg:col-span-7 lg:row-span-2 min-h-[26rem] lg:min-h-[40rem]',
    'lg:col-span-5 min-h-[20rem]',
    'lg:col-span-5 min-h-[20rem]',
    'lg:col-span-12 min-h-[20rem] lg:min-h-[22rem]',
  ]
  return (
    <ul className="grid gap-4 lg:grid-cols-12">
      {services.map((s, i) => (
        <li key={s.id} className={cn('relative', layout[i % layout.length])} data-reveal style={{ ['--reveal-delay' as string]: `${i * 90}ms` }}>
          <Link href={paths.service(s.slug)} className="group absolute inset-0 flex flex-col justify-end overflow-hidden rounded-[3px] bg-ink text-white">
            <MediaImage
              media={s.cardImage}
              className="absolute inset-0 transition-transform duration-[1200ms] ease-premium group-hover:scale-105"
              sizes="(min-width: 1024px) 60vw, 100vw"
              placeholderLabel=" "
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/60 to-transparent" aria-hidden />
            <div className="absolute inset-0 bg-red/0 transition-colors duration-700 group-hover:bg-red/10" aria-hidden />
            <div className={cn('relative flex flex-col gap-4 p-7 lg:p-10', i === 3 && 'lg:flex-row lg:items-end lg:justify-between')}>
              <div className="max-w-xl">
                <span className="mb-5 block text-xs font-semibold tabular-nums tracking-[0.2em] text-red">0{i + 1} / 0{services.length}</span>
                <h3 className={cn('font-semibold tracking-[-0.02em]', i === 0 ? 'text-3xl lg:text-[2.6rem] lg:leading-[1.08]' : 'text-2xl')}>{s.title}</h3>
                <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-white/65 lg:text-base">{s.excerpt}</p>
              </div>
              <span className="inline-flex items-center gap-2 text-sm font-medium">
                Explore Service
                <span className="grid size-9 place-items-center rounded-full border border-white/25 transition-all duration-500 group-hover:border-red group-hover:bg-red">
                  <ArrowUpRight className="size-4" aria-hidden />
                </span>
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  )
}
