'use client'
import { useEffect, useRef, useState } from 'react'

/** Counts up once when scrolled into view. Renders the final value for no-JS / reduced motion. */
export const StatCounter = ({ value, prefix, suffix }: { value: number; prefix?: string | null; suffix?: string | null }) => {
  const ref = useRef<HTMLSpanElement>(null)
  const [display, setDisplay] = useState(value)

  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    setDisplay(0)
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const start = performance.now()
      const dur = 1600
      const tick = (t: number) => {
        const p = Math.min(1, (t - start) / dur)
        const eased = 1 - Math.pow(1 - p, 4)
        setDisplay(Math.round(value * eased * 10) / 10)
        if (p < 1) requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })
    io.observe(el)
    return () => io.disconnect()
  }, [value])

  const shown = Number.isInteger(value) ? Math.round(display) : display.toFixed(1)
  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {shown}
      {suffix}
    </span>
  )
}
