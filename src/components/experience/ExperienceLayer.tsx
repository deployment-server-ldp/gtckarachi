'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

type Props = {
  smoothScroll: boolean
  customCursor: boolean
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const finePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches

/**
 * Site-wide motion layer:
 * - Lenis smooth scrolling, driven by GSAP's ticker so ScrollTrigger scenes stay in sync
 * - a custom cursor with magnetic targets ([data-magnetic]) and contextual labels ([data-cursor="View"])
 * Everything is skipped for reduced-motion users; the cursor is skipped on touch devices.
 */
export const ExperienceLayer = ({ smoothScroll, customCursor }: Props) => {
  const pathname = usePathname()
  const lenisRef = useRef<{ scrollTo: (t: number | HTMLElement, o?: object) => void; destroy: () => void } | null>(null)

  // ── Smooth scroll ──────────────────────────────────────────
  useEffect(() => {
    if (!smoothScroll || reducedMotion() || !finePointer()) return
    let cleanup = () => {}
    let cancelled = false
    ;(async () => {
      const [{ default: Lenis }, { gsap }, { ScrollTrigger }] = await Promise.all([
        import('lenis'),
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ])
      if (cancelled) return
      gsap.registerPlugin(ScrollTrigger)
      const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95, anchors: { offset: -80 } })
      lenisRef.current = lenis
      document.documentElement.classList.add('lenis-on')
      lenis.on('scroll', ScrollTrigger.update)
      const tick = (time: number) => lenis.raf(time * 1000)
      gsap.ticker.add(tick)
      gsap.ticker.lagSmoothing(0)
      cleanup = () => {
        gsap.ticker.remove(tick)
        lenis.destroy()
        lenisRef.current = null
        document.documentElement.classList.remove('lenis-on')
      }
    })()
    return () => {
      cancelled = true
      cleanup()
    }
  }, [smoothScroll])

  // New page: start at the top immediately.
  useEffect(() => {
    lenisRef.current?.scrollTo(0, { immediate: true })
  }, [pathname])

  return customCursor ? <Cursor /> : null
}

/* ── Cursor ─────────────────────────────────────────────────── */
const Cursor = () => {
  const dot = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const label = useRef<HTMLSpanElement>(null)
  const layer = useRef<HTMLDivElement>(null)
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    if (reducedMotion() || !finePointer()) return
    // Enabling here (not during render) keeps server and client markup identical.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEnabled(true)
  }, [])

  useEffect(() => {
    if (!enabled) return
    document.documentElement.classList.add('cursor-on')
    const pos = { x: -100, y: -100 }
    const ringPos = { x: -100, y: -100 }
    let magnet: HTMLElement | null = null
    let raf = 0

    const onMove = (e: PointerEvent) => {
      pos.x = e.clientX
      pos.y = e.clientY
      const target = e.target instanceof Element ? e.target : null
      const labelled = target?.closest<HTMLElement>('[data-cursor]')
      const interactive = target?.closest('a, button, [role="button"], input, select, textarea, label')
      const text = target?.closest('input, textarea, [contenteditable="true"]')
      const r = ring.current
      if (r) {
        r.dataset.state = labelled ? 'label' : text ? 'text' : interactive ? 'hover' : 'idle'
        if (layer.current) layer.current.dataset.state = r.dataset.state
        if (label.current) label.current.textContent = labelled?.dataset.cursor ?? ''
      }
      const m = target?.closest<HTMLElement>('[data-magnetic]') ?? null
      if (m !== magnet) {
        if (magnet) magnet.style.transform = ''
        magnet = m
      }
      if (magnet) {
        const b = magnet.getBoundingClientRect()
        const dx = e.clientX - (b.left + b.width / 2)
        const dy = e.clientY - (b.top + b.height / 2)
        magnet.style.transform = `translate3d(${dx * 0.22}px, ${dy * 0.3}px, 0)`
      }
    }
    const onLeave = () => {
      pos.x = pos.y = -100
      if (magnet) magnet.style.transform = ''
      magnet = null
    }
    const onDown = () => ring.current?.setAttribute('data-down', '')
    const onUp = () => ring.current?.removeAttribute('data-down')

    const loop = () => {
      ringPos.x += (pos.x - ringPos.x) * 0.18
      ringPos.y += (pos.y - ringPos.y) * 0.18
      if (dot.current) dot.current.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`
      if (ring.current) ring.current.style.transform = `translate3d(${ringPos.x}px, ${ringPos.y}px, 0)`
      raf = requestAnimationFrame(loop)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      document.documentElement.classList.remove('cursor-on')
    }
  }, [enabled])

  if (!enabled) return null
  return (
    <>
      {/* The ring layer blends with the page (difference), so it inverts whatever is beneath it. */}
      <div ref={layer} aria-hidden className="cursor-layer pointer-events-none fixed inset-0 z-[200]" data-state="idle">
        <div ref={ring} className="cursor-ring" data-state="idle">
          <span ref={label} className="cursor-label" />
        </div>
      </div>
      <div aria-hidden className="pointer-events-none fixed inset-0 z-[201]">
        <div ref={dot} className="cursor-dot" />
      </div>
    </>
  )
}
