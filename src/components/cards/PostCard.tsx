import { ArrowRight } from 'lucide-react'
import Link from 'next/link'

import { paths } from '@/lib/paths'
import { formatDate } from '@/lib/utils'
import type { Category, Post } from '@/payload-types'

import { MediaImage } from '../ui/MediaImage'

type PostLike = Pick<Post, 'id' | 'title' | 'slug' | 'excerpt' | 'featuredImage' | 'categories' | 'publishedAt'>

export const PostCard = ({ post, index = 0, large = false }: { post: PostLike; index?: number; large?: boolean }) => {
  const cat = (post.categories ?? []).find((c) => typeof c === 'object') as Category | undefined
  return (
    <article className="group relative flex h-full flex-col" data-reveal style={{ ['--reveal-delay' as string]: `${index * 80}ms` }}>
      <Link href={paths.post(post.slug)} className="absolute inset-0 z-10" aria-label={post.title} />
      <div className={`relative overflow-hidden rounded-[3px] ${large ? 'aspect-[16/10]' : 'aspect-[4/3]'}`}>
        <MediaImage
          media={post.featuredImage}
          className="absolute inset-0 transition-transform duration-[1100ms] ease-premium group-hover:scale-105"
          sizes="(min-width: 1024px) 33vw, 100vw"
          placeholderLabel="Featured image"
        />
      </div>
      <div className="flex flex-1 flex-col pt-6">
        <div className="flex items-center gap-3 text-[0.68rem] font-medium uppercase tracking-[0.2em] text-ink/50">
          {cat && <span className="relative z-20 text-red"><Link href={paths.category(cat.slug)}>{cat.name}</Link></span>}
          {cat && post.publishedAt && <span className="h-px w-4 bg-ink/20" aria-hidden />}
          {post.publishedAt && <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>}
        </div>
        <h3 className={`mt-4 font-semibold leading-snug tracking-[-0.01em] text-ink transition-colors group-hover:text-red ${large ? 'text-2xl lg:text-3xl' : 'text-xl'}`}>
          {post.title}
        </h3>
        <p className="mt-3 line-clamp-3 text-[0.95rem] leading-relaxed text-ink/60">{post.excerpt}</p>
        <span className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-medium text-ink">
          Read Article <ArrowRight className="size-4 text-red transition-transform duration-500 group-hover:translate-x-1" aria-hidden />
        </span>
      </div>
    </article>
  )
}
