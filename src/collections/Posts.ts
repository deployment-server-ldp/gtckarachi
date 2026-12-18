import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'

import { editorsOrOwnPosts, hasRole, isEditor, publishedOrStaff, staff } from '../access/roles'
import { fullEditor } from '../fields/richText'
import { seoField } from '../fields/seo'
import { slugField } from '../fields/slug'
import { revalidateHooks } from '../hooks/revalidate'
import { draftVersions, previewFor } from './shared'

export const Posts: CollectionConfig = {
  slug: 'posts',
  labels: { singular: 'Blog Post', plural: 'Blog Posts' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'categories', 'authors', '_status', 'publishedAt'],
    group: 'Blog',
    preview: previewFor('posts'),
    listSearchableFields: ['title', 'slug', 'excerpt'],
  },
  defaultSort: '-publishedAt',
  access: {
    read: publishedOrStaff,
    create: staff,
    update: editorsOrOwnPosts,
    delete: editorsOrOwnPosts,
    readVersions: staff,
  },
  versions: draftVersions,
  hooks: {
    ...revalidateHooks,
    beforeChange: [
      ({ req, data, operation }) => {
        // Authors write drafts; an Editor or above publishes.
        if (hasRole(req.user, 'author') && data._status === 'published') {
          throw new APIError('Authors can save drafts. Ask an Editor to publish this article.', 403)
        }
        if (operation === 'create' && req.user && (!data.authors || data.authors.length === 0)) {
          data.authors = [req.user.id]
        }
        if (data._status === 'published' && !data.publishedAt) {
          data.publishedAt = new Date().toISOString()
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Article',
          fields: [
            {
              name: 'excerpt',
              type: 'textarea',
              required: true,
              maxLength: 320,
              admin: { description: 'One or two sentences — shown on cards and used as the default meta description.' },
            },
            { name: 'featuredImage', type: 'upload', relationTo: 'media' },
            { name: 'content', type: 'richText', editor: fullEditor, required: true },
          ],
        },
        {
          label: 'Gallery',
          fields: [
            {
              name: 'gallery',
              type: 'array',
              fields: [
                { name: 'image', type: 'upload', relationTo: 'media', required: true },
                { name: 'caption', type: 'text' },
              ],
            },
          ],
        },
        {
          label: 'Internal Links',
          fields: [
            {
              name: 'relatedPosts',
              type: 'relationship',
              relationTo: 'posts',
              hasMany: true,
              filterOptions: ({ id }) => ({ id: { not_equals: id } }),
              admin: { description: 'Leave empty to suggest posts from the same category automatically.' },
            },
            {
              name: 'relatedServices',
              type: 'relationship',
              relationTo: 'services',
              hasMany: true,
              admin: { description: 'Service pages linked at the end of the article.' },
            },
          ],
        },
        {
          label: 'SEO',
          fields: [
            seoField,
            {
              name: 'schemaType',
              label: 'Structured data type',
              type: 'select',
              defaultValue: 'BlogPosting',
              options: [
                { label: 'BlogPosting (default)', value: 'BlogPosting' },
                { label: 'Article', value: 'Article' },
                { label: 'NewsArticle', value: 'NewsArticle' },
                { label: 'None', value: 'none' },
              ],
            },
          ],
        },
      ],
    },
    slugField(),
    {
      name: 'publishedAt',
      label: 'Publication date',
      type: 'date',
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayAndTime' },
        description: 'To publish in the future, use “Schedule Publish” from the Publish button menu.',
      },
    },
    {
      name: 'authors',
      type: 'relationship',
      relationTo: 'users',
      hasMany: true,
      admin: { position: 'sidebar' },
      access: {
        update: ({ req }) => isEditor(req.user),
      },
    },
    { name: 'categories', type: 'relationship', relationTo: 'categories', hasMany: true, admin: { position: 'sidebar' } },
    { name: 'tags', type: 'relationship', relationTo: 'tags', hasMany: true, admin: { position: 'sidebar' } },
    {
      name: 'featured',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar', description: 'Pin to the top of the blog.' },
    },
  ],
}
