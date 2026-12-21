import type { GlobalConfig } from 'payload'

import { adminsOnly, anyone } from '../access/roles'
import { revalidateGlobal } from '../hooks/revalidate'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Website Settings',
  admin: { group: 'Settings' },
  access: { read: anyone, update: adminsOnly },
  hooks: { afterChange: [revalidateGlobal] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Brand',
          fields: [
            { name: 'siteName', type: 'text', required: true, defaultValue: 'General Tobacco Karachi' },
            {
              name: 'logo',
              type: 'upload',
              relationTo: 'media',
              admin: { description: 'Upload the official logo (PNG/WebP). It is displayed unaltered. A text wordmark is used until uploaded.' },
            },
            { name: 'logoOnDark', label: 'Logo for dark backgrounds (optional)', type: 'upload', relationTo: 'media' },
            { name: 'favicon', type: 'upload', relationTo: 'media', admin: { description: 'Square PNG, at least 512×512.' } },
          ],
        },
        {
          label: 'Experience',
          description: 'Cinematic effects. Each one switches off automatically for visitors who prefer reduced motion, and on low-power devices where noted.',
          fields: [
            {
              name: 'experience',
              type: 'group',
              label: false,
              fields: [
                {
                  name: 'webgl',
                  label: '3D scenes (hero packs, product viewer, export globe)',
                  type: 'checkbox',
                  defaultValue: true,
                  admin: { description: 'Desktop and capable devices only. Falls back to images when WebGL is unavailable.' },
                },
                { name: 'smoothScroll', label: 'Smooth inertial scrolling (desktop)', type: 'checkbox', defaultValue: true },
                { name: 'customCursor', label: 'Custom cursor (mouse users only)', type: 'checkbox', defaultValue: true },
                {
                  name: 'intro',
                  label: 'Intro animation (once per visit)',
                  type: 'checkbox',
                  defaultValue: true,
                },
                {
                  name: 'introTagline',
                  type: 'text',
                  defaultValue: 'Manufacturing · Private Label · Export',
                  admin: { condition: (_, s) => Boolean(s?.intro) },
                },
              ],
            },
          ],
        },
        {
          label: 'Company',
          description: 'Used across the website and in structured data. Enter verified details only.',
          fields: [
            { name: 'legalName', type: 'text', defaultValue: 'General Tobacco Karachi' },
            { name: 'shortDescription', type: 'textarea' },
            { name: 'foundingYear', type: 'text', admin: { description: 'Leave blank until confirmed.' } },
            {
              name: 'address',
              type: 'group',
              fields: [
                { name: 'street', type: 'text' },
                { name: 'city', type: 'text', defaultValue: 'Karachi' },
                { name: 'region', type: 'text', defaultValue: 'Sindh' },
                { name: 'postalCode', type: 'text' },
                { name: 'country', type: 'text', defaultValue: 'Pakistan' },
              ],
            },
            { name: 'mapEmbedUrl', label: 'Google Maps embed URL (optional)', type: 'text' },
          ],
        },
        {
          label: 'Contact & WhatsApp',
          fields: [
            {
              name: 'whatsappUrl',
              label: 'WhatsApp link',
              type: 'text',
              required: true,
              defaultValue: 'https://wa.me/923011111184',
              validate: (v: unknown) =>
                typeof v === 'string' && /^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(v) ? true : 'Use a https://wa.me/ link.',
            },
            { name: 'whatsappPrefill', label: 'Default WhatsApp message (optional)', type: 'text' },
            { name: 'phone', type: 'text' },
            { name: 'email', type: 'email' },
            {
              name: 'notificationEmail',
              label: 'Send new inquiry notifications to',
              type: 'email',
              admin: { description: 'Requires SMTP settings in the server environment.' },
            },
            { name: 'businessHours', type: 'text' },
          ],
        },
        {
          label: 'Social',
          fields: [
            {
              name: 'social',
              type: 'array',
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'platform',
                      type: 'select',
                      required: true,
                      options: ['linkedin', 'facebook', 'instagram', 'x', 'youtube'],
                      admin: { width: '30%' },
                    },
                    { name: 'url', type: 'text', required: true, admin: { width: '70%' } },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Global CTA',
          fields: [
            { name: 'ctaLabel', type: 'text', defaultValue: 'Discuss Your Manufacturing Requirements' },
            { name: 'ctaShortLabel', type: 'text', defaultValue: 'Contact Our Team' },
            { name: 'ctaHeading', type: 'text', defaultValue: 'Looking for a Manufacturing Partner in Pakistan?' },
            {
              name: 'ctaText',
              type: 'textarea',
              defaultValue: 'Connect with our team to discuss your business requirements and manufacturing specifications.',
            },
          ],
        },
        {
          label: 'Default SEO',
          fields: [
            { name: 'titleTemplate', type: 'text', defaultValue: '%s | General Tobacco Karachi', admin: { description: '%s is replaced with the page title.' } },
            {
              name: 'defaultTitle',
              type: 'text',
              defaultValue: 'Cigarette Manufacturing in Pakistan for Global B2B Partners | General Tobacco Karachi',
            },
            {
              name: 'defaultDescription',
              type: 'textarea',
              defaultValue:
                'General Tobacco Karachi is a Pakistan-based cigarette manufacturer offering private label, OEM and contract manufacturing and custom packaging for international B2B partners.',
            },
            { name: 'defaultOgImage', type: 'upload', relationTo: 'media' },
            { name: 'twitterHandle', type: 'text' },
            {
              name: 'discourageIndexing',
              label: 'Discourage search engines from indexing the whole site',
              type: 'checkbox',
              defaultValue: false,
              admin: { description: 'Use on staging. Adds noindex and blocks crawling in robots.txt.' },
            },
            {
              name: 'faqSchema',
              label: 'Output FAQPage structured data',
              type: 'checkbox',
              defaultValue: false,
              admin: {
                description:
                  'Google currently limits FAQ rich results to authoritative government and health sites. FAQs remain visible on pages either way.',
              },
            },
          ],
        },
        {
          label: 'Tracking & Verification',
          fields: [
            { name: 'gaMeasurementId', label: 'Google Analytics 4 ID', type: 'text', admin: { description: 'e.g. G-XXXXXXX' } },
            { name: 'gtmId', label: 'Google Tag Manager ID', type: 'text', admin: { description: 'e.g. GTM-XXXXXXX' } },
            { name: 'googleVerification', label: 'Google Search Console verification code', type: 'text' },
            { name: 'bingVerification', label: 'Bing Webmaster verification code', type: 'text' },
          ],
        },
      ],
    },
  ],
}
