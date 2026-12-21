/**
 * Generates src/data/globe-dots.json — land points (lat/lon, packed as Int16 pairs ×100)
 * spaced evenly on a sphere, for the 3D export globe.
 * Run once (output is committed): node scripts/generate-globe-dots.mjs
 */
import { readFileSync, writeFileSync } from 'fs'
import { createRequire } from 'module'
import { geoContains } from 'd3-geo'
import { feature } from 'topojson-client'

const require = createRequire(import.meta.url)
const topo = JSON.parse(readFileSync(require.resolve('world-atlas/land-110m.json'), 'utf8'))
const land = feature(topo, topo.objects.land)

const ROWS = 120 // 1.5° of latitude per row
const out = []
for (let r = 0; r <= ROWS; r++) {
  const lat = -90 + (180 * r) / ROWS
  // Keep a constant arc distance between dots, so rows near the poles hold fewer points.
  const count = Math.max(1, Math.round(ROWS * 2 * Math.cos((lat * Math.PI) / 180)))
  for (let c = 0; c < count; c++) {
    const lon = -180 + (360 * (c + (r % 2) * 0.5)) / count
    if (lat < -62) continue // Antarctica reads as noise at this density
    if (geoContains(land, [lon, lat])) out.push(Math.round(lat * 100), Math.round(lon * 100))
  }
}
writeFileSync(new URL('../src/data/globe-dots.json', import.meta.url), JSON.stringify(out))
console.log(`${out.length / 2} land points`)
