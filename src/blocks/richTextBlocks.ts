import type { Block } from 'payload'

/** Blocks available inside the rich-text editor (blog posts, pages, long-form fields). */
export const CalloutBlock: Block = {
  slug: 'callout',
  interfaceName: 'CalloutBlock',
  labels: { singular: 'Callout', plural: 'Callouts' },
  fields: [
    {
      name: 'tone',
      type: 'select',
      defaultValue: 'info',
      options: [
        { label: 'Information', value: 'info' },
        { label: 'Key point (red accent)', value: 'accent' },
        { label: 'Note (neutral)', value: 'note' },
      ],
    },
    { name: 'title', type: 'text' },
    { name: 'body', type: 'textarea', required: true },
  ],
}

export const FAQBlock: Block = {
  slug: 'faq',
  interfaceName: 'FAQBlock',
  labels: { singular: 'FAQ block', plural: 'FAQ blocks' },
  fields: [
    { name: 'heading', type: 'text', defaultValue: 'Frequently asked questions' },
    {
      name: 'items',
      type: 'array',
      minRows: 1,
      fields: [
        { name: 'question', type: 'text', required: true },
        { name: 'answer', type: 'textarea', required: true },
      ],
    },
  ],
}

export const VideoEmbedBlock: Block = {
  slug: 'videoEmbed',
  interfaceName: 'VideoEmbedBlock',
  labels: { singular: 'Embedded video', plural: 'Embedded videos' },
  fields: [
    {
      name: 'url',
      label: 'YouTube or Vimeo URL',
      type: 'text',
      required: true,
      validate: (value: unknown) =>
        typeof value === 'string' &&
        /^(https:\/\/)(www\.)?(youtube\.com|youtu\.be|vimeo\.com|player\.vimeo\.com)\//.test(value)
          ? true
          : 'Only https YouTube or Vimeo links are supported.',
    },
    { name: 'title', type: 'text', required: true, admin: { description: 'Used for accessibility.' } },
    { name: 'caption', type: 'text' },
  ],
}

export const richTextBlocks = [CalloutBlock, FAQBlock, VideoEmbedBlock]
