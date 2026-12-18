import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import {
  type JSXConvertersFunction,
  LinkJSXConverter,
  RichText as LexicalRichText,
} from '@payloadcms/richtext-lexical/react'
import { Info } from 'lucide-react'
import Image from 'next/image'

import { pathForDoc } from '@/lib/paths'
import { cn } from '@/lib/utils'
import type { CalloutBlock, FAQBlock, Media, VideoEmbedBlock } from '@/payload-types'

import { FAQList } from './FAQList'

const internalDocToHref = ({ linkNode }: { linkNode: { fields: { doc?: { relationTo: string; value: unknown } | null } } }) => {
  const doc = linkNode.fields.doc
  if (!doc) return '#'
  return pathForDoc(doc.relationTo, doc.value) || '#'
}

const embedUrl = (url: string) => {
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{11})/)
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  if (vm) return `https://player.vimeo.com/video/${vm[1]}?dnt=1`
  return null
}

export const headingId = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  heading: ({ node, nodesToJSX }) => {
    const Tag = node.tag
    const text = (node.children ?? []).map((c) => (c as { text?: string }).text ?? '').join('')
    return <Tag id={text ? headingId(text) : undefined}>{nodesToJSX({ nodes: node.children })}</Tag>
  },
  ...LinkJSXConverter({ internalDocToHref: internalDocToHref as never }),
  upload: ({ node }) => {
    const m = node.value as Media
    if (!m || typeof m !== 'object' || !m.url) return null
    const fields = (node as { fields?: { caption?: string; size?: string } }).fields
    return (
      <figure className={cn('my-10', fields?.size === 'full' && 'lg:-mx-24', fields?.size === 'wide' && 'lg:-mx-10')}>
        <Image
          src={m.url}
          alt={m.alt || ''}
          width={m.width || 1600}
          height={m.height || 900}
          sizes="(min-width: 1024px) 900px, 100vw"
          className="h-auto w-full rounded-[3px]"
        />
        {(fields?.caption || m.caption) && <figcaption>{fields?.caption || m.caption}</figcaption>}
      </figure>
    )
  },
  blocks: {
    callout: ({ node }: { node: { fields: unknown } }) => {
      const b = node.fields as unknown as CalloutBlock
      return (
        <aside
          className={cn(
            'not-prose my-10 flex gap-4 rounded-[3px] border-l-[3px] p-6',
            b.tone === 'accent' ? 'border-red bg-red/5' : b.tone === 'note' ? 'border-ink/30 bg-smoke' : 'border-ink bg-smoke',
          )}
        >
          <Info className={cn('mt-0.5 size-5 shrink-0', b.tone === 'accent' ? 'text-red' : 'text-ink/60')} aria-hidden />
          <div>
            {b.title && <p className="mb-1 font-semibold text-ink">{b.title}</p>}
            <p className="m-0 text-[0.98rem] leading-relaxed text-ink/75">{b.body}</p>
          </div>
        </aside>
      )
    },
    faq: ({ node }: { node: { fields: unknown } }) => {
      const b = node.fields as unknown as FAQBlock
      return (
        <div className="not-prose my-14">
          <FAQList items={(b.items ?? []).map((i) => ({ question: i.question, answer: i.answer }))} heading={b.heading} />
        </div>
      )
    },
    videoEmbed: ({ node }: { node: { fields: unknown } }) => {
      const b = node.fields as unknown as VideoEmbedBlock
      const src = embedUrl(b.url)
      if (!src) return null
      return (
        <figure className="my-10">
          <div className="relative aspect-video overflow-hidden rounded-[3px] bg-ink">
            <iframe
              src={src}
              title={b.title}
              loading="lazy"
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="absolute inset-0 h-full w-full"
            />
          </div>
          {b.caption && <figcaption>{b.caption}</figcaption>}
        </figure>
      )
    },
  },
})

export const RichText = ({ data, className, dark }: { data: unknown; className?: string; dark?: boolean }) => {
  if (!data || typeof data !== 'object' || !(data as SerializedEditorState).root) return null
  return (
    <LexicalRichText
      data={data as SerializedEditorState}
      converters={converters}
      className={cn('prose-gtk', dark && 'prose-dark', className)}
      disableContainer={false}
    />
  )
}

/** Extract plain text (for meta descriptions & answer summaries). */
export const lexicalToPlain = (data: unknown, max = 300): string => {
  const out: string[] = []
  const walk = (n: { text?: string; children?: unknown[] }) => {
    if (n.text) out.push(n.text)
    n.children?.forEach((c) => walk(c as never))
  }
  const root = (data as SerializedEditorState | undefined)?.root
  if (root) walk(root as never)
  const text = out.join(' ').replace(/\s+/g, ' ').trim()
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}
