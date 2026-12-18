'use server'

import { createHmac, timingSafeEqual } from 'crypto'
import { headers } from 'next/headers'

import { getPayloadClient } from '../payload'
import { siteUrl } from '../siteUrl'

export type InquiryState = {
  status: 'idle' | 'success' | 'error'
  message?: string
  errors?: Partial<Record<'fullName' | 'companyName' | 'email' | 'country' | 'inquiryType' | 'message', string>>
  values?: Record<string, string>
}

/* ── Spam protection ─────────────────────────────────────────
 * 1. Honeypot field (bots fill it, humans never see it)
 * 2. Signed render timestamp: rejects submissions faster than 3s or older than 6h
 * 3. Per-IP rate limit (5 per 10 minutes, in-memory per server instance)
 * Next.js Server Actions additionally enforce same-origin requests (CSRF protection).
 */
const secret = () => process.env.PAYLOAD_SECRET || 'dev-only-insecure-secret-change-me'
const sign = (ts: string) => createHmac('sha256', secret()).update(`inquiry:${ts}`).digest('hex')

export const issueFormToken = async () => {
  const ts = Date.now().toString()
  return `${ts}.${sign(ts)}`
}

const verifyToken = (token: string) => {
  const [ts, mac] = token.split('.')
  if (!ts || !mac) return false
  const expected = Buffer.from(sign(ts))
  const given = Buffer.from(mac)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return false
  const age = Date.now() - Number(ts)
  return age > 3000 && age < 6 * 60 * 60 * 1000
}

const hits = new Map<string, number[]>()
const rateLimited = (key: string) => {
  const now = Date.now()
  const windowMs = 10 * 60 * 1000
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs)
  recent.push(now)
  hits.set(key, recent)
  if (hits.size > 5000) hits.clear()
  return recent.length > 5
}

const clean = (v: FormDataEntryValue | null, max: number) =>
  String(v ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, max)

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export async function submitInquiry(_prev: InquiryState, form: FormData): Promise<InquiryState> {
  const values = {
    fullName: clean(form.get('fullName'), 120),
    companyName: clean(form.get('companyName'), 160),
    email: clean(form.get('email'), 200).toLowerCase(),
    country: clean(form.get('country'), 80),
    inquiryType: clean(form.get('inquiryType'), 120),
    message: clean(form.get('message'), 4000),
  }

  // Silent success for bots so they learn nothing.
  if (clean(form.get('website'), 200)) return { status: 'success', message: 'Thank you.' }

  const errors: InquiryState['errors'] = {}
  if (values.fullName.length < 2) errors.fullName = 'Please enter your full name.'
  if (values.companyName.length < 2) errors.companyName = 'Please enter your company name.'
  if (!EMAIL.test(values.email)) errors.email = 'Please enter a valid business email address.'
  if (values.country.length < 2) errors.country = 'Please enter your country.'
  if (!values.inquiryType) errors.inquiryType = 'Please choose an inquiry type.'
  if (values.message.length < 20) errors.message = 'Please describe your requirements (at least 20 characters).'
  if ((values.message.match(/https?:\/\//g) ?? []).length > 3) errors.message = 'Please remove links from your message.'
  if (Object.keys(errors).length) return { status: 'error', message: 'Please check the highlighted fields.', errors, values }

  if (!verifyToken(clean(form.get('token'), 200))) {
    return { status: 'error', message: 'Please wait a moment and submit again, or reload the page if it has been open for several hours.', values }
  }

  const h = await headers()
  const ip = (h.get('x-forwarded-for')?.split(',')[0] || h.get('x-real-ip') || 'unknown').trim()
  if (rateLimited(ip)) {
    return { status: 'error', message: 'Too many submissions. Please try again later or contact us on WhatsApp.', values }
  }

  try {
    const payload = await getPayloadClient()
    await payload.create({
      collection: 'inquiries',
      data: { ...values, status: 'new', sourcePage: clean(form.get('source'), 300) || '/contact-us/' },
      overrideAccess: true,
    })

    const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
    if (settings.notificationEmail && process.env.SMTP_HOST) {
      const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
      await payload
        .sendEmail({
          to: settings.notificationEmail,
          replyTo: values.email,
          subject: `New business inquiry — ${values.companyName} (${values.country})`,
          html: `<h2>New business inquiry</h2><table cellpadding="6">${Object.entries(values)
            .map(([k, v]) => `<tr><th align="left">${esc(k)}</th><td>${esc(v).replace(/\n/g, '<br>')}</td></tr>`)
            .join('')}</table><p><a href="${siteUrl()}/admin/collections/inquiries">Open in CMS</a></p>`,
        })
        .catch((err: unknown) => payload.logger.error({ err }, 'Inquiry notification email failed'))
    }
    return { status: 'success', message: 'Thank you — your inquiry has been received. Our team will respond by email.' }
  } catch (err) {
    console.error('Inquiry submission failed', err)
    return { status: 'error', message: 'We could not submit your inquiry. Please try again or contact us on WhatsApp.', values }
  }
}
