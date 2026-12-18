import Link from 'next/link'

import dots from '@/data/world-dots.json'
import { cn } from '@/lib/utils'

type Region = { region: string; name: string; href: string; countryCount: number }

const data = dots as unknown as { width: number; height: number; paths: Record<string, string>; centers: Record<string, [number, number]> }

/**
 * Dot-matrix world map. Each continent region links to its export landing page.
 * Pure SVG (no client JS); hover/focus states are CSS-only.
 */
export const WorldMap = ({ regions, className, dark = true }: { regions: Region[]; className?: string; dark?: boolean }) => {
  const byRegion = new Map(regions.map((r) => [r.region, r]))
  return (
    <div className={cn('relative', className)}>
      <svg viewBox={`0 0 ${data.width} ${data.height}`} className="h-auto w-full" role="img" aria-label="World map of continents">
        <defs>
          <radialGradient id="map-glow">
            <stop offset="0" stopColor="#C4161C" stopOpacity="0.55" />
            <stop offset="1" stopColor="#C4161C" stopOpacity="0" />
          </radialGradient>
        </defs>
        {Object.entries(data.paths).map(([key, d]) => {
          const r = byRegion.get(key)
          const [cx, cy] = data.centers[key] ?? [0, 0]
          const shape = (
            <g className="map-region">
              <circle cx={cx} cy={cy} r="80" fill="url(#map-glow)" className="opacity-0 transition-opacity duration-700 [.map-link:hover_&]:opacity-100 [.map-link:focus-visible_&]:opacity-100" />
              <path
                d={d}
                strokeWidth="3.4"
                strokeLinecap="round"
                className={cn(
                  'transition-[stroke] duration-500',
                  r
                    ? dark
                      ? 'stroke-white/35 [.map-link:hover_&]:stroke-red [.map-link:focus-visible_&]:stroke-red'
                      : 'stroke-ink/30 [.map-link:hover_&]:stroke-red [.map-link:focus-visible_&]:stroke-red'
                    : dark
                      ? 'stroke-white/12'
                      : 'stroke-ink/10',
                )}
              />
            </g>
          )
          if (!r) return <g key={key}>{shape}</g>
          return (
            <Link key={key} href={r.href} className="map-link outline-none" aria-label={`${r.name} export information`}>
              {shape}
              <g transform={`translate(${cx} ${cy})`} className="pointer-events-none">
                <circle r="5" className="fill-red" />
                <circle r="5" className="fill-red/40 origin-center animate-ping" />
              </g>
            </Link>
          )
        })}
      </svg>
      {/* Labels as HTML for crisp text and accessibility */}
      {regions.map((r) => {
        const c = data.centers[r.region]
        if (!c) return null
        return (
          <Link
            key={r.region}
            href={r.href}
            className={cn(
              'absolute hidden -translate-x-1/2 translate-y-3 whitespace-nowrap rounded-full border px-3 py-1 text-[0.62rem] font-medium uppercase tracking-[0.18em] backdrop-blur transition-colors md:block',
              dark ? 'border-white/15 bg-ink/60 text-white/80 hover:border-red hover:text-white' : 'border-ink/10 bg-white/80 text-ink/70 hover:border-red hover:text-ink',
            )}
            style={{ left: `${(c[0] / data.width) * 100}%`, top: `${(c[1] / data.height) * 100}%` }}
            tabIndex={-1}
          >
            {r.name}
          </Link>
        )
      })}
    </div>
  )
}
