import { ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

type Variant = 'primary' | 'outline' | 'ghost' | 'light' | 'outlineDark'

const styles: Record<Variant, string> = {
  primary: 'bg-red text-white hover:bg-red-deep shadow-[0_10px_40px_-12px_rgba(196,22,28,0.7)]',
  outline: 'border border-ink/20 text-ink hover:border-ink hover:bg-ink hover:text-white',
  outlineDark: 'border border-white/25 text-white hover:border-white hover:bg-white hover:text-ink',
  light: 'bg-white text-ink hover:bg-smoke',
  ghost: 'text-current px-0! hover:text-red',
}

type Props = {
  href: string
  children: ReactNode
  variant?: Variant
  className?: string
  icon?: boolean
  external?: boolean
  ariaLabel?: string
}

export const Button = ({ href, children, variant = 'primary', className, icon = true, external, ariaLabel }: Props) => {
  const isExternal = external ?? /^https?:\/\//.test(href)
  const cls = cn(
    'group/btn relative inline-flex min-h-12 items-center justify-center gap-3 overflow-hidden rounded-[3px] px-6 py-3 text-[0.82rem] font-medium tracking-[0.04em] transition-all duration-500 ease-premium',
    styles[variant],
    className,
  )
  const inner = (
    <>
      <span className="relative">{children}</span>
      {icon && (
        <ArrowUpRight
          aria-hidden
          className="relative size-4 transition-transform duration-500 ease-premium group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5"
        />
      )}
    </>
  )
  return isExternal ? (
    <a href={href} className={cls} target="_blank" rel="noopener noreferrer" aria-label={ariaLabel}>
      {inner}
    </a>
  ) : (
    <Link href={href} className={cls} aria-label={ariaLabel}>
      {inner}
    </Link>
  )
}
