import { ChevronRight } from 'lucide-react'
import Link from 'next/link'

import { breadcrumbSchema, graph, type Crumb } from '@/lib/schema'
import { cn } from '@/lib/utils'

import { JsonLd } from './JsonLd'

/** Visible breadcrumb trail + matching BreadcrumbList structured data. */
export const Breadcrumbs = ({ items, dark = true, className }: { items: Crumb[]; dark?: boolean; className?: string }) => {
  const all = [{ name: 'Home', path: '/' }, ...items]
  return (
    <>
      <nav aria-label="Breadcrumb" className={cn('text-xs', className)}>
        <ol className={cn('flex flex-wrap items-center gap-1.5', dark ? 'text-white/55' : 'text-ink/55')}>
          {all.map((c, i) => {
            const last = i === all.length - 1
            return (
              <li key={c.path} className="flex items-center gap-1.5">
                {last ? (
                  <span aria-current="page" className={dark ? 'text-white' : 'text-ink'}>{c.name}</span>
                ) : (
                  <Link href={c.path} className="link-underline hover:text-current">{c.name}</Link>
                )}
                {!last && <ChevronRight aria-hidden className="size-3 opacity-60" />}
              </li>
            )
          })}
        </ol>
      </nav>
      <JsonLd data={graph(breadcrumbSchema(all))} />
    </>
  )
}
