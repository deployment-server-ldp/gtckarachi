'use client'

import { Fragment, useEffect, useRef } from 'react'

/** Splits the text into words; everything between an opening and a closing asterisk is highlighted. */
const parseHighlights = (text: string) => {
  let open = false
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((raw) => {
      if (raw.startsWith('*')) open = true
      const hot = open
      if (/\*[.,;:!?]?$/.test(raw)) open = false
      return { w: raw.replace(/\*/g, ''), hot }
    })
}

/**
 * A statement that lights up word by word as the visitor scrolls through it.
 * Words wrapped in *asterisks* in the CMS are highlighted in brand red.
 * Without JS (or with reduced motion) the full statement is simply shown.
 */
export const Manifesto = ({ text, eyebrow }: { text: string; eyebrow?: string }) => {
  const ref = useRef<HTMLDivElement>(null)

  const tokens = parseHighlights(text)

  useEffect(() => {
    const root = ref.current
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const words = Array.from(root.querySelectorAll<HTMLElement>('[data-w]'))
    let raf = 0
    const update = () => {
      raf = 0
      const r = root.getBoundingClientRect()
      const vh = window.innerHeight
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)))
      const lit = p * words.length * 1.15
      words.forEach((el, i) => {
        el.style.opacity = String(Math.min(1, Math.max(0.14, lit - i)))
      })
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  return (
    <section className="relative overflow-hidden bg-[#0b0b0b] py-28 text-white lg:py-48" aria-label="Our approach">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[30rem] w-[60rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-red/10 blur-[120px]" aria-hidden />
      <div className="container-site relative">
        {eyebrow && <p className="eyebrow mb-10 text-white/50">{eyebrow}</p>}
        <div ref={ref} className="max-w-6xl text-[clamp(1.9rem,4.4vw,4.4rem)] font-medium leading-[1.12] tracking-[-0.03em]">
          {tokens.map((t, i) => (
            <Fragment key={i}>
              <span data-w className={t.hot ? 'text-red' : undefined} style={{ transition: 'opacity 0.25s linear' }}>
                {t.w}
              </span>{' '}
            </Fragment>
          ))}
        </div>
      </div>
    </section>
  )
}
