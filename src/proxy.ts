import { NextResponse, type NextRequest } from 'next/server'

import { redirectKey } from './lib/redirectUtils'

/**
 * Applies CMS-managed redirects (Redirect Manager) before any page renders.
 * The active redirect map is fetched from the CMS and cached in memory for 60 seconds.
 */
type MapT = Record<string, { to: string; status: number }>
let cache: { map: MapT; at: number } | null = null
let inflight: Promise<MapT> | null = null
const TTL = Number(process.env.REDIRECT_CACHE_TTL_MS || 30_000)

const loadMap = async (origin: string): Promise<MapT> => {
  if (cache && Date.now() - cache.at < TTL) return cache.map
  if (inflight) return inflight
  inflight = (async () => {
    try {
      const base = process.env.INTERNAL_SERVER_URL || origin
      const res = await fetch(`${base}/api/redirects/active-map`, { cache: 'no-store', signal: AbortSignal.timeout(2500) })
      if (!res.ok) throw new Error(String(res.status))
      const map = (await res.json()) as MapT
      cache = { map, at: Date.now() }
      return map
    } catch {
      // On failure keep serving the last good map (or none) and retry shortly.
      cache = { map: cache?.map ?? {}, at: Date.now() - TTL + 10_000 }
      return cache.map
    } finally {
      inflight = null
    }
  })()
  return inflight
}

/** Public pages use trailing slashes (/about-us/). Files and extension-style URLs are left alone. */
const needsSlash = (pathname: string) => !pathname.endsWith('/') && !/\.[a-z0-9]{2,5}$/i.test(pathname)

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl
  const map = await loadMap(req.nextUrl.origin)

  const hit = map[redirectKey(pathname + search)] || map[redirectKey(pathname)]
  if (!hit) {
    if (needsSlash(pathname)) {
      // Build the URL as a plain string: NextURL would re-normalise the trailing slash away.
      return NextResponse.redirect(new URL(`${pathname}/${search}`, req.nextUrl.origin), 308)
    }
    return NextResponse.next()
  }
  const dest = /^https?:\/\//i.test(hit.to) ? new URL(hit.to) : new URL(hit.to, req.nextUrl.origin)
  if (dest.href === req.nextUrl.href) return NextResponse.next()
  return NextResponse.redirect(dest, hit.status as 301 | 302 | 307 | 308)
}

export const config = {
  // Skip CMS, API, Next internals and static files.
  matcher: ['/((?!admin|api|_next|next/|favicon|sitemap.xml|robots.txt|.*\\.(?:png|jpg|jpeg|gif|webp|avif|svg|ico|css|js|woff2?)$).*)'],
}
