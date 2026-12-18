import { ArrowUpRight, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

import { resolveLink } from '@/lib/links'
import { paths } from '@/lib/paths'
import { getContinents, getFooter, getServices, getSettings } from '@/lib/payload'
import { asMedia } from '@/lib/utils'

const SocialIcon = ({ platform }: { platform: string }) => {
  const d: Record<string, string> = {
    linkedin: 'M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1V21h-4v-5.4c0-1.29-.02-2.95-1.8-2.95-1.8 0-2.07 1.4-2.07 2.86V21H9z',
    facebook: 'M14 8h3V4h-3c-2.76 0-5 2.24-5 5v2H7v4h2v7h4v-7h3l1-4h-4V9c0-.55.45-1 1-1z',
    instagram: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 8.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4zM17.3 5.5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zM12 2.5c-2.6 0-2.9 0-3.9.06C4.6 2.7 2.7 4.6 2.56 8.1 2.5 9.1 2.5 9.4 2.5 12s0 2.9.06 3.9c.15 3.5 2.05 5.4 5.54 5.54 1 .05 1.3.06 3.9.06s2.9 0 3.9-.06c3.5-.15 5.4-2.05 5.54-5.54.05-1 .06-1.3.06-3.9s0-2.9-.06-3.9C21.3 4.6 19.4 2.7 15.9 2.56 14.9 2.5 14.6 2.5 12 2.5z',
    x: 'M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.77zm-1.08 16.17h1.7L7.4 4.73H5.58z',
    youtube: 'M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12 31 31 0 0 0 1 16.8a3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1c.4-1.6.5-4.8.5-4.8s0-3.2-.5-4.8zM9.75 15.02V8.98L15.5 12z',
  }
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
      <path d={d[platform] || d.linkedin} />
    </svg>
  )
}

export const Footer = async () => {
  const [footer, settings, services, continents] = await Promise.all([getFooter(), getSettings(), getServices(), getContinents()])
  const logo = asMedia(settings.logoOnDark) || asMedia(settings.logo)
  const year = new Date().getFullYear()
  const address = [settings.address?.street, settings.address?.city, settings.address?.region, settings.address?.country].filter(Boolean).join(', ')

  return (
    <footer className="relative overflow-hidden bg-ink text-white">
      <div className="pointer-events-none absolute inset-0 blueprint opacity-40" aria-hidden />
      <div className="pointer-events-none absolute -bottom-40 left-1/2 h-80 w-[60rem] -translate-x-1/2 rounded-full bg-red/15 blur-[120px]" aria-hidden />

      <div className="container-site relative pt-20 lg:pt-28">
        <div className="grid gap-14 border-b border-white/10 pb-16 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link href="/" aria-label={`${settings.siteName} — home`} className="inline-block">
              {logo?.url ? (
                <Image src={logo.url} alt={logo.alt || settings.siteName} width={logo.width ?? 200} height={logo.height ?? 60} className="h-12 w-auto" />
              ) : (
                <span className="flex items-center gap-3">
                  <span className="grid size-11 place-items-center rounded-[3px] bg-red text-xs font-bold text-white">GTK</span>
                  <span className="text-lg font-semibold">{settings.siteName}</span>
                </span>
              )}
            </Link>
            {footer.tagline && <p className="mt-7 max-w-sm text-sm leading-relaxed text-white/55">{footer.tagline}</p>}
            <a
              href={settings.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group mt-8 inline-flex items-center gap-3 rounded-[3px] border border-white/15 px-5 py-3.5 text-sm transition-colors hover:border-red hover:bg-red"
            >
              <MessageCircle className="size-4" aria-hidden /> WhatsApp business inquiry
              <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
            </a>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:col-span-8 lg:grid-cols-4">
            {(footer.columns ?? []).map((col, idx) => {
              let links: { href: string; label: string; newTab?: boolean }[] = []
              if (col.source === 'services') links = services.map((s) => ({ href: paths.service(s.slug), label: s.shortTitle || s.title }))
              else if (col.source === 'continents') links = continents.map((c) => ({ href: paths.continent(c.slug), label: c.name }))
              else
                links = (col.links ?? [])
                  .map((l) => resolveLink(l.link as never, settings.whatsappUrl))
                  .filter(Boolean)
                  .map((l) => ({ href: l!.href, label: l!.label, newTab: l!.newTab }))
              return (
                <div key={idx}>
                  <p className="mb-6 text-[0.68rem] font-semibold uppercase tracking-[0.26em] text-white/40">{col.heading}</p>
                  <ul className="space-y-3.5">
                    {links.map((l) => (
                      <li key={l.href + l.label}>
                        <Link href={l.href} target={l.newTab ? '_blank' : undefined} className="link-underline text-sm text-white/75 hover:text-white">
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
            <div>
              <p className="mb-6 text-[0.68rem] font-semibold uppercase tracking-[0.26em] text-white/40">Contact</p>
              <ul className="space-y-4 text-sm text-white/75">
                {address && (
                  <li className="flex gap-3"><MapPin className="mt-0.5 size-4 shrink-0 text-red" aria-hidden /><span>{address}</span></li>
                )}
                {settings.phone && (
                  <li className="flex gap-3"><Phone className="mt-0.5 size-4 shrink-0 text-red" aria-hidden /><a href={`tel:${settings.phone.replace(/\s/g, '')}`} className="hover:text-white">{settings.phone}</a></li>
                )}
                {settings.email && (
                  <li className="flex gap-3"><Mail className="mt-0.5 size-4 shrink-0 text-red" aria-hidden /><a href={`mailto:${settings.email}`} className="break-all hover:text-white">{settings.email}</a></li>
                )}
                <li className="flex gap-3"><MessageCircle className="mt-0.5 size-4 shrink-0 text-red" aria-hidden /><a href={settings.whatsappUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white">WhatsApp</a></li>
              </ul>
              {!!settings.social?.length && (
                <ul className="mt-7 flex gap-2" aria-label="Social media">
                  {settings.social.map((s) => (
                    <li key={s.url}>
                      <a href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.platform} className="grid size-10 place-items-center rounded-full border border-white/15 text-white/70 transition-colors hover:border-red hover:bg-red hover:text-white">
                        <SocialIcon platform={s.platform} />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-6 py-8 text-xs text-white/45 md:flex-row md:items-center md:justify-between">
          <p>{(footer.copyright || '© {year} General Tobacco Karachi.').replace('{year}', String(year))}</p>
          {footer.complianceNote && <p className="max-w-xl md:text-center">{footer.complianceNote}</p>}
          <ul className="flex flex-wrap gap-6">
            {(footer.legalLinks ?? []).map((l, i) => {
              const r = resolveLink(l.link as never, settings.whatsappUrl)
              return r ? (
                <li key={i}><Link href={r.href} className="hover:text-white">{r.label}</Link></li>
              ) : null
            })}
          </ul>
        </div>
      </div>
      <div aria-hidden className="pointer-events-none select-none overflow-hidden whitespace-nowrap text-center text-[11.5vw] font-bold leading-[0.8] tracking-[-0.05em] text-white/[0.035]">
        GENERAL TOBACCO
      </div>
    </footer>
  )
}
