'use client'
import React, { useRef, useState } from 'react'

type Report = {
  dryRun?: boolean
  rows?: number
  created?: number
  updated?: number
  skipped?: number
  errors?: { line: number; message: string }[]
  error?: string
}
type Issue = { from: string; problem: string; detail: string }

export const RedirectTools = () => {
  const fileRef = useRef<HTMLInputElement>(null)
  const [mode, setMode] = useState<'skip' | 'update'>('skip')
  const [busy, setBusy] = useState(false)
  const [report, setReport] = useState<Report | null>(null)
  const [issues, setIssues] = useState<Issue[] | null>(null)

  const run = async (dryRun: boolean) => {
    const file = fileRef.current?.files?.[0]
    if (!file) return setReport({ error: 'Choose a CSV file first.' })
    setBusy(true)
    try {
      const csv = await file.text()
      const res = await fetch('/api/redirects/import-csv', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csv, mode, dryRun }),
      })
      setReport(await res.json())
      if (!dryRun && res.ok) setTimeout(() => window.location.reload(), 1500)
    } catch {
      setReport({ error: 'Import failed.' })
    } finally {
      setBusy(false)
    }
  }

  const validate = async () => {
    setBusy(true)
    const res = await fetch('/api/redirects/validate', { credentials: 'include' })
    const json = await res.json()
    setIssues(json.issues ?? [])
    setBusy(false)
  }

  return (
    <div className="gtk-redirect-tools">
      <div className="gtk-redirect-tools__row">
        {/* File download from the API, not a page navigation */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a className="gtk-btn" href="/api/redirects/export-csv">Export CSV</a>
        <button type="button" className="gtk-btn" onClick={validate} disabled={busy}>
          Validate redirects
        </button>
        <span className="gtk-redirect-tools__sep" />
        <input ref={fileRef} type="file" accept=".csv,text/csv" aria-label="CSV file" />
        <select value={mode} onChange={(e) => setMode(e.target.value as 'skip' | 'update')} aria-label="Existing URLs">
          <option value="skip">Skip existing old URLs</option>
          <option value="update">Update existing old URLs</option>
        </select>
        <button type="button" className="gtk-btn" onClick={() => run(true)} disabled={busy}>
          Dry run
        </button>
        <button type="button" className="gtk-btn gtk-btn--red" onClick={() => run(false)} disabled={busy}>
          Import CSV
        </button>
      </div>
      <p className="gtk-redirect-tools__help">
        CSV columns: <code>from,to,type,active,notes</code> — only <code>from</code> and <code>to</code> are required. Type defaults to 301.
      </p>
      {report && (
        <div className="gtk-note">
          {report.error ? (
            report.error
          ) : (
            <>
              <strong>{report.dryRun ? 'Dry run' : 'Import complete'}:</strong> {report.rows} rows · {report.created} to create ·{' '}
              {report.updated} to update · {report.skipped} skipped · {report.errors?.length ?? 0} errors
              {!!report.errors?.length && (
                <ul>
                  {report.errors.slice(0, 50).map((e) => (
                    <li key={e.line}>Line {e.line}: {e.message}</li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      )}
      {issues && (
        <div className="gtk-note">
          {issues.length === 0 ? (
            'No chains or loops found among active redirects.'
          ) : (
            <ul>
              {issues.map((i) => (
                <li key={i.from}>
                  <strong>{i.problem}</strong>: {i.detail}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
