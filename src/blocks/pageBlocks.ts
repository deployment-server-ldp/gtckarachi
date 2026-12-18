import type { Block } from 'payload'

import { fullEditor } from '../fields/richText'
import { linkField } from '../fields/link'

export const ContentBlock: Block = {
  slug: 'content',
  interfaceName: 'ContentBlock',
  fields: [
    { name: 'heading', type: 'text' },
    { name: 'body', type: 'richText', editor: fullEditor, required: true },
  ],
}

export const SplitBlock: Block = {
  slug: 'split',
  interfaceName: 'SplitBlock',
  labels: { singular: 'Text + image', plural: 'Text + image' },
  fields: [
    { name: 'eyebrow', type: 'text' },
    { name: 'heading', type: 'text', required: true },
    { name: 'body', type: 'textarea' },
    { name: 'image', type: 'upload', relationTo: 'media' },
    { name: 'imageSide', type: 'select', defaultValue: 'right', options: ['left', 'right'] },
  ],
}

export const CTABlock: Block = {
  slug: 'cta',
  interfaceName: 'CTABlock',
  labels: { singular: 'Call to action', plural: 'Calls to action' },
  fields: [
    { name: 'heading', type: 'text', required: true },
    { name: 'text', type: 'textarea' },
    linkField('primary', 'Primary button'),
  ],
}

export const FAQListBlock: Block = {
  slug: 'faqList',
  interfaceName: 'FAQListBlock',
  labels: { singular: 'FAQ list', plural: 'FAQ lists' },
  fields: [
    { name: 'heading', type: 'text', defaultValue: 'Frequently asked questions' },
    { name: 'faqs', type: 'relationship', relationTo: 'faqs', hasMany: true },
  ],
}

export const ServicesGridBlock: Block = {
  slug: 'servicesGrid',
  interfaceName: 'ServicesGridBlock',
  labels: { singular: 'Services grid', plural: 'Services grids' },
  fields: [{ name: 'heading', type: 'text' }],
}

export const ProductsGridBlock: Block = {
  slug: 'productsGrid',
  interfaceName: 'ProductsGridBlock',
  labels: { singular: 'Products grid', plural: 'Products grids' },
  fields: [
    { name: 'heading', type: 'text' },
    { name: 'limit', type: 'number', defaultValue: 10, min: 1, max: 50 },
  ],
}

export const pageBlocks = [
  ContentBlock,
  SplitBlock,
  CTABlock,
  FAQListBlock,
  ServicesGridBlock,
  ProductsGridBlock,
]
