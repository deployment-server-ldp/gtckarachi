'use client'

import { useEffect, useRef } from 'react'

/**
 * Oversized kinetic type. Two rows drift in opposite directions; scrolling speeds them up
 * and skews them slightly. Static (no motion) for reduced-motion visitors.
 */
export const Marquee = ({ items }: { items: string[] }) => {
  const rows = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const offsets = [0, 0]
    let lastY = window.scrollY
    let velocity = 0
    let raf = 0
    let last = performance.now()
    let visible = true
    const root = rows.current[0]?.parentElement?.parentElement
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible && !raf) {
        last = performance.now()
        raf = requestAnimationFrame(loop)
      }
    })
    if (root) io.observe(root)

    function loop(t: number) {
      raf = 0
      if (!visible) return
      const dt = Math.min((t - last) / 1000, 0.05)
      last = t
      const y = window.scrollY
      const v = (y - lastY) / Math.max(dt, 0.001)
      lastY = y
      velocity += (v - velocity) * 0.1
      const boost = Math.min(Math.abs(velocity) / 18, 160)
      rows.current.forEach((el, i) => {
        if (!el) return
        const half = el.scrollWidth / 2
        const dir = i % 2 ? 1 : -1
        offsets[i] = (offsets[i] + dir * (40 + boost) * dt) % half
        const x = dir < 0 ? offsets[i] : offsets[i] - half
        const skew = Math.max(-8, Math.min(8, velocity / 300)) * -dir
        el.style.transform = `translate3d(${x}px,0,0) skewX(${skew}deg)`
      })
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
    }
  }, [])

  if (!items.length) return null
  const row = (outline: boolean) =>
    [...items, ...items, ...items, ...items].map((t, i) => (
      <span key={i} className="flex items-center gap-[0.35em] pr-[0.35em]">
        <span className={outline ? 'text-outline [--stroke:rgba(255,255,255,0.32)]' : undefined}>{t}</span>
        <span className="inline-block size-[0.16em] rotate-45 bg-red" aria-hidden />
      </span>
    ))

  return (
    <section className="relative overflow-hidden bg-[#0b0b0b] py-10 text-white lg:py-16" aria-label={items.join(', ')}>
      <div aria-hidden className="space-y-1 text-[clamp(3rem,10vw,10rem)] font-semibold uppercase leading-[0.95] tracking-[-0.04em]">
        {[false, true].map((outline, i) => (
          <div key={i} className="flex whitespace-nowrap">
            <div ref={(el) => { rows.current[i] = el }} className="flex will-change-transform">
              {row(outline)}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
