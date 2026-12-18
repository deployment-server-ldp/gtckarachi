'use client'

import { AnimatePresence, LazyMotion, domAnimation, m } from 'framer-motion'
import { ArrowRight, ArrowUpRight, ChevronDown, Menu, MessageCircle, X } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'

import { cn } from '@/lib/utils'

type Link_ = { href: string; label: string; external: boolean; newTab: boolean }
export type NavItem = Link_ & {
  dropdown: 'none' | 'services' | 'brands' | 'exports' | 'custom'
  children?: (Link_ & { description?: string })[]
}
type LogoT = { url: string; alt: string; width: number; height: number } | null
type Props = {
  items: NavItem[]
  siteName: string
  logo: LogoT
  logoDark: LogoT
  whatsappUrl: string
  ctaLabel: string | null
  services: { href: string; label: string; description: string }[]
  products: { href: string; name: string; series: string; accent: string; image: { url: string; alt: string } | null }[]
  continents: { href: string; name: string; region: string; countries: { href: string; name: string }[]; countryCount: number }[]
}

const Wordmark = ({ siteName, logo }: { siteName: string; logo: LogoT }) =>
  logo ? (
    <Image src={logo.url} alt={logo.alt || siteName} width={logo.width} height={logo.height} priority className="h-10 w-auto lg:h-11" />
  ) : (
    <span className="flex items-center gap-3">
      <span className="grid size-10 place-items-center rounded-[3px] bg-red text-[0.7rem] font-bold tracking-[0.08em] text-white">GTK</span>
      <span className="leading-none">
        <span className="block text-[0.95rem] font-semibold tracking-[0.01em] text-white">General Tobacco</span>
        <span className="mt-1 block text-[0.6rem] font-medium uppercase tracking-[0.42em] text-white/55">Karachi</span>
      </span>
    </span>
  )

const MiniPack = ({ name, accent }: { name: string; accent: string }) => (
  <div className="relative mx-auto aspect-[5/7] h-full rounded-[3px] border border-white/10 bg-gradient-to-b from-[#2a2a2a] to-[#0f0f0f] shadow-xl">
    <div className="absolute inset-x-0 top-0 h-1/5 rounded-t-[3px]" style={{ background: accent }} />
    <div className="absolute inset-x-2 top-[42%] text-center text-[0.45rem] font-semibold uppercase tracking-[0.18em] text-white/70">{name}</div>
  </div>
)

