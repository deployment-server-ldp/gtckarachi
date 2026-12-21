'use client'

import { ArrowDown, MessageCircle } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

import { cn } from '@/lib/utils'

import type { PackSceneHandle } from '../three/packScene'

import { SplitText } from '../ui/SplitText'
import { Smoke } from './Smoke'

export type HeroProduct = {
  id: string | number
  name: string
  series: string
  href: string
  accent: string
  tagline?: string | null
  image: { url: string; alt: string } | null
  presentation: 'photo' | 'pack'
}

type Props = {
  eyebrow?: string | null
  heading: string
  text?: string | null
  primaryLabel: string
  secondaryLabel: string
  whatsappUrl: string
  secondaryHref: string
  products: HeroProduct[]
  background?: { url: string; alt: string } | null
  webgl: boolean
}

type Mode = 'static' | 'scroll' | 'swipe'
const QUERIES = ['(min-width: 1024px)', '(prefers-reduced-motion: reduce)']
const subscribe = (cb: () => void) => {
  const lists = QUERIES.map((q) => window.matchMedia(q))
  lists.forEach((l) => l.addEventListener('change', cb))
  return () => lists.forEach((l) => l.removeEventListener('change', cb))
}
/** 'static' on the server (first frame only); after hydration: pinned scroll scene on desktop, swipe elsewhere. */
const useHeroMode = (count: number): Mode =>
  useSyncExternalStore(
    subscribe,
    () => {
      const desktop = window.matchMedia(QUERIES[0]).matches
      const reduced = window.matchMedia(QUERIES[1]).matches
      return desktop && !reduced && count > 1 ? 'scroll' : 'swipe'
    },
    () => 'static',
  )

const Pack = ({ p, priority }: { p: HeroProduct; priority?: boolean }) =>
  p.image ? (
    <Image src={p.image.url} alt={p.image.alt} fill priority={priority} sizes="(min-width: 1024px) 28vw, 60vw" className="object-contain drop-shadow-[0_50px_60px_rgba(0,0,0,0.65)]" />
  ) : (
    <div className="absolute inset-0 flex items-center justify-center" role="img" aria-label={`${p.name} — product image pending upload`}>
      <div className="relative aspect-[5/7] h-full rounded-[5px] border border-white/10 shadow-[0_60px_90px_-30px_rgba(0,0,0,0.85)]" style={{ background: 'linear-gradient(155deg,#2c2c2c 0%,#141414 55%,#0a0a0a 100%)' }}>
        <div className="absolute inset-x-0 top-0 h-[22%] rounded-t-[5px]" style={{ background: `linear-gradient(180deg, ${p.accent}, ${p.accent}bb)` }} />
        <div className="absolute inset-x-[12%] top-[34%] h-px bg-white/25" />
        <div className="absolute inset-x-[10%] top-[39%] text-center text-[clamp(0.6rem,1.1vw,0.95rem)] font-semibold uppercase tracking-[0.24em] text-white/85">{p.name}</div>
        <div className="absolute inset-x-[10%] top-[48%] text-center text-[0.55rem] uppercase tracking-[0.3em] text-white/40">{p.series}</div>
        <div className="absolute inset-x-[10%] bottom-[9%] text-center text-[0.5rem] uppercase tracking-[0.25em] text-white/30">Artwork pending upload</div>
        <div className="absolute inset-y-0 right-0 w-1/5 rounded-r-[5px] bg-gradient-to-l from-black/55 to-transparent" />
        <div className="absolute inset-y-0 left-0 w-px bg-white/20" />
      </div>
    </div>
  )

/**
 * Cinematic, scroll-driven product presentation.
 * Desktop: GSAP ScrollTrigger pins the hero and scrubs through products (lighting follows each product's accent).
 * Mobile / reduced motion: a native swipe carousel — no pinning, no heavy JS.
 * The first frame is server-rendered, so the hero never blocks page load.
 */
