'use client'
import { useEffect, useRef } from 'react'

/**
 * Lightweight atmospheric smoke: a handful of soft sprites on a half-resolution canvas.
 * Pauses when off-screen or when the tab is hidden; static under prefers-reduced-motion.
 */
export const Smoke = ({ className, density = 14 }: { className?: string; density?: number }) => {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const scale = 0.5
    let w = 0
    let h = 0
    let raf = 0
    let running = false

    // Pre-render one soft puff sprite.
    const sprite = document.createElement('canvas')
    sprite.width = sprite.height = 256
    const s = sprite.getContext('2d')!
    const g = s.createRadialGradient(128, 128, 0, 128, 128, 128)
    g.addColorStop(0, 'rgba(255,255,255,0.20)')
    g.addColorStop(0.4, 'rgba(255,255,255,0.08)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    s.fillStyle = g
    s.fillRect(0, 0, 256, 256)

    type P = { x: number; y: number; r: number; vx: number; vy: number; a: number; va: number; rot: number }
    let parts: P[] = []
    const spawn = (initial: boolean): P => ({
      x: Math.random() * w,
      y: initial ? Math.random() * h : h + Math.random() * h * 0.3,
      r: (0.25 + Math.random() * 0.45) * Math.max(w, h),
      vx: (Math.random() - 0.5) * 0.12,
      vy: -(0.05 + Math.random() * 0.16),
      a: initial ? Math.random() * 0.8 : 0,
      va: 0.0015 + Math.random() * 0.002,
      rot: Math.random() * Math.PI,
    })

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      w = Math.max(1, Math.floor(rect.width * scale))
      h = Math.max(1, Math.floor(rect.height * scale))
      canvas.width = w
      canvas.height = h
      parts = Array.from({ length: density }, () => spawn(true))
    }

    const draw = () => {
      ctx.clearRect(0, 0, w, h)
      for (const p of parts) {
        p.x += p.vx
        p.y += p.vy
        p.rot += 0.0008
        p.a = Math.min(1, p.a + p.va)
        const lifeFade = Math.min(1, Math.max(0, (p.y + p.r * 0.5) / h))
        ctx.globalAlpha = p.a * lifeFade * 0.9
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rot)
        ctx.drawImage(sprite, -p.r / 2, -p.r / 2, p.r, p.r * 0.75)
        ctx.restore()
        if (p.y + p.r < 0) Object.assign(p, spawn(false))
      }
      ctx.globalAlpha = 1
    }

    const loop = () => {
      draw()
      raf = requestAnimationFrame(loop)
    }
    const start = () => {
      if (running || reduced) return
      running = true
      raf = requestAnimationFrame(loop)
    }
    const stop = () => {
      running = false
      cancelAnimationFrame(raf)
    }

    resize()
    draw()
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()))
    io.observe(canvas)
    const onVis = () => (document.hidden ? stop() : start())
    document.addEventListener('visibilitychange', onVis)
    const ro = new ResizeObserver(() => {
      resize()
      draw()
    })
    ro.observe(canvas)
    return () => {
      stop()
      io.disconnect()
      ro.disconnect()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [density])

  return <canvas ref={ref} className={className} aria-hidden />
}
