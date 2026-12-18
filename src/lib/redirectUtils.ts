/** Shared redirect normalisation & CSV helpers (used by the CMS and the request proxy). */

/** Normalise a "from" path: absolute URLs are reduced to path + query, a leading slash is enforced. */
export const normalizeFromPath = (input: string): string => {
  let value = (input || '').trim()
  if (!value) return ''
  try {
    if (/^https?:\/\//i.test(value)) {
      const u = new URL(value)
      value = u.pathname + u.search
    }
  } catch {
    /* keep as typed */
  }
  if (!value.startsWith('/')) value = `/${value}`
  value = value.replace(/\/{2,}/g, '/')
  return value
}

/** Comparison key: case-insensitive path, trailing slash ignored, query kept. */
export const redirectKey = (path: string): string => {
  const [p, q] = normalizeFromPath(path).split('?')
  const trimmed = p.length > 1 ? p.replace(/\/+$/, '') : p
  return (trimmed.toLowerCase() || '/') + (q ? `?${q}` : '')
}

export const normalizeToUrl = (input: string): string => {
  const value = (input || '').trim()
  if (/^https?:\/\//i.test(value)) return value
  return value.startsWith('/') ? value : `/${value}`
}

export const REDIRECT_TYPES = ['301', '302', '307', '308'] as const

/* ---------- CSV ---------- */

export const toCsv = (rows: Array<Record<string, string | number | boolean | null | undefined>>, headers: string[]) => {
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? '' : String(v)
    // Neutralise spreadsheet formula injection.
    const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s
    return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
  }
  return [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n')
}

/** Minimal RFC 4180 parser (quoted fields, escaped quotes, CRLF). */
export const parseCsv = (text: string): string[][] => {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  const src = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"'
          i++
        } else inQuotes = false
      } else field += c
    } else if (c === '"') inQuotes = true
    else if (c === ',') {
      row.push(field)
      field = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++
      row.push(field)
      if (row.some((f) => f.trim() !== '')) rows.push(row)
      row = []
      field = ''
    } else field += c
  }
  row.push(field)
  if (row.some((f) => f.trim() !== '')) rows.push(row)
  return rows
}