export const HeroScroll = (props: Props) => {
  const { products } = props
  const sectionRef = useRef<HTMLElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const glowRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const mode = useHeroMode(products.length)
  const count = Math.max(products.length, 1)
  const current = products[active] ?? products[0]
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<PackSceneHandle | null>(null)
  const [gl, setGl] = useState(false)
  const use3D = mode === 'scroll' && props.webgl

  // WebGL stage (desktop): three.js is loaded on demand, only when it will be used.
  useEffect(() => {
    if (!use3D || !canvasRef.current) return
    let disposed = false
    ;(async () => {
      const mod = await import('../three/packScene')
      if (disposed || !canvasRef.current || !mod.supportsWebGL()) return
      sceneRef.current = mod.createPackScene(
        canvasRef.current,
        products.map((p) => ({ name: p.name, series: p.series, accent: p.accent, image: p.image, presentation: p.presentation })),
        { mode: 'carousel', quality: (navigator.hardwareConcurrency ?? 8) >= 6 ? 'high' : 'low' },
      )
      setGl(true)
    })()
    const onMove = (e: PointerEvent) => {
      sceneRef.current?.setPointer((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1))
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      disposed = true
      window.removeEventListener('pointermove', onMove)
      sceneRef.current?.dispose()
      sceneRef.current = null
      setGl(false)
    }
  }, [use3D, products])

  // Desktop scroll scene — GSAP is loaded on demand, only here.
  useEffect(() => {
    if (mode !== 'scroll') return
    let ctx: { revert: () => void } | undefined
    let cancelled = false
    ;(async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')])
      if (cancelled || !sectionRef.current) return
      gsap.registerPlugin(ScrollTrigger)
      const packs = Array.from(trackRef.current?.querySelectorAll<HTMLElement>('[data-pack]') ?? [])
      const state = { v: 0 }
      let lastIndex = -1

      const render = () => {
        const v = state.v
        sceneRef.current?.setProgress(v)
        packs.forEach((el, i) => {
          const d = i - v
          const ad = Math.min(Math.abs(d), 3)
          el.style.transform = `translate3d(${d * 62}%, ${ad * 4}%, 0) rotateY(${d * -28}deg) scale(${1 - ad * 0.2})`
          el.style.opacity = String(Math.max(0, 1 - ad * 0.55))
          el.style.zIndex = String(10 - Math.round(ad))
          el.style.filter = ad > 0.05 ? `blur(${Math.min(ad * 2.5, 6)}px) brightness(${1 - ad * 0.25})` : 'none'
        })
        const idx = Math.round(v)
        if (idx !== lastIndex) {
          lastIndex = idx
          setActive(idx)
          if (glowRef.current) glowRef.current.style.setProperty('--accent', products[idx]?.accent || '#C4161C')
        }
        if (progressRef.current) progressRef.current.style.transform = `scaleX(${count > 1 ? v / (count - 1) : 1})`
      }

      ctx = gsap.context(() => {
        gsap.to(state, {
          v: count - 1,
          ease: 'none',
          onUpdate: render,
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: () => `+=${window.innerHeight * (count - 1) * 0.85}`,
            pin: true,
            scrub: 0.7,
            snap: count > 1 ? { snapTo: 1 / (count - 1), duration: { min: 0.2, max: 0.6 }, ease: 'power2.inOut' } : undefined,
            invalidateOnRefresh: true,
            refreshPriority: 10, // first pin on the page: measure before later pins
          },
        })
        // Headline parallax
        gsap.to('[data-hero-copy]', {
          yPercent: -6,
          ease: 'none',
          scrollTrigger: { trigger: sectionRef.current, start: 'top top', end: 'bottom top', scrub: true },
        })
      }, sectionRef)
      // Other pinned scenes may have been created first (they load asynchronously): re-measure in page order.
      ScrollTrigger.sort()
      ScrollTrigger.refresh()
      render()
    })()
    return () => {
      cancelled = true
      ctx?.revert()
    }
  }, [mode, count, products])

  // Mobile: lighting follows the card in view.
  useEffect(() => {
    if (mode !== 'swipe' || !trackRef.current) return
    const cards = trackRef.current.querySelectorAll<HTMLElement>('[data-pack]')
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            const i = Number((e.target as HTMLElement).dataset.index)
            setActive(i)
            glowRef.current?.style.setProperty('--accent', products[i]?.accent || '#C4161C')
          }
        }
      },
      { root: trackRef.current, threshold: 0.6 },
    )
    cards.forEach((c) => io.observe(c))
    return () => io.disconnect()
  }, [mode, products])

  return (
    <section
      ref={sectionRef}
      className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-[#0b0b0b] text-white"
      aria-label="Introduction"
    >
      {/* Lighting */}
      <div
        ref={glowRef}
        className="pointer-events-none absolute inset-0 -z-10 transition-[background] duration-1000"
        style={{
          ['--accent' as string]: products[0]?.accent || '#C4161C',
          background:
            'radial-gradient(60% 55% at 72% 58%, color-mix(in srgb, var(--accent) 42%, transparent), transparent 70%), radial-gradient(40% 40% at 15% 10%, rgba(255,255,255,0.06), transparent 70%)',
        }}
        aria-hidden
      />
      {props.background && (
        <Image src={props.background.url} alt="" fill priority sizes="100vw" className="-z-20 object-cover opacity-25" aria-hidden />
      )}
      <div className="pointer-events-none absolute inset-0 -z-10 blueprint opacity-60 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" aria-hidden />
      <Smoke className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-70 mix-blend-screen" density={mode === 'swipe' ? 7 : 14} />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-1/3 bg-gradient-to-t from-[#0b0b0b] to-transparent" aria-hidden />
      {/* Light beams */}
      <div className="pointer-events-none absolute -top-1/4 right-[18%] -z-10 h-[150%] w-40 rotate-[18deg] bg-gradient-to-b from-white/10 via-white/[0.03] to-transparent blur-2xl" aria-hidden />

      <div className="container-site relative grid flex-1 items-center gap-8 pb-10 pt-28 lg:grid-cols-12 lg:gap-6 lg:pb-16 lg:pt-32">
        {/* Copy */}
        <div className="relative z-20 lg:col-span-6" data-hero-copy>
          {props.eyebrow && (
            <p className="eyebrow mb-7 text-white/65" style={{ animation: 'rise 0.9s var(--ease-premium) both' }}>{props.eyebrow}</p>
          )}
          <h1 className="text-display font-semibold tracking-[-0.035em]">
            <SplitText text={props.heading} mode="load" />
          </h1>
          {props.text && (
            <p className="mt-7 max-w-xl text-base leading-relaxed text-white/65 lg:text-lg" style={{ animation: 'rise 1s var(--ease-premium) 0.15s both' }}>
              {props.text}
            </p>
          )}
          <div className="mt-10 flex flex-col gap-3 sm:flex-row" style={{ animation: 'rise 1s var(--ease-premium) 0.25s both' }}>
            <a
              href={props.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-magnetic
              className="inline-flex min-h-14 items-center justify-center gap-3 rounded-[3px] bg-red px-7 text-sm font-medium shadow-[0_20px_50px_-15px_rgba(196,22,28,0.9)] transition-colors hover:bg-red-deep"
            >
              <MessageCircle className="size-4" aria-hidden /> {props.primaryLabel}
            </a>
            <Link
              href={props.secondaryHref}
              className="inline-flex min-h-14 items-center justify-center gap-3 rounded-[3px] border border-white/20 px-7 text-sm font-medium transition-colors hover:border-white hover:bg-white hover:text-ink"
            >
              {props.secondaryLabel}
            </Link>
          </div>
        </div>

        {/* Stage */}
        <div className="relative z-10 lg:col-span-6">
          {use3D && (
            <Link
              href={current?.href ?? '#'}
              aria-label={current ? `${current.name} — view brand` : undefined}
              tabIndex={-1}
              data-cursor="View"
              className={cn(
                'absolute -inset-x-[30%] -inset-y-[18%] z-20 block transition-opacity duration-1000',
                gl ? 'opacity-100' : 'pointer-events-none opacity-0',
              )}
            >
              <canvas
                ref={canvasRef}
                className="h-full w-full [mask-image:radial-gradient(ellipse_50%_50%_at_center,black_62%,transparent_100%)]"
                aria-hidden
              />
            </Link>
          )}
          <div
            ref={trackRef}
            className={cn(
              'relative',
              mode === 'swipe'
                ? '-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-[18%] pb-2 [scrollbar-width:none] sm:px-[28%] [&::-webkit-scrollbar]:hidden'
                : 'h-[52vh] max-h-[620px] min-h-[340px] [perspective:1400px] [transform-style:preserve-3d]',
            )}
          >
            {products.map((p, i) => (
              <Link
                key={p.id}
                href={p.href}
                data-pack
                data-index={i}
                aria-label={`${p.name} — view brand`}
                className={cn(
                  'block',
                  mode === 'swipe'
                    ? 'relative aspect-[5/7] w-[64%] shrink-0 snap-center sm:w-[44%]'
                    : 'absolute inset-y-0 left-[27%] w-[46%] will-change-transform',
                  mode === 'static' && i > 0 && 'opacity-0',
                  gl && 'pointer-events-none !opacity-0',
                )}
                style={mode === 'scroll' ? { transformOrigin: '50% 60%' } : undefined}
              >
                <Pack p={p} priority={i === 0} />
              </Link>
            ))}
            {/* floor reflection */}
            {mode !== 'swipe' && !gl && <div className="pointer-events-none absolute -bottom-6 left-1/2 h-10 w-2/3 -translate-x-1/2 rounded-[50%] bg-black/70 blur-2xl" aria-hidden />}
          </div>
        </div>
      </div>

      {/* Product info bar */}
      {current && (
        <div className="container-site relative z-20 pb-8 lg:pb-10">
          <div className="flex flex-col gap-5 border-t border-white/10 pt-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-6" aria-live="polite">
              <span className="text-5xl font-semibold tabular-nums leading-none text-white/15 lg:text-6xl">{String(active + 1).padStart(2, '0')}</span>
              <div key={current.id} style={{ animation: 'rise 0.6s var(--ease-premium) both' }}>
                <p className="text-[0.62rem] font-medium uppercase tracking-[0.3em]" style={{ color: current.accent }}>{current.series}</p>
                <Link href={current.href} className="mt-1 block text-xl font-semibold hover:text-white/80 lg:text-2xl">{current.name}</Link>
              </div>
            </div>
            <div className="flex items-center gap-5 lg:pr-24">
              <div className="relative h-px w-40 overflow-hidden bg-white/15 lg:w-56">
                {mode === 'scroll' ? (
                  <div ref={progressRef} className="absolute inset-0 origin-left bg-red" style={{ transform: 'scaleX(0)' }} />
                ) : (
                  <div className="absolute inset-y-0 left-0 bg-red transition-all duration-500" style={{ width: `${((active + 1) / count) * 100}%` }} />
                )}
              </div>
              <span className="text-xs tabular-nums text-white/50">{String(count).padStart(2, '0')}</span>
              {mode === 'scroll' && (
                <span className="hidden items-center gap-2 text-[0.65rem] uppercase tracking-[0.25em] text-white/45 lg:flex">
                  <ArrowDown className="size-3.5 animate-bounce" aria-hidden /> Scroll
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
