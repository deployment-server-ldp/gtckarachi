import type { Endpoint, PayloadRequest } from 'payload'

import { isAdmin, isEditor } from '../access/roles'
import { REDIRECT_TYPES, normalizeFromPath, normalizeToUrl, parseCsv, redirectKey, toCsv } from '../lib/redirectUtils'

type RedirectDoc = { id: number | string; from: string; to: string; type: string; active?: boolean | null; notes?: string | null }

const allRedirects = async (req: PayloadRequest) => {
  const res = await req.payload.find({ collection: 'redirects', limit: 0, pagination: false, depth: 0, req, overrideAccess: true })
  return res.docs as unknown as RedirectDoc[]
}

/** Find chains (A→B→C) and loops among active redirects. */
const analyse = (docs: RedirectDoc[]) => {
  const active = docs.filter((d) => d.active !== false)
  const byKey = new Map(active.map((d) => [redirectKey(d.from), d]))
  const issues: { from: string; problem: string; detail: string }[] = []
  for (const d of active) {
    if (/^https?:\/\//i.test(d.to)) continue
    const seen = new Set([redirectKey(d.from)])
    let hop = byKey.get(redirectKey(d.to))
    const chain = [d.from, d.to]
    while (hop) {
      const k = redirectKey(hop.from)
      if (seen.has(redirectKey(hop.to)) || seen.has(k)) {
        issues.push({ from: d.from, problem: 'loop', detail: [...chain, hop.to].join(' → ') })
        break
      }
      seen.add(k)
      chain.push(hop.to)
      if (/^https?:\/\//i.test(hop.to)) break
      hop = byKey.get(redirectKey(hop.to))
    }
    if (chain.length > 2 && !issues.find((i) => i.from === d.from)) {
      issues.push({ from: d.from, problem: 'chain', detail: `${chain.join(' → ')} (point directly to the final URL)` })
    }
  }
  return issues
}

export const redirectEndpoints: Endpoint[] = [
  {
    // Public, cacheable list of active redirects consumed by the request proxy.
    path: '/active-map',
    method: 'get',
    handler: async (req) => {
      const docs = (await allRedirects(req)).filter((d) => d.active !== false)
      const map: Record<string, { to: string; status: number }> = {}
      for (const d of docs) map[redirectKey(d.from)] = { to: d.to, status: Number(d.type) || 301 }
      return Response.json(map, { headers: { 'Cache-Control': 'public, max-age=30, s-maxage=60' } })
    },
  },
  {
    path: '/export-csv',
    method: 'get',
    handler: async (req) => {
      if (!isEditor(req.user)) return Response.json({ error: 'Unauthorized' }, { status: 401 })
      const docs = await allRedirects(req)
      const csv = toCsv(
        docs.map((d) => ({ from: d.from, to: d.to, type: d.type, active: d.active !== false, notes: d.notes ?? '' })),
        ['from', 'to', 'type', 'active', 'notes'],
      )
      return new Response(csv, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="redirects-${new Date().toISOString().slice(0, 10)}.csv"`,
        },
      })
    },
  },
  {
    path: '/validate',
    method: 'get',
    handler: async (req) => {
      if (!isEditor(req.user)) return Response.json({ error: 'Unauthorized' }, { status: 401 })
      const docs = await allRedirects(req)
      return Response.json({ total: docs.length, issues: analyse(docs) })
    },
  },
  {
    /**
     * POST { csv: string, mode: 'skip' | 'update', dryRun?: boolean }
     * CSV columns: from,to[,type][,active][,notes] (header row optional).
     */
    path: '/import-csv',
    method: 'post',
    handler: async (req) => {
      if (!isAdmin(req.user)) return Response.json({ error: 'Unauthorized' }, { status: 401 })
      const body = (await req.json?.()) as { csv?: string; mode?: string; dryRun?: boolean } | undefined
      const csv = body?.csv ?? ''
      if (!csv || csv.length > 2_000_000) {
        return Response.json({ error: 'Provide CSV text up to 2 MB.' }, { status: 400 })
      }
      const mode = body?.mode === 'update' ? 'update' : 'skip'
      const rows = parseCsv(csv)
      if (rows.length && rows[0][0]?.trim().toLowerCase() === 'from') rows.shift()

      const existing = await allRedirects(req)
      const existingByKey = new Map(existing.map((d) => [redirectKey(d.from), d]))
      const seenInFile = new Map<string, number>()
      const report = { created: 0, updated: 0, skipped: 0, errors: [] as { line: number; message: string }[] }

      for (let i = 0; i < rows.length; i++) {
        const line = i + 2
        const [rawFrom = '', rawTo = '', rawType = '301', rawActive = 'true', notes = ''] = rows[i].map((c) => c.trim())
        const from = normalizeFromPath(rawFrom)
        const to = normalizeToUrl(rawTo)
        const type = (REDIRECT_TYPES as readonly string[]).includes(rawType) ? rawType : '301'
        const active = !['false', '0', 'no', 'inactive'].includes(rawActive.toLowerCase())
        if (!rawFrom || !rawTo) {
          report.errors.push({ line, message: 'Both "from" and "to" are required.' })
          continue
        }
        const key = redirectKey(from)
        if (seenInFile.has(key)) {
          report.errors.push({ line, message: `Duplicate of line ${seenInFile.get(key)} (${from}).` })
          continue
        }
        seenInFile.set(key, line)
        if (!/^https?:\/\//i.test(to) && key === redirectKey(to)) {
          report.errors.push({ line, message: `${from} redirects to itself.` })
          continue
        }
        const match = existingByKey.get(key)
        if (match && mode === 'skip') {
          report.skipped++
          continue
        }
        if (body?.dryRun) {
          if (match) report.updated++
          else report.created++
          continue
        }
        try {
          if (match) {
            await req.payload.update({ collection: 'redirects', id: match.id, data: { from, to, type: type as '301', active, notes }, req })
            report.updated++
          } else {
            await req.payload.create({ collection: 'redirects', data: { from, to, type: type as '301', active, notes }, req })
            report.created++
          }
        } catch (err) {
          report.errors.push({ line, message: err instanceof Error ? err.message : 'Could not save.' })
        }
      }
      return Response.json({ dryRun: Boolean(body?.dryRun), mode, rows: rows.length, ...report })
    },
  },
]
