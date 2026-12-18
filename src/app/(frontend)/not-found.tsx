import Link from 'next/link'

import { Button } from '@/components/ui/Button'
import { paths } from '@/lib/paths'

export default function NotFound() {
  return (
    <section className="grain relative flex min-h-[85svh] items-center overflow-hidden bg-ink text-white">
      <div className="pointer-events-none absolute inset-0 blueprint" aria-hidden />
      <div className="pointer-events-none absolute -right-40 top-1/3 h-[30rem] w-[30rem] rounded-full bg-red/20 blur-[130px]" aria-hidden />
      <div className="container-site relative py-40">
        <p className="eyebrow mb-8 text-white/60">Error 404</p>
        <h1 className="text-display font-semibold tracking-[-0.035em]">This page could not be found.</h1>
        <p className="mt-8 max-w-xl text-lg text-white/60">The page may have moved. Use the links below to continue.</p>
        <div className="mt-12 flex flex-wrap gap-3">
          <Button href="/">Back to homepage</Button>
          <Button href={paths.services()} variant="outlineDark">Manufacturing services</Button>
          <Button href={paths.contact()} variant="outlineDark">Contact Our Team</Button>
        </div>
        <ul className="mt-16 flex flex-wrap gap-x-8 gap-y-3 text-sm text-white/50">
          <li><Link className="hover:text-white" href={paths.about()}>About Us</Link></li>
          <li><Link className="hover:text-white" href={paths.brands()}>Our Brands</Link></li>
          <li><Link className="hover:text-white" href={paths.exports()}>Global Export</Link></li>
          <li><Link className="hover:text-white" href={paths.blog()}>Blog</Link></li>
        </ul>
      </div>
    </section>
  )
}