export const HeaderClient = (props: Props) => {
  const { items, siteName, logoDark, whatsappUrl, ctaLabel, services, products, continents } = props
  const pathname = usePathname()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState<number | null>(null)
  const [mobile, setMobile] = useState(false)
  const [mobileSection, setMobileSection] = useState<number | null>(null)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const navRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close menus after navigation (state adjusted during render, not in an effect).
  const [lastPath, setLastPath] = useState(pathname)
  if (pathname !== lastPath) {
    setLastPath(pathname)
    setOpen(null)
    setMobile(false)
  }

  useEffect(() => {
    document.body.style.overflow = mobile ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobile])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(null)
        setMobile(false)
      }
    }
    const onClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpen(null)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('mousedown', onClick)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('mousedown', onClick)
    }
  }, [])

  const enter = useCallback((i: number) => {
    if (closeTimer.current) clearTimeout(closeTimer.current)
    setOpen(i)
  }, [])
  const leave = useCallback(() => {
    closeTimer.current = setTimeout(() => setOpen(null), 160)
  }, [])

  const hasDropdown = (item: NavItem) =>
    item.dropdown !== 'none' &&
    !(item.dropdown === 'custom' && !item.children?.length) &&
    !(item.dropdown === 'brands' && !products.length) &&
    !(item.dropdown === 'exports' && !continents.length) &&
    !(item.dropdown === 'services' && !services.length)

  const isActive = (href: string) => href !== '/' && pathname?.startsWith(href)

  const panel = (item: NavItem) => {
    switch (item.dropdown) {
      case 'services':
        return (
          <div className="grid grid-cols-12 gap-10">
            <div className="col-span-4 border-r border-white/10 pr-10">
              <p className="eyebrow mb-5 text-white/50">Manufacturing Services</p>
              <p className="text-2xl font-semibold leading-tight text-white">B2B manufacturing solutions from our Pakistan facility.</p>
              <Link href={item.href} className="mt-8 inline-flex items-center gap-2 text-sm text-white/70 hover:text-white">
                All services <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
            <ul className="col-span-8 grid grid-cols-2 gap-3">
              {services.map((s, i) => (
                <li key={s.href}>
                  <Link href={s.href} className="group flex h-full gap-5 rounded-[3px] border border-white/5 bg-white/[0.02] p-5 transition-all duration-500 hover:border-red/50 hover:bg-white/[0.05]">
                    <span className="text-xs font-semibold tabular-nums text-red">0{i + 1}</span>
                    <span>
                      <span className="flex items-center gap-2 font-medium text-white">
                        {s.label}
                        <ArrowUpRight className="size-4 opacity-0 transition-all duration-500 group-hover:opacity-100" aria-hidden />
                      </span>
                      <span className="mt-1.5 line-clamp-2 block text-sm leading-relaxed text-white/55">{s.description}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )
      case 'brands':
        return (
          <div>
            <div className="mb-6 flex items-end justify-between">
              <div>
                <p className="eyebrow mb-3 text-white/50">Product Portfolio</p>
                <p className="text-xl font-semibold text-white">Our Brands</p>
              </div>
              <Link href={item.href} className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white">
                View full portfolio <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
            {/* Exactly five cards per row on desktop */}
            <ul className="grid grid-cols-5 gap-3">
              {products.map((p) => (
                <li key={p.href}>
                  <Link href={p.href} className="group block rounded-[3px] border border-white/5 bg-white/[0.03] p-3 transition-all duration-500 hover:-translate-y-0.5 hover:border-white/20">
                    <div className="relative h-28 overflow-hidden rounded-[2px] bg-gradient-to-b from-white/[0.06] to-transparent">
                      <div className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100" style={{ background: `radial-gradient(circle at 50% 80%, ${p.accent}55, transparent 70%)` }} />
                      <div className="relative h-full py-2 transition-transform duration-700 ease-premium group-hover:scale-105">
                        {p.image ? <Image src={p.image.url} alt={p.image.alt} fill sizes="180px" className="object-contain" /> : <MiniPack name={p.name} accent={p.accent} />}
                      </div>
                    </div>
                    <p className="mt-3 truncate text-[0.6rem] font-medium uppercase tracking-[0.22em] text-white/45">{p.series}</p>
                    <p className="mt-1 truncate text-sm font-medium text-white">{p.name}</p>
                    <p className="mt-2 inline-flex items-center gap-1 text-xs text-red">View Brand <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" aria-hidden /></p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )
      case 'exports':
        return (
          <div className="grid grid-cols-12 gap-10">
            <div className="col-span-3 border-r border-white/10 pr-8">
              <p className="eyebrow mb-5 text-white/50">Global Export</p>
              <p className="text-xl font-semibold leading-tight text-white">International B2B business, organised by region.</p>
              <Link href={item.href} className="mt-8 inline-flex items-center gap-2 text-sm text-white/70 hover:text-white">
                Global export overview <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
            <ul className="col-span-9 grid grid-cols-4 gap-x-6 gap-y-7">
              {continents.map((c, i) => (
                <li key={c.href}>
                  <Link href={c.href} className="group flex items-baseline gap-3 font-medium text-white">
                    <span className="text-[0.65rem] tabular-nums text-red">0{i + 1}</span>
                    <span className="link-underline">{c.name}</span>
                  </Link>
                  {c.countries.length > 0 && (
                    <ul className="mt-3 space-y-1.5 pl-7">
                      {c.countries.map((k) => (
                        <li key={k.href}>
                          <Link href={k.href} className="text-sm text-white/50 hover:text-white">{k.name}</Link>
                        </li>
                      ))}
                      {c.countryCount > c.countries.length && (
                        <li><Link href={c.href} className="text-xs text-white/40 hover:text-white">+{c.countryCount - c.countries.length} more</Link></li>
                      )}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )
      case 'custom':
        return (
          <ul className="grid grid-cols-3 gap-3">
            {item.children?.map((c) => (
              <li key={c.href}>
                <Link href={c.href} className="block rounded-[3px] border border-white/5 p-5 hover:border-white/20">
                  <span className="font-medium text-white">{c.label}</span>
                  {c.description && <span className="mt-1 block text-sm text-white/55">{c.description}</span>}
                </Link>
              </li>
            ))}
          </ul>
        )
      default:
        return null
    }
  }

  const mobileChildren = (item: NavItem): { href: string; label: string; meta?: string }[] => {
    switch (item.dropdown) {
      case 'services':
        return services.map((s) => ({ href: s.href, label: s.label }))
      case 'brands':
        return products.map((p) => ({ href: p.href, label: p.name, meta: p.series }))
      case 'exports':
        return continents.map((c) => ({ href: c.href, label: c.name, meta: c.countryCount ? `${c.countryCount} countries` : undefined }))
      case 'custom':
        return item.children?.map((c) => ({ href: c.href, label: c.label })) ?? []
      default:
        return []
    }
  }

  return (
    <LazyMotion features={domAnimation}>
      <header
        ref={navRef}
        className={cn(
          'fixed inset-x-0 top-0 z-50 transition-all duration-500 ease-premium',
          scrolled || open !== null ? 'bg-ink/92 shadow-[0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl' : 'bg-gradient-to-b from-black/60 to-transparent',
        )}
      >
        <div className={cn('container-site flex items-center justify-between transition-all duration-500', scrolled ? 'h-[4.5rem]' : 'h-20 lg:h-24')}>
          <Link href="/" className="relative z-10 shrink-0" aria-label={`${siteName} — home`}>
            <Wordmark siteName={siteName} logo={logoDark} />
          </Link>

          <nav aria-label="Main" className="hidden h-full xl:block">
            <ul className="flex h-full items-center gap-1">
              {items.map((item, i) => {
                const dd = hasDropdown(item)
                return (
                  <li key={item.href + i} className="flex h-full items-center" onMouseEnter={() => dd && enter(i)} onMouseLeave={() => dd && leave()}>
                    <Link
                      href={item.href}
                      target={item.newTab ? '_blank' : undefined}
                      className={cn(
                        'relative flex items-center gap-1.5 px-4 py-2 text-[0.84rem] font-medium tracking-[0.02em] transition-colors',
                        open === i || isActive(item.href) ? 'text-white' : 'text-white/75 hover:text-white',
                      )}
                    >
                      {item.label}
                      <span className={cn('absolute inset-x-4 -bottom-0.5 h-[2px] origin-left bg-red transition-transform duration-500 ease-premium', open === i || isActive(item.href) ? 'scale-x-100' : 'scale-x-0')} />
                    </Link>
                    {dd && (
                      <button
                        type="button"
                        aria-expanded={open === i}
                        aria-controls={`mega-${i}`}
                        aria-label={`Show ${item.label} menu`}
                        onClick={() => setOpen(open === i ? null : i)}
                        className="-ml-3 p-1 text-white/60 hover:text-white"
                      >
                        <ChevronDown className={cn('size-3.5 transition-transform duration-300', open === i && 'rotate-180')} aria-hidden />
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-3">
            {ctaLabel && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden items-center gap-2.5 rounded-[3px] bg-red px-5 py-3 text-[0.8rem] font-medium text-white transition-colors hover:bg-red-deep sm:inline-flex"
              >
                <MessageCircle className="size-4" aria-hidden /> {ctaLabel}
              </a>
            )}
            <button
              type="button"
              className="grid size-11 place-items-center rounded-[3px] border border-white/15 text-white xl:hidden"
              aria-label={mobile ? 'Close menu' : 'Open menu'}
              aria-expanded={mobile}
              aria-controls="mobile-menu"
              onClick={() => setMobile((v) => !v)}
            >
              {mobile ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
            </button>
          </div>
        </div>

        {/* Desktop mega panels */}
        <AnimatePresence>
          {open !== null && items[open] && hasDropdown(items[open]) && (
            <m.div
              key={open}
              id={`mega-${open}`}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              onMouseEnter={() => enter(open)}
              onMouseLeave={leave}
              className="absolute inset-x-0 top-full hidden border-t border-white/10 bg-[#111111] shadow-[0_40px_80px_-20px_rgba(0,0,0,0.6)] xl:block"
            >
              <div className="container-site py-10">{panel(items[open])}</div>
              <div className="h-[2px] bg-gradient-to-r from-transparent via-red to-transparent opacity-60" />
            </m.div>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobile && (
          <m.div
            id="mobile-menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-40 overflow-y-auto bg-ink pt-24 xl:hidden"
          >
            <nav aria-label="Mobile" className="container-site pb-16">
              <ul className="divide-y divide-white/10 border-y border-white/10">
                {items.map((item, i) => {
                  const kids = hasDropdown(item) ? mobileChildren(item) : []
                  const expanded = mobileSection === i
                  return (
                    <m.li key={item.href + i} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.04 * i, duration: 0.4 }}>
                      <div className="flex items-center justify-between">
                        <Link href={item.href} className="flex-1 py-5 text-xl font-medium text-white">{item.label}</Link>
                        {kids.length > 0 && (
                          <button
                            type="button"
                            aria-expanded={expanded}
                            aria-label={`${expanded ? 'Collapse' : 'Expand'} ${item.label}`}
                            onClick={() => setMobileSection(expanded ? null : i)}
                            className="grid size-11 place-items-center text-white/70"
                          >
                            <ChevronDown className={cn('size-5 transition-transform', expanded && 'rotate-180')} aria-hidden />
                          </button>
                        )}
                      </div>
                      <AnimatePresence initial={false}>
                        {expanded && (
                          <m.ul
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className={cn('overflow-hidden', item.dropdown === 'brands' ? 'grid grid-cols-2 gap-x-4' : '')}
                          >
                            {kids.map((k) => (
                              <li key={k.href}>
                                <Link href={k.href} className="flex min-h-11 flex-col justify-center py-2 pl-1 text-white/70 hover:text-white">
                                  {k.meta && <span className="text-[0.6rem] uppercase tracking-[0.2em] text-white/40">{k.meta}</span>}
                                  <span>{k.label}</span>
                                </Link>
                              </li>
                            ))}
                            <li className="col-span-2 h-4" aria-hidden />
                          </m.ul>
                        )}
                      </AnimatePresence>
                    </m.li>
                  )
                })}
              </ul>
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="mt-10 flex min-h-14 items-center justify-center gap-3 rounded-[3px] bg-red px-6 text-white">
                <MessageCircle className="size-5" aria-hidden /> {ctaLabel || 'Contact Our Team'}
              </a>
            </nav>
          </m.div>
        )}
      </AnimatePresence>
    </LazyMotion>
  )
}
