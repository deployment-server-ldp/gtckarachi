'use client'

import { CheckCircle2, Loader2, Send } from 'lucide-react'
import { useActionState } from 'react'

import { type InquiryState, submitInquiry } from '@/lib/actions/inquiry'
import { cn } from '@/lib/utils'

const initial: InquiryState = { status: 'idle' }

const Field = ({
  label,
  name,
  error,
  children,
  className,
}: {
  label: string
  name: string
  error?: string
  children: React.ReactNode
  className?: string
}) => (
  <div className={cn('flex flex-col', className)}>
    <label htmlFor={name} className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-ink/60">
      {label} <span className="text-red" aria-hidden>*</span>
    </label>
    {children}
    {error && <p id={`${name}-error`} className="mt-2 text-sm text-red">{error}</p>}
  </div>
)

const input =
  'min-h-13 w-full rounded-[3px] border border-ink/15 bg-white px-4 py-3 text-base text-ink outline-none transition-colors placeholder:text-ink/35 focus:border-ink aria-[invalid=true]:border-red'

export const InquiryForm = ({ token, inquiryTypes, successMessage, privacyNote }: { token: string; inquiryTypes: string[]; successMessage?: string | null; privacyNote?: string | null }) => {
  const [state, action, pending] = useActionState(submitInquiry, initial)
  const v = state.values ?? {}
  const e = state.errors ?? {}

  if (state.status === 'success') {
    return (
      <div className="flex flex-col items-start gap-5 rounded-[3px] border border-ink/10 bg-smoke p-10" role="status">
        <CheckCircle2 className="size-10 text-red" aria-hidden />
        <h2 className="text-2xl font-semibold">Inquiry received</h2>
        <p className="text-ink/65">{successMessage || state.message}</p>
      </div>
    )
  }

  const attrs = (name: keyof NonNullable<InquiryState['errors']>) => ({
    id: name,
    name,
    'aria-invalid': Boolean(e[name]),
    'aria-describedby': e[name] ? `${name}-error` : undefined,
    defaultValue: v[name],
    required: true,
  })

  return (
    <form action={action} className="grid gap-6 sm:grid-cols-2" noValidate>
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="source" value="/contact-us/" />
      {/* Honeypot */}
      <div aria-hidden className="absolute -left-[10000px] h-0 w-0 overflow-hidden">
        <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>

      <Field label="Full name" name="fullName" error={e.fullName}>
        <input {...attrs('fullName')} autoComplete="name" className={input} maxLength={120} />
      </Field>
      <Field label="Company name" name="companyName" error={e.companyName}>
        <input {...attrs('companyName')} autoComplete="organization" className={input} maxLength={160} />
      </Field>
      <Field label="Business email" name="email" error={e.email}>
        <input {...attrs('email')} type="email" autoComplete="email" className={input} maxLength={200} />
      </Field>
      <Field label="Country" name="country" error={e.country}>
        <input {...attrs('country')} autoComplete="country-name" className={input} maxLength={80} />
      </Field>
      <Field label="Inquiry type" name="inquiryType" error={e.inquiryType} className="sm:col-span-2">
        <select {...attrs('inquiryType')} className={cn(input, 'appearance-none bg-[url("data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20width=%2712%27%20height=%278%27%3E%3Cpath%20d=%27M1%201l5%205%205-5%27%20stroke=%27%23111%27%20fill=%27none%27/%3E%3C/svg%3E")] bg-[right_1rem_center] bg-no-repeat pr-10')}>
          <option value="">Select…</option>
          {inquiryTypes.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </Field>
      <Field label="Message" name="message" error={e.message} className="sm:col-span-2">
        <textarea {...attrs('message')} rows={6} className={cn(input, 'resize-y')} maxLength={4000} placeholder="Tell us about your brand, volumes, packaging and target markets." />
      </Field>

      {state.status === 'error' && state.message && (
        <p className="rounded-[3px] bg-red/10 px-4 py-3 text-sm text-red sm:col-span-2" role="alert">{state.message}</p>
      )}

      <div className="flex flex-col gap-5 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-md text-xs leading-relaxed text-ink/50">{privacyNote}</p>
        <button type="submit" disabled={pending} className="inline-flex min-h-14 items-center justify-center gap-3 rounded-[3px] bg-red px-8 text-sm font-medium text-white transition-colors hover:bg-red-deep disabled:opacity-60">
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />}
          Submit a Business Inquiry
        </button>
      </div>
    </form>
  )
}
