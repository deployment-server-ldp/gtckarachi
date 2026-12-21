'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type ReactNode } from 'react'

import type { GlobeHandle, GlobeMarker } from '../three/globeScene'

type Region = { region: string; name: string; href: string; countryCount: number }

/** Approximate visual centre of each map region (for marker placement only). */
const CENTRES: Record<string, [number, number]> = {
  'north-america': [44, -100],
  'south-america': [-14, -60],
  europe: [50, 14],
  africa: [6, 20],
  asia: [42, 92],
  oceania: [-25, 134],
  antarctica: [-76, 10],
}
const KARACHI: [number, number] = [24.86, 67.0]

/**
 * 3D globe for the export section. Continents are navigation, not claims:
 * markers link to each continent page; no trade routes or destinations are implied.
 * The SVG map (children) is shown until WebGL is ready and stays as the fallback.
 */
export const ExportGlobe = ({ regions, enabled, children }: { regions: Region[]; enabled: boolean; children: ReactNode }) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  const labels = useRef<(HTMLAnchorElement | HTMLSpanElement | null)[]>([])
  const handle = useRef<GlobeHandle | null>(null)
  const [ready, setReady] = useState(false)
  const placed = regions.filter((r) => CENTRES[r.region])

  useEffect(() => {
    if (!enabled || !canvas.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let disposed = false
    ;(async () => {
      const [{ createGlobe }, { supportsWebGL }, dots] = await Promise.all([
        import('../three/globeScene'),
        import('../three/packScene'),
        import('@/data/globe-dots.json'),
      ])
      if (disposed || !canvas.current || !supportsWebGL()) return
      const markers: GlobeMarker[] = [
        { lat: KARACHI[0], lon: KARACHI[1], kind: 'origin' },
        ...placed.map((r) => ({ lat: CENTRES[r.region][0], lon: CENTRES[r.region][1], kind: 'region' as const })),
      ]
      handle.current = createGlobe(
        canvas.current,
        (dots.default ?? dots) as unknown as number[],
        markers,
        (screens) => {
          screens.forEach((s, i) => {
            const el = labels.current[i]
            if (!el) return
            el.style.transform = `translate3d(${s.x}px, ${s.y}px, 0)`
            el.style.opacity = s.front ? '1' : '0'
            el.style.pointerEvents = s.front ? 'auto' : 'none'
          })
        },
        window.innerWidth >= 1024 ? 'high' : 'low',
      )
      setReady(true)
    })()
    return () => {
      disposed = true
      handle.current?.dispose()
      handle.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled])

  return (
    <div className="relative">
      <div className={ready ? 'hidden' : undefined}>{children}</div>
      {enabled && (
        <div className={ready ? 'relative mx-auto aspect-square w-full max-w-[44rem] cursor-grab active:cursor-grabbing' : 'pointer-events-none absolute inset-0 opacity-0'}>
          <canvas ref={canvas} className="h-full w-full touch-pan-y" aria-hidden />
          {ready && (
            <div className="pointer-events-none absolute inset-0">
              <span
                ref={(el) => {
                  labels.current[0] = el
                }}
                className="absolute left-0 top-0 transition-opacity duration-300"
              >
                <span className="ml-3 -mt-3 block whitespace-nowrap rounded-full bg-red px-3 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-white">
                  Karachi · HQ
                </span>
              </span>
              {placed.map((r, i) => (
                <Link
                  key={r.region}
                  href={r.href}
                  ref={(el) => {
                    labels.current[i + 1] = el
                  }}
                  onMouseEnter={() => handle.current?.focus(i + 1)}
                  onMouseLeave={() => handle.current?.focus(null)}
                  className="absolute left-0 top-0 transition-opacity duration-300"
                  data-cursor="Explore"
                  tabIndex={-1}
                >
                  <span className="ml-3 -mt-3 block whitespace-nowrap rounded-full border border-white/20 bg-black/50 px-3 py-1 text-[0.6rem] font-medium uppercase tracking-[0.2em] text-white/85 backdrop-blur transition-colors hover:border-red hover:text-white">
                    {r.name}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
      {ready && (
        <p className="mt-4 text-center text-[0.65rem] uppercase tracking-[0.3em] text-white/35">Drag to rotate · select a region</p>
      )}
    </div>
  )
}
