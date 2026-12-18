import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import type { Metadata } from 'next'

import { InquiryForm } from '@/components/forms/InquiryForm'
import { PageHero } from '@/components/ui/PageHero'
import { issueFormToken } from '@/lib/actions/inquiry'
import { paths } from '@/lib/paths'
import { getLandingPages, getSettings } from '@/lib/payload'
import { buildMetadata } from '@/lib/seo'

// Rendered per request so each visitor receives a fresh signed form token.
export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const { contact } = await getLandingPages()
  return buildMetadata({ seo: contact?.seo, title: contact?.heading || 'Contact Us', description: contact?.intro, path: paths.contact() })
}

export default async function ContactPage() {
  const [{ contact: l }, s, token] = await Promise.all([getLandingPages(), getSettings(), issueFormToken()])
  const address = [s.address?.street, s.address?.city, s.address?.region, s.address?.postalCode, s.address?.country].filter(Boolean).join(', ')
  const types = (l?.inquiryTypes ?? []).map((t) => t.label)

  return (
    <>
      <PageHero eyebrow={l?.eyebrow} heading={l?.heading || 'Contact Us'} intro={l?.intro} crumbs={[{ name: 'Contact Us', path: paths.contact() }]} size="sm" />
      <section className="py-20 lg:py-28">
        <div className="container-site grid gap-16 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="mb-10 text-h3 font-semibold">Business inquiry form</h2>
            <InquiryForm token={token} inquiryTypes={types.length ? types : ['Private Label Manufacturing', 'OEM Manufacturing', 'Contract Manufacturing', 'Custom Packaging', 'Export Inquiry', 'Other']} successMessage={l?.successMessage} privacyNote={l?.privacyNote} />
          </div>
          <aside className="lg:col-span-4 lg:col-start-9">
            <div className="relative overflow-hidden rounded-[3px] bg-ink p-8 text-white lg:p-10">
              <div className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-red/30 blur-[90px]" aria-hidden />
              <p className="eyebrow relative text-white/60">Fastest response</p>
              <h2 className="relative mt-5 text-2xl font-semibold">Discuss your requirements on WhatsApp</h2>
              <a href={s.whatsappUrl} target="_blank" rel="noopener noreferrer" className="relative mt-8 flex min-h-14 items-center justify-center gap-3 rounded-[3px] bg-red text-sm font-medium hover:bg-red-deep">
                <MessageCircle className="size-5" aria-hidden /> Contact Our Team
              </a>
            </div>
            <ul className="mt-8 space-y-6 text-sm">
              {address && <li className="flex gap-4"><MapPin className="mt-0.5 size-5 shrink-0 text-red" aria-hidden /><span><strong className="block">Address</strong>{address}</span></li>}
              {s.phone && <li className="flex gap-4"><Phone className="mt-0.5 size-5 shrink-0 text-red" aria-hidden /><span><strong className="block">Phone</strong><a href={`tel:${s.phone.replace(/\s/g, '')}`} className="hover:text-red">{s.phone}</a></span></li>}
              {s.email && <li className="flex gap-4"><Mail className="mt-0.5 size-5 shrink-0 text-red" aria-hidden /><span><strong className="block">Email</strong><a href={`mailto:${s.email}`} className="break-all hover:text-red">{s.email}</a></span></li>}
              {s.businessHours && <li className="flex gap-4"><Clock className="mt-0.5 size-5 shrink-0 text-red" aria-hidden /><span><strong className="block">Business hours</strong>{s.businessHours}</span></li>}
            </ul>
          </aside>
        </div>
      </section>
      {s.mapEmbedUrl && /^https:\/\/(www\.)?google\.com\/maps\/embed/.test(s.mapEmbedUrl) && (
        <section className="h-[28rem] bg-smoke">
          <iframe src={s.mapEmbedUrl} title="Location map" loading="lazy" className="h-full w-full grayscale" referrerPolicy="no-referrer-when-downgrade" />
        </section>
      )}
    </>
  )
}
