import type { Metadata } from 'next'

import { StatCounter } from '@/components/home/StatCounter'
import { CTASection } from '@/components/ui/CTASection'
import { MediaImage } from '@/components/ui/MediaImage'
import { PageHero } from '@/components/ui/PageHero'
import { RichText } from '@/components/ui/RichText'
import { paths } from '@/lib/paths'
import { getAboutPage, getApprovedStats } from '@/lib/payload'
import { buildMetadata } from '@/lib/seo'
import { cn } from '@/lib/utils'
import type { AboutPage } from '@/payload-types'

export const revalidate = 3600

export async function generateMetadata(): Promise<Metadata> {
  const a = await getAboutPage()
  return buildMetadata({ seo: a.seo, title: 'About Us', description: a.heroText, image: a.heroImage, path: paths.about() })
}

type Sec = NonNullable<AboutPage['introduction']>
type Item = { title: string; text?: string | null; id?: string | null }

const Head = ({ s, dark }: { s: Sec; dark?: boolean }) => (
  <div data-reveal>
    {s.eyebrow && <p className={cn('eyebrow mb-6', dark ? 'text-white/60' : 'text-ink/60')}>{s.eyebrow}</p>}
    {s.heading && <h2 className={cn('text-h2 font-semibold tracking-[-0.02em]', dark && 'text-white')}>{s.heading}</h2>}
  </div>
)

const ItemsGrid = ({ items, dark, cols = 3 }: { items?: Item[] | null; dark?: boolean; cols?: 2 | 3 | 4 }) =>
  items?.length ? (
    <ul className={cn('mt-14 grid gap-px overflow-hidden rounded-[3px] border', dark ? 'border-white/10 bg-white/10' : 'border-ink/10 bg-ink/10', cols === 2 ? 'md:grid-cols-2' : cols === 4 ? 'md:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-3')}>
      {items.map((it, i) => (
        <li key={it.id ?? i} className={cn('p-8', dark ? 'bg-ink' : 'bg-white')} data-reveal style={{ ['--reveal-delay' as string]: `${i * 60}ms` }}>
          <span className="text-xs font-semibold tabular-nums tracking-[0.2em] text-red">{String(i + 1).padStart(2, '0')}</span>
          <h3 className={cn('mt-4 text-lg font-semibold', dark && 'text-white')}>{it.title}</h3>
          {it.text && <p className={cn('mt-2 leading-relaxed', dark ? 'text-white/60' : 'text-ink/60')}>{it.text}</p>}
        </li>
      ))}
    </ul>
  ) : null

