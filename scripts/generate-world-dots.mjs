/**
 * Generates src/data/world-dots.json — a dot-matrix world map grouped by continent.
 * Run once (output is committed): node scripts/generate-world-dots.mjs
 */
import { readFileSync, writeFileSync } from 'fs'
import { createRequire } from 'module'
import { geoContains } from 'd3-geo'
import { feature } from 'topojson-client'

const require = createRequire(import.meta.url)
const topo = JSON.parse(readFileSync(require.resolve('world-atlas/countries-110m.json'), 'utf8'))
const land = feature(topo, topo.objects.countries)

const STEP = 2.4
const W = 1000
const H = 470
// Equirectangular projection, latitude clipped to [-62, 84] (Antarctica drawn separately as a band).
const LAT_TOP = 84
const LAT_BOTTOM = -62
const project = (lon, lat) => [((lon + 180) / 360) * W, ((LAT_TOP - lat) / (LAT_TOP - LAT_BOTTOM)) * (H - 40)]

const continentOf = (lon, lat) => {
  if (lat < -60) return 'antarctica'
  if (lon < -25 && lon > -170 && lat > 12) return 'north-america'
  if (lon < -25 && lon > -170 && lat > 7 && lon > -92) return lat > 9 ? 'north-america' : 'south-america'
  if (lon < -30 && lon > -95 && lat <= 12) return lat > 8 && lon < -77 ? 'north-america' : 'south-america'
  if (lon < -100 && lat > 0) return 'north-america'
  if (lat > 60 && lon < -10 && lon > -75) return 'north-america' // Greenland
  if (lon > 110 && lat < -10) return 'oceania'
  if (lon > 140 && lat < 0) return 'oceania'
  if (lon > 165 || lon < -150) return lat > 50 ? 'asia' : 'oceania'
  if (lon > -20 && lon < 52 && lat < 37 && !(lon > 34 && lat > 12)) return 'africa'
  if (lon > 32 && lon < 44 && lat > 12 && lat < 31 && lon < 35) return 'africa'
  if (lon > -25 && lon < 40 && lat >= 36) return 'europe'
  if (lon >= 40 && lon < 60 && lat > 42 && lat < 70) return 'europe'
  if (lon > 25 && lon < 45 && lat > 35 && lat < 42) return lon > 26 ? 'asia' : 'europe'
  return 'asia'
}

const groups = {}
for (let lat = LAT_TOP; lat >= LAT_BOTTOM; lat -= STEP) {
  for (let lon = -180; lon < 180; lon += STEP) {
    const inside = land.features.some((f) => geoContains(f, [lon, lat]))
    if (!inside) continue
    const key = continentOf(lon, lat)
    const [x, y] = project(lon, lat)
    ;(groups[key] ||= []).push([Math.round(x * 10) / 10, Math.round(y * 10) / 10])
  }
}
// Antarctica band
groups.antarctica = []
for (let lon = -170; lon < 175; lon += STEP) {
  for (let i = 0; i < 2; i++) {
    const y = H - 30 + i * 9
    const edge = Math.abs(Math.sin((lon / 180) * Math.PI * 2)) * 3
    if (i === 0 && edge > 2.4) continue
    groups.antarctica.push([Math.round(((lon + 180) / 360) * W * 10) / 10, y])
  }
}

const paths = Object.fromEntries(Object.entries(groups).map(([k, pts]) => [k, pts.map(([x, y]) => `M${x} ${y}h0`).join('')]))
const centers = Object.fromEntries(
  Object.entries(groups).map(([k, pts]) => [
    k,
    [
      Math.round(pts.reduce((a, p) => a + p[0], 0) / pts.length),
      Math.round(pts.reduce((a, p) => a + p[1], 0) / pts.length),
    ],
  ]),
)
writeFileSync(new URL('../src/data/world-dots.json', import.meta.url), JSON.stringify({ width: W, height: H, paths, centers }))
console.log(Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, v.length])), centers)
