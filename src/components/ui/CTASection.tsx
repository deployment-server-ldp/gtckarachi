import { MessageCircle } from 'lucide-react'

import { getSettings } from '@/lib/payload'
import { paths } from '@/lib/paths'

import { Button } from './Button'

/** Closing business CTA used on every page. Copy falls back to Website Settings → Global CTA. */
export const CTASection = async ({
  heading,
  text,
  label,
}: {
  heading?: string | null
  text?: string | null
  label?: string | null
}) => {
  const s = await getSettings()
  return (
    <section className="relative overflow-hidden bg-ink py-24 text-white lg:py-36" aria-labelledby="cta-heading">
      <div className="pointer-events-none absolute inset-0 blueprint opacity-50" aria-hidden />
      <div className="pointer-events-none absolute -right-40 top-1/2 h-[42rem] w-[42rem] -translate-y-1/2 rounded-full bg-red/25 blur-[140px]" aria-hidden />
      <div className="pointer-events-none absolute left-0 top-0 h-px w-full bg-gradient-to-r from-transparent via-white/20 to-transparent" aria-hidden />
      <div className="container-site relative grid gap-12 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-8" data-reveal>
          <p className="eyebrow mb-8 text-white/60">Business Inquiries</p>
          <h2 id="cta-heading" className="text-h1 font-semibold tracking-[-0.03em]">
            {heading || s.ctaHeading || 'Looking for a Manufacturing Partner in Pakistan?'}
          </h2>
          <p className="mt-8 max-w-2xl text-lg leading-relaxed text-white/65">
            {text || s.ctaText || 'Connect with our team to discuss your business requirements and manufacturing specifications.'}
          </p>
        </div>
        <div className="flex flex-col gap-3 lg:col-span-4 lg:items-end" data-reveal style={{ ['--reveal-delay' as string]: '120ms' }}>
          <a
            href={s.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex min-h-16 w-full items-center justify-between gap-6 rounded-[3px] bg-red px-7 text-base font-medium transition-colors hover:bg-red-deep sm:w-auto lg:min-w-80"
          >
            <span className="flex items-center gap-3"><MessageCircle className="size-5" aria-hidden />{label || s.ctaShortLabel || 'Contact Our Team'}</span>
            <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
          </a>
          <Button href={paths.contact()} variant="outlineDark" className="w-full sm:w-auto lg:min-w-80">
            Submit a Business Inquiry
          </Button>
        </div>
      </div>
    </section>
  )
}