export default async function AboutUsPage() {
  const [a, stats] = await Promise.all([getAboutPage(), getApprovedStats('about')])
  const intro = a.introduction ?? {}
  const history = a.history ?? {}
  const philosophy = a.philosophy ?? {}
  const capabilities = a.capabilities ?? {}
  const quality = a.quality ?? {}
  const principles = a.principles ?? {}
  const infra = a.infrastructure ?? {}
  const intl = a.international ?? {}

  return (
    <>
      <PageHero eyebrow={a.heroEyebrow} heading={a.heroHeading} intro={a.heroText} image={a.heroImage} crumbs={[{ name: 'About Us', path: paths.about() }]} size="lg" />

      {/* 2 Introduction */}
      <section className="py-24 lg:py-36">
        <div className="container-site grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5"><Head s={intro} /></div>
          <div className="lg:col-span-7" data-reveal>
            <RichText data={intro.body} className="text-lg" />
            {stats.length > 0 && (
              <dl className="mt-12 grid grid-cols-2 gap-8 border-t border-ink/10 pt-10 md:grid-cols-4">
                {stats.map((s) => (
                  <div key={s.id} className="flex flex-col-reverse">
                    <dt className="mt-2 text-sm text-ink/55">{s.label}</dt>
                    <dd className="text-4xl font-semibold"><StatCounter value={s.value} prefix={s.prefix} suffix={s.suffix} /></dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>
      </section>

      {/* 3 History */}
      <section className="relative overflow-hidden bg-ink py-24 text-white lg:py-36">
        <div className="pointer-events-none absolute inset-0 blueprint opacity-40" aria-hidden />
        <div className="container-site relative grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Head s={history} dark />
            <div className="mt-8" data-reveal><RichText data={history.body} dark /></div>
          </div>
          <div className="lg:col-span-7">
            {history.milestones?.length ? (
              <ol className="relative border-l border-white/15 pl-10">
                {history.milestones.map((m, i) => (
                  <li key={m.id ?? i} className="relative pb-12 last:pb-0" data-reveal>
                    <span className="absolute -left-[2.85rem] top-1.5 size-3 rounded-full border-2 border-red bg-ink" aria-hidden />
                    <p className="text-3xl font-semibold text-red">{m.year}</p>
                    <h3 className="mt-2 text-xl font-semibold">{m.title}</h3>
                    {m.text && <p className="mt-2 text-white/60">{m.text}</p>}
                  </li>
                ))}
              </ol>
            ) : (
              <MediaImage media={history.image} className="aspect-[4/3] rounded-[3px]" sizes="(min-width:1024px) 55vw, 100vw" placeholderLabel="Archive photography" />
            )}
          </div>
        </div>
      </section>

      {/* 4 Philosophy */}
      <section className="py-24 lg:py-36">
        <div className="container-site grid items-center gap-14 lg:grid-cols-2">
          <MediaImage media={philosophy.image} className="aspect-[5/4] rounded-[3px]" sizes="(min-width:1024px) 50vw, 100vw" placeholderLabel="Production floor" placeholderTone="light" />
          <div>
            <Head s={philosophy} />
            <div className="mt-8" data-reveal><RichText data={philosophy.body} /></div>
          </div>
        </div>
      </section>

      {/* 5 Capabilities */}
      <section className="bg-smoke py-24 lg:py-36">
        <div className="container-site">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6"><Head s={capabilities} /></div>
            <div className="lg:col-span-6" data-reveal><RichText data={capabilities.body} /></div>
          </div>
          <ItemsGrid items={capabilities.items} cols={3} />
        </div>
      </section>

      {/* 6 Quality */}
      <section className="py-24 lg:py-36">
        <div className="container-site grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-32">
              <Head s={quality} />
              <div className="mt-8" data-reveal><RichText data={quality.body} /></div>
            </div>
          </div>
          <div className="lg:col-span-7">
            <MediaImage media={quality.image} className="aspect-[16/10] rounded-[3px]" sizes="(min-width:1024px) 55vw, 100vw" placeholderLabel="Quality control" placeholderTone="light" />
            <ItemsGrid items={quality.items} cols={2} />
          </div>
        </div>
      </section>

      {/* 7 Principles */}
      <section className="relative overflow-hidden bg-ink py-24 text-white lg:py-36">
        <div className="pointer-events-none absolute -left-40 top-0 h-[30rem] w-[30rem] rounded-full bg-red/20 blur-[120px]" aria-hidden />
        <div className="container-site relative">
          <div className="max-w-3xl"><Head s={principles} dark /><div className="mt-8" data-reveal><RichText data={principles.body} dark /></div></div>
          <ItemsGrid items={principles.items} dark cols={4} />
        </div>
      </section>

      {/* 8 Infrastructure */}
      <section className="py-24 lg:py-36">
        <div className="container-site">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6"><Head s={infra} /></div>
            <div className="lg:col-span-6" data-reveal><RichText data={infra.body} /></div>
          </div>
          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {(infra.gallery?.length ? infra.gallery : [{ image: null }, { image: null }, { image: null }]).map((g, i) => (
              <MediaImage
                key={i}
                media={g.image}
                className={cn('rounded-[3px]', i === 0 ? 'aspect-[4/5] md:row-span-2 md:aspect-auto' : 'aspect-[4/3]')}
                sizes="(min-width:768px) 33vw, 100vw"
                placeholderLabel="Machinery & facility photography"
                placeholderTone="light"
              />
            ))}
          </div>
        </div>
      </section>

      {/* 9 International */}
      <section className="bg-smoke py-24 lg:py-36">
        <div className="container-site grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5"><Head s={intl} /><div className="mt-8" data-reveal><RichText data={intl.body} /></div></div>
          <div className="lg:col-span-7"><ItemsGrid items={intl.items} cols={2} /></div>
        </div>
      </section>

      {/* 10 CTA */}
      <CTASection heading={a.ctaHeading} text={a.ctaText} />
    </>
  )
}
