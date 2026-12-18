import { ArrowRight } from 'lucide-react'
import Link from 'next/link'

import { paths } from '@/lib/paths'
import type { Product } from '@/payload-types'

import { PackVisual } from '../ui/PackVisual'

export const productSeries = (p: Product) =>
  p.seriesLabel || (typeof p.brand === 'object' && p.brand ? p.brand.name : '') || ''

export const ProductCard = ({ product, index = 0, dark = false }: { product: Product; index?: number; dark?: boolean }) => {
  const accent = product.accentColor || '#C4161C'
  return (
    <Link
      href={paths.product(product.slug)}
      className={`group relative block overflow-hidden rounded-[3px] border transition-all duration-700 ease-premium hover:-translate-y-1 ${dark ? 'border-white/8 bg-white/[0.03] hover:border-white/20' : 'border-ink/8 bg-white hover:border-ink/20 hover:shadow-[0_30px_60px_-30px_rgba(17,17,17,0.35)]'}`}
      data-reveal
      style={{ ['--reveal-delay' as string]: `${(index % 5) * 70}ms` }}
    >
      <div className={`relative aspect-[4/5] overflow-hidden ${dark ? 'bg-gradient-to-b from-white/[0.05] to-transparent' : 'bg-gradient-to-b from-[#1c1c1c] to-[#0e0e0e]'}`}>
        <div
          className="absolute inset-x-0 bottom-0 h-3/4 opacity-40 transition-opacity duration-700 group-hover:opacity-90"
          style={{ background: `radial-gradient(ellipse at 50% 90%, ${accent}66, transparent 65%)` }}
          aria-hidden
        />
        <div className="absolute inset-x-6 bottom-[12%] h-3 rounded-[50%] bg-black/60 blur-md" aria-hidden />
        <PackVisual
          image={product.image}
          name={product.name}
          accent={accent}
          className="absolute inset-[10%] transition-transform duration-[900ms] ease-premium group-hover:-translate-y-2 group-hover:scale-[1.04]"
        />
        <span className="absolute left-4 top-4 text-[0.62rem] font-semibold tabular-nums tracking-[0.2em] text-white/35">
          {String(index + 1).padStart(2, '0')}
        </span>
      </div>
      <div className="relative p-4 sm:p-5">
        <span className="absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-red transition-transform duration-700 ease-premium group-hover:scale-x-100" aria-hidden />
        <p className={`truncate text-[0.6rem] font-medium uppercase tracking-[0.24em] ${dark ? 'text-white/45' : 'text-ink/45'}`}>
          {productSeries(product) || 'Series'}
        </p>
        <h3 className={`mt-1.5 truncate text-base font-semibold sm:text-lg ${dark ? 'text-white' : 'text-ink'}`}>{product.name}</h3>
        <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-red">
          View Brand <ArrowRight className="size-3.5 transition-transform duration-500 group-hover:translate-x-1" aria-hidden />
        </span>
      </div>
    </Link>
  )
}

/** 5 per row desktop · 3 tablet · 2 mobile */
export const ProductGrid = ({ products, dark }: { products: Product[]; dark?: boolean }) => (
  <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
    {products.map((p, i) => (
      <li key={p.id}>
        <ProductCard product={p} index={i} dark={dark} />
      </li>
    ))}
  </ul>
)
