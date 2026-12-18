import {
  BlocksFeature,
  EXPERIMENTAL_TableFeature,
  FixedToolbarFeature,
  HeadingFeature,
  HorizontalRuleFeature,
  InlineToolbarFeature,
  LinkFeature,
  UploadFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'

import { richTextBlocks } from '../blocks/richTextBlocks'
import { linkableCollections } from './link'

/** Full publishing editor: H1–H6, lists, quotes, tables, images with captions, links, embeds, callouts, FAQs. */
export const fullEditor = lexicalEditor({
  features: ({ defaultFeatures }) => [
    ...defaultFeatures.filter((f) => !['heading', 'link', 'upload'].includes(f.key)),
    HeadingFeature({ enabledHeadingSizes: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] }),
    LinkFeature({
      enabledCollections: [...linkableCollections],
      fields: ({ defaultFields }) => [
        ...defaultFields,
        {
          name: 'rel',
          label: 'Rel attribute',
          type: 'select',
          hasMany: true,
          options: ['noopener', 'noreferrer', 'nofollow', 'sponsored'],
        },
      ],
    }),
    UploadFeature({
      collections: {
        media: {
          fields: [
            { name: 'caption', type: 'text' },
            {
              name: 'size',
              type: 'select',
              defaultValue: 'wide',
              options: ['normal', 'wide', 'full'],
            },
          ],
        },
      },
    }),
    EXPERIMENTAL_TableFeature(),
    HorizontalRuleFeature(),
    BlocksFeature({ blocks: richTextBlocks }),
    FixedToolbarFeature(),
    InlineToolbarFeature(),
  ],
})

/** Lighter editor for short structured sections. */
export const basicEditor = lexicalEditor({
  features: ({ defaultFeatures }) => [
    ...defaultFeatures.filter((f) => !['heading', 'link', 'upload', 'relationship'].includes(f.key)),
    HeadingFeature({ enabledHeadingSizes: ['h2', 'h3', 'h4'] }),
    LinkFeature({ enabledCollections: [...linkableCollections] }),
    FixedToolbarFeature(),
  ],
})
