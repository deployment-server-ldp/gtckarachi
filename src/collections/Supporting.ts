import type { CollectionConfig } from 'payload'

import { adminsOnly, anyone, editorsAndAbove, isStaff } from '../access/roles'
import { revalidateHooks } from '../hooks/revalidate'

/** Reusable FAQ entries, attached to services, countries and pages. */
export const FAQs: CollectionConfig = {
  slug: 'faqs',
  labels: { singular: 'FAQ', plural: 'FAQs' },
  admin: { useAsTitle: 'question', defaultColumns: ['question', 'topic', 'updatedAt'], group: 'Content' },
  access: { read: anyone, create: editorsAndAbove, update: editorsAndAbove, delete: editorsAndAbove },
  hooks: revalidateHooks,
  fields: [
    { name: 'question', type: 'text', required: true },
    {
      name: 'answer',
      type: 'textarea',
      required: true,
      admin: { description: 'Lead with a direct, factual answer in the first sentence.' },
    },
    {
      name: 'topic',
      type: 'select',
      options: ['general', 'private-label', 'oem', 'contract', 'packaging', 'export'],
      defaultValue: 'general',
    },
  ],
}

/**
 * Company statistics. Nothing is shown on the website until an Administrator
 * marks the figure as verified AND approved.
 */
export const Statistics: CollectionConfig = {
  slug: 'statistics',
  labels: { singular: 'Company Statistic', plural: 'Company Statistics' },
  admin: {
    useAsTitle: 'label',
    defaultColumns: ['label', 'value', 'suffix', 'status', 'placement'],
    group: 'Content',
    description:
      'Statistics stay hidden on the website until their status is “Approved”. Only an Administrator can approve.',
  },
  defaultSort: 'order',
  access: {
    read: ({ req }) => (isStaff(req.user) ? true : { status: { equals: 'approved' } }),
    create: editorsAndAbove,
    update: editorsAndAbove,
    delete: adminsOnly,
  },
  hooks: revalidateHooks,
  fields: [
    { name: 'label', type: 'text', required: true },
    {
      type: 'row',
      fields: [
        { name: 'prefix', type: 'text', admin: { width: '20%' } },
        { name: 'value', type: 'number', required: true, admin: { width: '40%' } },
        { name: 'suffix', type: 'text', admin: { width: '20%', description: 'e.g. %, +' } },
      ],
    },
    { name: 'description', type: 'textarea' },
    {
      name: 'placement',
      type: 'select',
      hasMany: true,
      defaultValue: ['experience'],
      options: [
        { label: 'Homepage — Capabilities', value: 'capabilities' },
        { label: 'Homepage — Company Experience', value: 'experience' },
        { label: 'About Us page', value: 'about' },
      ],
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'unverified',
      options: [
        { label: 'Unverified draft (hidden)', value: 'unverified' },
        { label: 'Verified, awaiting approval (hidden)', value: 'verified' },
        { label: 'Approved for publication (visible)', value: 'approved' },
      ],
      access: {
        update: ({ req, data }) => {
          const role = (req.user as { role?: string } | null)?.role
          if (role === 'super-admin' || role === 'admin') return true
          return data?.status !== 'approved'
        },
      },
      admin: { position: 'sidebar' },
    },
    { name: 'source', type: 'textarea', admin: { position: 'sidebar', description: 'Internal note: how this figure was verified.' } },
    { name: 'order', type: 'number', defaultValue: 10, admin: { position: 'sidebar' } },
  ],
}

/** Client testimonials. Hidden on the website unless at least one is approved. */
export const Testimonials: CollectionConfig = {
  slug: 'testimonials',
  admin: {
    useAsTitle: 'author',
    group: 'Content',
    description:
      'The testimonials section is disabled on the website until an approved testimonial (with the client’s written permission) exists.',
  },
  access: {
    read: ({ req }) => (isStaff(req.user) ? true : { approved: { equals: true } }),
    create: editorsAndAbove,
    update: editorsAndAbove,
    delete: adminsOnly,
  },
  hooks: revalidateHooks,
  fields: [
    { name: 'quote', type: 'textarea', required: true },
    { name: 'author', type: 'text', required: true },
    { name: 'role', type: 'text' },
    { name: 'company', type: 'text' },
    {
      name: 'approved',
      label: 'Approved for publication (client permission on file)',
      type: 'checkbox',
      defaultValue: false,
      access: { update: ({ req }) => ['super-admin', 'admin'].includes((req.user as { role?: string } | null)?.role ?? '') },
      admin: { position: 'sidebar' },
    },
  ],
}

/** Business inquiries submitted from the contact form. */
export const Inquiries: CollectionConfig = {
  slug: 'inquiries',
  labels: { singular: 'Business Inquiry', plural: 'Business Inquiries' },
  admin: {
    useAsTitle: 'companyName',
    defaultColumns: ['companyName', 'fullName', 'country', 'inquiryType', 'status', 'createdAt'],
    group: 'Administration',
  },
  defaultSort: '-createdAt',
  access: {
    // Created only by the server-side form handler (which bypasses access); never via the public API.
    create: () => false,
    read: adminsOnly,
    update: adminsOnly,
    delete: adminsOnly,
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'fullName', type: 'text', required: true, admin: { width: '50%' } },
        { name: 'companyName', type: 'text', required: true, admin: { width: '50%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'email', type: 'email', required: true, admin: { width: '50%' } },
        { name: 'country', type: 'text', required: true, admin: { width: '50%' } },
      ],
    },
    { name: 'inquiryType', type: 'text', required: true },
    { name: 'message', type: 'textarea', required: true },
    { name: 'sourcePage', type: 'text', admin: { readOnly: true } },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'new',
      options: [
        { label: 'New', value: 'new' },
        { label: 'In progress', value: 'in-progress' },
        { label: 'Closed', value: 'closed' },
        { label: 'Spam', value: 'spam' },
      ],
      admin: { position: 'sidebar' },
    },
    { name: 'internalNotes', type: 'textarea', admin: { position: 'sidebar' } },
  ],
}
