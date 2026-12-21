/**
 * Seeds the CMS with the site structure and clearly-marked starter content.
 *   npm run seed            → creates content only where it does not exist yet (safe to re-run)
 *   SEED_RESET=true npm run seed → wipes seeded collections first (development only)
 *   SEED_IF_EMPTY=true npm run seed → runs only when the database has no content yet (used by the Vercel build)
 *
 * Content principles: no invented certifications, capacities, customers, export destinations,
 * regulatory claims or product specifications. Unverified statistics are stored as hidden drafts.
 */
import 'dotenv/config'

import { convertMarkdownToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import type { Payload } from 'payload'
import { getPayload } from 'payload'
import pg from 'pg'

import { fullEditor } from '../fields/richText'

const ctx = { skipRevalidate: true }

/**
 * A database that is managed by migrations (e.g. production or Vercel) must never be schema-pushed:
 * Payload would then flag it as a dev database and block the next deployment's migrations.
 * So the seed only allows dev push on a database that has no applied migrations.
 */
async function guardSchemaPush() {
  if (process.env.PAYLOAD_DB_PUSH === 'false' || process.env.NODE_ENV === 'production') return
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL })
  try {
    await client.connect()
    const res = await client.query<{ n: number }>('select count(*)::int as n from payload_migrations where batch > 0')
    if (res.rows[0]?.n > 0) {
      process.env.PAYLOAD_DB_PUSH = 'false'
      console.log('Database is managed by migrations: schema push disabled for this seed run.')
    }
  } catch {
    /* no migrations table yet: a fresh development database */
  } finally {
    await client.end().catch(() => {})
  }
}

async function main() {
  await guardSchemaPush()
  // Imported after the guard, because the config reads PAYLOAD_DB_PUSH when it loads.
  const { default: config } = await import('../payload.config')
  const payload = await getPayload({ config })

  // SEED_IF_EMPTY=true (used by the Vercel build): seed only a brand-new, empty database, never one with content.
  if (process.env.SEED_IF_EMPTY === 'true') {
    const [services, home] = await Promise.all([
      payload.count({ collection: 'services' }),
      payload.findGlobal({ slug: 'homepage', depth: 0 }).catch(() => null),
    ])
    if (services.totalDocs > 0 || home?.heroHeading) {
      payload.logger.info('Database already has content: starter seed skipped.')
      process.exit(0)
    }
    payload.logger.info('Empty database: adding starter content.')
  }
  const editorConfig = await editorConfigFactory.fromEditor({ config: payload.config, editor: fullEditor })
  const md = (markdown: string) => convertMarkdownToLexical({ editorConfig, markdown: markdown.trim() })

  if (process.env.SEED_RESET === 'true') {
    if (process.env.NODE_ENV === 'production') throw new Error('SEED_RESET is not allowed in production')
    for (const collection of ['posts', 'categories', 'tags', 'products', 'brands', 'services', 'countries', 'continents', 'faqs', 'statistics', 'pages'] as const) {
      await payload.delete({ collection, where: { id: { exists: true } }, context: ctx })
    }
    payload.logger.info('Reset seeded collections')
  }

  /* ── Admin user ─────────────────────────────────────────── */
  const users = await payload.count({ collection: 'users' })
  let adminId: number | string | undefined
  if (users.totalDocs === 0 && process.env.SEED_ADMIN_EMAIL && process.env.SEED_ADMIN_PASSWORD) {
    const u = await payload.create({
      collection: 'users',
      data: { email: process.env.SEED_ADMIN_EMAIL, password: process.env.SEED_ADMIN_PASSWORD, name: 'Site Administrator', role: 'super-admin' },
    })
    adminId = u.id
    payload.logger.info(`Created Super Admin ${u.email}`)
  } else {
    adminId = (await payload.find({ collection: 'users', limit: 1, depth: 0 })).docs[0]?.id
  }

  const upsert = async <T extends Record<string, unknown>>(
    collection: Parameters<Payload['create']>[0]['collection'],
    slug: string,
    data: T,
    status: 'published' | 'draft' = 'published',
  ) => {
    const existing = await payload.find({ collection, where: { slug: { equals: slug } }, limit: 1, depth: 0, draft: true })
    if (existing.docs[0]) return existing.docs[0] as { id: number | string }
    const draftable = !['categories', 'tags'].includes(collection as string)
    return (await payload.create({
      collection,
      data: { slug, ...data, ...(draftable ? { _status: status } : {}) } as never,
      draft: status === 'draft',
      context: ctx,
    })) as { id: number | string }
  }

  /* ── FAQs ───────────────────────────────────────────────── */
  const faq = async (question: string, answer: string, topic: string) => {
    const ex = await payload.find({ collection: 'faqs', where: { question: { equals: question } }, limit: 1 })
    if (ex.docs[0]) return ex.docs[0].id
    return (await payload.create({ collection: 'faqs', data: { question, answer, topic: topic as 'general' }, context: ctx })).id
  }
  const faqPL = [
    await faq('What is private label cigarette manufacturing?', 'Private label cigarette manufacturing is a B2B arrangement in which a manufacturer produces cigarettes that are sold under the client’s own brand name and packaging. The client owns the brand; the manufacturer handles production.', 'private-label'),
    await faq('Who is private label manufacturing suitable for?', 'It is typically used by licensed distributors, importers and brand owners who want to offer products under their own brand without operating a manufacturing facility.', 'private-label'),
    await faq('How do I start a private label project?', 'Start by sending a business inquiry describing your brand, target markets and packaging requirements. Our team will discuss specifications, documentation and next steps with you.', 'private-label'),
  ]
  const faqOEM = [
    await faq('What does OEM mean in cigarette manufacturing?', 'OEM (Original Equipment Manufacturer) manufacturing means producing cigarettes to a client’s specifications and brand requirements. The client defines the product; the manufacturer produces it.', 'oem'),
    await faq('How is OEM different from private label?', 'Private label usually focuses on placing a client’s brand on a manufactured product, while OEM manufacturing typically involves producing to more detailed client-defined specifications.', 'oem'),
  ]
  const faqContract = [
    await faq('What is contract cigarette manufacturing?', 'Contract manufacturing is an agreement in which a brand owner outsources production to a manufacturer under agreed terms covering specifications, quantities, quality checks and delivery coordination.', 'contract'),
    await faq('What information is needed to discuss a contract manufacturing project?', 'Useful starting information includes your company details, product requirements, packaging format, target markets and expected timelines. Share these through the business inquiry form or WhatsApp.', 'contract'),
  ]
  const faqPack = [
    await faq('What does custom cigarette packaging include?', 'Custom packaging covers the design implementation and production of packs and cartons to a client’s brand requirements, including formats, finishes and market-specific labelling requirements.', 'packaging'),
    await faq('Can packaging be adapted for different export markets?', 'Packaging requirements such as health warnings and labelling differ between countries. Requirements for each destination market should be confirmed with the client and relevant authorities before production.', 'packaging'),
  ]

  /* ── Services ───────────────────────────────────────────── */
  const services = [
    {
      slug: 'private-label-cigarette-manufacturer',
      title: 'Private Label Cigarette Manufacturer',
      shortTitle: 'Private Label Manufacturing',
      order: 1,
      designVariant: 'split',
      excerpt: 'Manufacturing for brand owners and distributors who want cigarettes produced under their own brand and packaging.',
      heroEyebrow: 'Private Label Manufacturing',
      heroHeading: 'Private Label Cigarette Manufacturing in Pakistan',
      heroIntro: 'Bring your own brand to market with a Pakistan-based manufacturing partner that handles production while you focus on your brand and distribution.',
      answerSummary: 'Private label cigarette manufacturing means General Tobacco Karachi produces cigarettes that are sold under your brand name and packaging. You own the brand; we manage the manufacturing process.',
      introHeading: 'What is private label cigarette manufacturing?',
      intro: md(`Private label manufacturing allows licensed B2B businesses to offer cigarettes under their own brand without investing in a production facility.\n\nWorking with General Tobacco Karachi, you define your brand positioning and packaging, and we coordinate the manufacturing process from our facility in Karachi, Pakistan.`),
      overviewHeading: 'How private label partnerships are structured',
      overview: [
        { title: 'Your brand, your packaging', description: 'Products are produced under your brand identity using artwork and packaging you approve.' },
        { title: 'Specification discussion', description: 'We review your product requirements and confirm what can be produced before work begins.' },
        { title: 'Production coordination', description: 'Manufacturing is planned and scheduled around agreed requirements and timelines.' },
        { title: 'Documentation support', description: 'We coordinate the documentation needed for B2B and export shipments with your team.' },
      ],
      capabilitiesHeading: 'Private label capabilities',
      capabilitiesIntro: 'An overview of what a private label engagement can include. Exact capabilities are confirmed during requirement discussion.',
      capabilities: [
        { title: 'Brand implementation', description: 'Applying your approved artwork across packs and cartons.' },
        { title: 'Pack format options', description: 'Discussion of available pack formats for your product.' },
        { title: 'Market-specific packaging', description: 'Packaging prepared to the labelling requirements you confirm for each destination market.' },
      ],
      processHeading: 'From inquiry to delivery',
      process: [
        { title: 'Business inquiry', description: 'Share your brand, markets and requirements.' },
        { title: 'Requirement discussion', description: 'We confirm specifications, packaging and documentation needs.' },
        { title: 'Artwork approval', description: 'Your packaging artwork is finalised and approved.' },
        { title: 'Production & delivery', description: 'Manufacturing, quality checks and delivery coordination.' },
      ],
      packagingHeading: 'Packaging built around your brand',
      packaging: md(`Your packaging is the face of your brand. We work from your approved artwork and confirm pack formats, finishes and labelling requirements before production.`),
      qualityHeading: 'Quality throughout production',
      quality: md(`Quality checks are part of each production stage. Specific quality procedures and documentation are discussed with each client during the requirement stage.`),
      faqs: faqPL,
      ctaHeading: 'Launch your private label brand',
      ctaText: 'Tell us about your brand and target markets to start the conversation.',
    },
    {
      slug: 'oem-cigarette-manufacturer',
      title: 'OEM Cigarette Manufacturer',
      shortTitle: 'OEM Manufacturing',
      order: 2,
      designVariant: 'immersive',
      excerpt: 'Manufacturing to client-defined specifications for brands that need a dependable production partner.',
      heroEyebrow: 'OEM Manufacturing',
      heroHeading: 'OEM Cigarette Manufacturing to Your Specifications',
      heroIntro: 'Production built around the specifications you define — coordinated from our manufacturing operations in Karachi, Pakistan.',
      answerSummary: 'OEM cigarette manufacturing means producing cigarettes to the specifications defined by the client. General Tobacco Karachi works with B2B partners to manufacture products to agreed requirements.',
      introHeading: 'What is OEM cigarette manufacturing?',
      intro: md(`In an OEM arrangement, the client defines the product and General Tobacco Karachi manufactures it. This model suits established brands and distributors that already know exactly what they need produced.`),
      overviewHeading: 'What an OEM partnership involves',
      overview: [
        { title: 'Client-defined specifications', description: 'You provide the product and packaging specifications to be produced.' },
        { title: 'Feasibility review', description: 'We review the specifications and confirm production feasibility.' },
        { title: 'Agreed production terms', description: 'Quantities, timelines and responsibilities are agreed before manufacturing.' },
      ],
      capabilitiesHeading: 'OEM manufacturing capabilities',
      capabilitiesIntro: 'Capabilities are confirmed per project after reviewing your specifications.',
      capabilities: [
        { title: 'Specification matching', description: 'Production aligned to the specification documents you provide.' },
        { title: 'Packaging to brief', description: 'Packs and cartons produced to your packaging brief.' },
        { title: 'Production planning', description: 'Scheduling coordinated with your order timelines.' },
      ],
      processHeading: 'The OEM process',
      process: [
        { title: 'Specification brief', description: 'Share your product and packaging specifications.' },
        { title: 'Technical review', description: 'We review feasibility and confirm details.' },
        { title: 'Manufacturing planning', description: 'Production is scheduled to agreed timelines.' },
        { title: 'Quality checks', description: 'Checks applied throughout production.' },
        { title: 'Documentation & dispatch', description: 'Shipping documentation and delivery coordination.' },
      ],
      packagingHeading: 'Packaging to your brief',
      packaging: md(`OEM projects follow the packaging brief supplied by the client. Pack format, artwork and labelling requirements are confirmed before production.`),
      qualityHeading: 'Quality management',
      quality: md(`Production includes quality checks at defined stages. Quality requirements specific to your project are agreed during the specification review.`),
      faqs: faqOEM,
      ctaHeading: 'Share your OEM specifications',
      ctaText: 'Send us your requirements and our team will review them with you.',
    },
    {
      slug: 'contract-cigarette-manufacturer',
      title: 'Contract Cigarette Manufacturer',
      shortTitle: 'Contract Manufacturing',
      order: 3,
      designVariant: 'editorial',
      excerpt: 'Outsourced cigarette production under agreed terms for brand owners and licensed businesses.',
      heroEyebrow: 'Contract Manufacturing',
      heroHeading: 'Contract Cigarette Manufacturing for B2B Partners',
      heroIntro: 'Outsource production to a manufacturing partner in Pakistan under clearly agreed terms, specifications and timelines.',
      answerSummary: 'Contract cigarette manufacturing is an agreement in which a brand owner outsources cigarette production to General Tobacco Karachi under agreed terms covering specifications, quantities, quality and delivery.',
      introHeading: 'What is contract cigarette manufacturing?',
      intro: md(`Contract manufacturing lets brand owners separate brand ownership from production. Terms are defined in an agreement, and production is carried out at our facility in Karachi.`),
      overviewHeading: 'Contract manufacturing at a glance',
      overview: [
        { title: 'Defined agreement', description: 'Scope, specifications and responsibilities are set out before production starts.' },
        { title: 'Production capacity planning', description: 'Orders are scheduled within agreed timelines.' },
        { title: 'Ongoing coordination', description: 'A single point of contact for production and documentation updates.' },
      ],
      capabilitiesHeading: 'Contract manufacturing capabilities',
      capabilities: [
        { title: 'Recurring production runs', description: 'Repeat orders produced against agreed specifications.' },
        { title: 'Packaging coordination', description: 'Packaging production aligned to each order.' },
        { title: 'Export documentation', description: 'Coordination of documents required for B2B shipments.' },
      ],
      processHeading: 'How contract manufacturing works',
      process: [
        { title: 'Inquiry', description: 'Initial business discussion.' },
        { title: 'Agreement', description: 'Terms, specifications and responsibilities are agreed.' },
        { title: 'Production', description: 'Manufacturing to agreed specifications.' },
        { title: 'Delivery', description: 'Documentation and delivery coordination.' },
      ],
      packagingHeading: 'Packaging for every order',
      packaging: md(`Packaging is produced to the approved artwork and requirements for each order and destination market.`),
      qualityHeading: 'Consistent quality management',
      quality: md(`Agreed quality checks are applied throughout production so that each order meets the specifications set out in the agreement.`),
      faqs: faqContract,
      ctaHeading: 'Discuss a contract manufacturing agreement',
      ctaText: 'Share your requirements and expected volumes to begin the discussion.',
    },
    {
      slug: 'custom-packaging',
      title: 'Custom Packaging',
      shortTitle: 'Custom Packaging',
      order: 4,
      designVariant: 'material',
      excerpt: 'Pack and carton production built around your brand artwork and market requirements.',
      heroEyebrow: 'Custom Packaging',
      heroHeading: 'Custom Cigarette Packaging for Your Brand',
      heroIntro: 'Packaging that carries your brand with precision — produced from your approved artwork for the markets you serve.',
      answerSummary: 'Custom cigarette packaging is the production of packs and cartons to a client’s own brand artwork, formats and market labelling requirements. General Tobacco Karachi coordinates packaging alongside manufacturing.',
      introHeading: 'What is custom cigarette packaging?',
      intro: md(`Packaging is often the first point of contact between a brand and its customers. Custom packaging ensures your products are presented exactly as your brand requires, with the labelling each market demands.`),
      overviewHeading: 'Packaging services overview',
      overview: [
        { title: 'Artwork implementation', description: 'Your approved artwork applied to packs and cartons.' },
        { title: 'Format discussion', description: 'Available pack formats reviewed against your requirements.' },
        { title: 'Market labelling', description: 'Labelling prepared to the destination requirements you confirm.' },
      ],
      capabilitiesHeading: 'Packaging capabilities',
      capabilities: [
        { title: 'Packs and cartons', description: 'Packaging produced for retail packs and outer cartons.' },
        { title: 'Finishes', description: 'Finishing options discussed per project.' },
        { title: 'Artwork proofing', description: 'Proofs shared for approval before production.' },
      ],
      processHeading: 'Packaging workflow',
      process: [
        { title: 'Brief', description: 'Share your artwork and packaging requirements.' },
        { title: 'Proof', description: 'Review and approve proofs.' },
        { title: 'Production', description: 'Packaging produced alongside manufacturing.' },
      ],
      packagingHeading: 'Designed around your brand',
      packaging: md(`We work from your brand guidelines and approved files. Product artwork is reproduced as supplied — we do not alter your brand assets.`),
      qualityHeading: 'Print and finish quality',
      quality: md(`Proofs and checks are used to confirm that packaging matches the approved artwork before production runs.`),
      faqs: faqPack,
      ctaHeading: 'Start your packaging project',
      ctaText: 'Send us your packaging requirements and artwork details.',
    },
  ]
  const serviceIds: (number | string)[] = []
  for (const s of services) serviceIds.push((await upsert('services', s.slug, s)).id)

  /* ── Brands & products (placeholders) ───────────────────── */
  const brandIds: (number | string)[] = []
  for (const [i, n] of ['Series A', 'Series B', 'Series C', 'Series D', 'Series E'].entries()) {
    brandIds.push((await upsert('brands', n.toLowerCase().replace(' ', '-'), { name: n, order: i + 1, description: 'Placeholder brand series — replace with the real brand name and artwork.' })).id)
  }
  const accents = ['#C4161C', '#1F3A93', '#B8860B', '#2E7D4F', '#6B6B6B', '#8B1A1A', '#0F5E9C', '#A0522D', '#4B0082', '#2F4F4F']
  for (let i = 0; i < 10; i++) {
    const n = String(i + 1).padStart(2, '0')
    await upsert('products', `product-${n}`, {
      name: `Product ${n}`,
      brand: brandIds[Math.floor(i / 2)],
      accentColor: accents[i],
      excerpt: 'Placeholder product. Replace the name, image and description in the CMS when the official product information is supplied.',
      showInHero: i < 5,
      showInMenu: true,
    })
  }

  /* ── Continents & example draft countries ───────────────── */
  const continents = [
    ['Asia', 'asia', 'Information for B2B partners and businesses based in Asia.'],
    ['Europe', 'europe', 'Information for B2B partners and businesses based in Europe.'],
    ['Africa', 'africa', 'Information for B2B partners and businesses based in Africa.'],
    ['North America', 'north-america', 'Information for B2B partners and businesses based in North America.'],
    ['South America', 'south-america', 'Information for B2B partners and businesses based in South America.'],
    ['Oceania', 'oceania', 'Information for B2B partners and businesses based in Oceania.'],
    ['Antarctica', 'antarctica', 'Antarctica has no permanent commercial market. This page is included for completeness of the global regional structure.'],
  ] as const
  const continentIds: Record<string, number | string> = {}
  for (const [i, [name, slug, description]] of continents.entries()) {
    continentIds[slug] = (
      await upsert('continents', slug, {
        name,
        description,
        mapRegion: slug,
        order: i + 1,
        content: md(`General Tobacco Karachi works with licensed B2B partners internationally. Country-specific pages for ${name} are added as information is verified.\n\nImport rules, labelling and taxation for tobacco products differ by country. Requirements should always be confirmed with the relevant national authorities before any trade.`),
      })
    ).id
  }
  // Example country pages are created as DRAFTS (not public) to show the structure.
  for (const [name, slug, cont] of [
    ['Malaysia', 'malaysia', 'asia'],
    ['Indonesia', 'indonesia', 'asia'],
    ['Germany', 'germany', 'europe'],
  ] as const) {
    const ex = await payload.find({ collection: 'countries', where: { slug: { equals: slug } }, limit: 1, draft: true })
    if (!ex.docs[0]) {
      await payload.create({
        collection: 'countries',
        draft: true,
        context: ctx,
        data: {
          name,
          slug,
          continent: continentIds[cont] as number,
          excerpt: `B2B manufacturing information for businesses in ${name}. (Draft — complete and verify before publishing.)`,
          intro: md(`DRAFT — replace with a verified, country-specific introduction for ${name}.`),
          exportStatus: 'unstated',
          regulatoryVerified: false,
          _status: 'draft',
        },
      })
    }
  }

  /* ── Statistics (hidden until approved) ─────────────────── */
  for (const [i, [label, value]] of ([
    ['Production capacity utilization', 95],
    ['On-time order delivery rate', 98],
    ['Quality pass rate', 99],
    ['Export compliance success rate', 100],
  ] as const).entries()) {
    const ex = await payload.find({ collection: 'statistics', where: { label: { equals: label } }, limit: 1 })
    if (!ex.docs[0]) {
      await payload.create({
        collection: 'statistics',
        context: ctx,
        data: { label, value, suffix: '%', order: i + 1, placement: ['experience'], status: 'unverified', source: 'Draft figure from the previous website. Verify before approving.' },
      })
    }
  }

  /* ── Blog ───────────────────────────────────────────────── */
  const catInsights = (await upsert('categories', 'manufacturing-insights', { name: 'Manufacturing Insights', description: 'Explainers on cigarette manufacturing models for B2B partners.' })).id
  const catPackaging = (await upsert('categories', 'packaging', { name: 'Packaging', description: 'Articles on packaging for tobacco brands.' })).id
  const catTrade = (await upsert('categories', 'export-and-trade', { name: 'Export & Trade', description: 'General information on international B2B trade.' })).id
  const tagPL = (await upsert('tags', 'private-label', { name: 'Private Label' })).id
  const tagOEM = (await upsert('tags', 'oem', { name: 'OEM' })).id
  const tagB2B = (await upsert('tags', 'b2b', { name: 'B2B' })).id

  const day = (d: number) => new Date(Date.UTC(2026, 10, d, 9)).toISOString()
  const posts = [
    {
      slug: 'private-label-vs-oem-cigarette-manufacturing',
      title: 'Private Label vs OEM Cigarette Manufacturing: What Is the Difference?',
      excerpt: 'Private label and OEM are two common B2B manufacturing models. This guide explains how they differ and which questions to ask before choosing one.',
      categories: [catInsights],
      tags: [tagPL, tagOEM, tagB2B],
      relatedServices: [serviceIds[0], serviceIds[1]],
      publishedAt: day(20),
      content: md(`
Private label and OEM manufacturing both allow a business to sell cigarettes without operating its own factory. The difference lies in **who defines the product**.

## What is private label manufacturing?

In a private label arrangement, a manufacturer produces cigarettes that are sold under the client’s brand name and packaging. The client owns the brand and the relationship with its customers.

## What is OEM manufacturing?

In OEM (Original Equipment Manufacturer) manufacturing, the client provides detailed product specifications and the manufacturer produces to those specifications.

## Key differences

| Aspect | Private label | OEM |
| --- | --- | --- |
| Product definition | Developed in discussion with the manufacturer | Defined in detail by the client |
| Brand ownership | Client | Client |
| Typical client | Distributors, new brands | Established brands |

## Questions to ask before choosing

- Do you already have detailed product specifications?
- Which markets will you sell in, and what are their packaging rules?
- What documentation will your importers require?

> Whichever model you choose, confirm the regulatory requirements of each destination market with the relevant authorities.
`),
    },
    {
      slug: 'what-is-contract-cigarette-manufacturing',
      title: 'What Is Contract Cigarette Manufacturing?',
      excerpt: 'Contract manufacturing lets brand owners outsource production under agreed terms. Here is how the model works and what an agreement typically covers.',
      categories: [catInsights],
      tags: [tagB2B],
      relatedServices: [serviceIds[2]],
      publishedAt: day(12),
      content: md(`
Contract cigarette manufacturing is an agreement in which a brand owner outsources production to a manufacturer under defined terms.

## What does a contract manufacturing agreement cover?

Agreements typically set out:

1. Product and packaging specifications
2. Order quantities and scheduling
3. Quality checks and acceptance criteria
4. Documentation and delivery responsibilities

## Why brands use contract manufacturing

Contract manufacturing separates brand ownership from production, allowing a business to focus on distribution and brand building.

## Getting started

Prepare an overview of your brand, target markets and packaging requirements before your first discussion with a manufacturer.
`),
    },
    {
      slug: 'cigarette-packaging-considerations-for-export-markets',
      title: 'Cigarette Packaging Considerations for Export Markets',
      excerpt: 'Packaging requirements for tobacco products vary between countries. This overview lists the topics B2B buyers should confirm for each destination market.',
      categories: [catPackaging, catTrade],
      tags: [tagB2B],
      relatedServices: [serviceIds[3]],
      publishedAt: day(4),
      content: md(`
Packaging for tobacco products is regulated differently in every country. Before production, B2B buyers should confirm the requirements of each destination market.

## Topics to confirm for each market

- Health warning size, wording and placement
- Language requirements
- Tax stamps or markings
- Pack format and quantity rules
- Any restrictions on branding elements

## Why this matters

Packaging that does not meet destination requirements may be rejected at import. Requirements also change over time.

## Recommended approach

Confirm current requirements with the relevant national authorities and your importer, and share them with your manufacturer as part of the packaging brief.
`),
    },
  ]
  for (const p of posts) await upsert('posts', p.slug, { ...p, authors: adminId ? [adminId] : [], schemaType: 'BlogPosting' })

  /* ── Pages ──────────────────────────────────────────────── */
  await upsert('pages', 'privacy-policy', {
    title: 'Privacy Policy',
    heroIntro: 'How this website handles the information you share with us.',
    layout: [
      {
        blockType: 'content',
        body: md(`
_This policy is a starting template and must be reviewed by the company before launch._

## Information we collect

When you submit the business inquiry form we collect your full name, company name, business email, country, inquiry type and message. We do not ask for sensitive personal information.

## How we use it

We use this information only to respond to your inquiry and to manage our business relationship with you.

## Storage and access

Inquiries are stored in our content management system and are accessible only to authorised administrators.

## Contact

To ask about or request deletion of your information, contact us via the details on our Contact page.
`),
      },
    ],
  })
  await upsert('pages', 'terms-and-conditions', {
    title: 'Terms and Conditions',
    heroIntro: 'Terms of use for this website.',
    layout: [
      {
        blockType: 'content',
        body: md(`
_These terms are a starting template and must be reviewed by the company before launch._

## Business-to-business website

This website provides information about manufacturing services for licensed businesses. It does not offer products for sale to consumers.

## Information on this website

Information is provided for general business purposes and may change without notice. Regulatory requirements differ by country and should be confirmed with the relevant authorities.

## Intellectual property

Brand names, logos and product artwork shown on this website belong to their respective owners.
`),
      },
    ],
  })

  /* ── Globals ────────────────────────────────────────────── */
  await payload.updateGlobal({
    slug: 'site-settings',
    context: ctx,
    data: {
      siteName: 'General Tobacco Karachi',
      legalName: 'General Tobacco Karachi',
      shortDescription: 'A Pakistan-based cigarette manufacturer serving international B2B partners.',
      address: { city: 'Karachi', region: 'Sindh', country: 'Pakistan' },
      whatsappUrl: 'https://wa.me/923011111184',
      ctaLabel: 'Discuss Your Manufacturing Requirements',
      ctaShortLabel: 'Contact Our Team',
      ctaHeading: 'Looking for a Manufacturing Partner in Pakistan?',
      ctaText: 'Connect with our team to discuss your business requirements and manufacturing specifications.',
      titleTemplate: '%s | General Tobacco Karachi',
      defaultTitle: 'Cigarette Manufacturing in Pakistan for Global B2B Partners | General Tobacco Karachi',
      defaultDescription:
        'General Tobacco Karachi is a Pakistan-based cigarette manufacturer offering private label, OEM and contract manufacturing and custom packaging for international B2B partners.',
      faqSchema: false,
    },
  })

  const L = (label: string, url: string) => ({ link: { type: 'custom' as const, label, url } })
  await payload.updateGlobal({
    slug: 'header',
    context: ctx,
    data: {
      items: [
        { ...L('About Us', '/about-us/'), dropdown: 'none' },
        { ...L('Services', '/services/'), dropdown: 'services' },
        { ...L('Our Brands', '/our-brands/'), dropdown: 'brands' },
        { ...L('Global Export', '/global-exports/'), dropdown: 'exports' },
        { ...L('Blog', '/blog/'), dropdown: 'none' },
        { ...L('Contact Us', '/contact-us/'), dropdown: 'none' },
      ],
      showCta: true,
      megaMenuProductLimit: 10,
    },
  })
  await payload.updateGlobal({
    slug: 'footer',
    context: ctx,
    data: {
      tagline:
        'General Tobacco Karachi is a Pakistan-based cigarette manufacturing company serving international B2B clients with private label, OEM and contract manufacturing and custom packaging.',
      columns: [
        { heading: 'Company', source: 'custom', links: [L('About Us', '/about-us/'), L('Our Brands', '/our-brands/'), L('Blog', '/blog/'), L('Contact Us', '/contact-us/')] },
        { heading: 'Services', source: 'services' },
        { heading: 'Global Export', source: 'continents' },
      ],
      legalLinks: [L('Privacy Policy', '/privacy-policy/'), L('Terms and Conditions', '/terms-and-conditions/')],
      copyright: '© {year} General Tobacco Karachi. All rights reserved.',
      complianceNote: 'This website is intended for licensed business-to-business partners only.',
    },
  })

  await payload.updateGlobal({
    slug: 'homepage',
    context: ctx,
    data: {
      heroEyebrow: 'Karachi, Pakistan · B2B Manufacturing',
      heroHeading: 'Cigarette Manufacturing in Pakistan for Global B2B Partners',
      heroText: 'Manufacturing capabilities, private label solutions and custom packaging from our Pakistan facility.',
      heroPrimaryLabel: 'Discuss Your Manufacturing Requirements',
      heroSecondaryLabel: 'Explore Our Capabilities',
      marqueeItems: [
        { text: 'Private Label' },
        { text: 'OEM Manufacturing' },
        { text: 'Contract Manufacturing' },
        { text: 'Custom Packaging' },
      ],
      manifesto:
        'We manufacture for *brand owners, distributors and licensed businesses* — turning agreed specifications and approved artwork into *finished production*, with packaging and documentation coordinated from Karachi.',
      introEyebrow: 'Who we are',
      introHeading: 'Your Manufacturing Partner in Pakistan',
      introBody: md(`General Tobacco Karachi is a cigarette manufacturing company based in Karachi, Pakistan, working with international B2B clients.\n\nWe support brand owners, distributors and licensed businesses with private label, OEM and contract manufacturing, together with custom packaging and export documentation coordination.`),
      introPoints: [
        { title: 'Manufacturing operations', text: 'Production carried out at our facility in Karachi.' },
        { title: 'B2B partnerships', text: 'Working exclusively with licensed businesses.' },
        { title: 'Production capabilities', text: 'Manufacturing and packaging coordinated together.' },
        { title: 'International business', text: 'Supporting partners across international markets.' },
      ],
      servicesEyebrow: 'Manufacturing services',
      servicesHeading: 'Manufacturing models built for B2B partners',
      servicesIntro: 'Four ways to work with General Tobacco Karachi — from producing under your brand to complete packaging solutions.',
      capabilitiesEyebrow: 'Company capabilities',
      capabilitiesHeading: 'Manufacturing capabilities',
      capabilitiesIntro: 'An overview of the operational areas behind our B2B manufacturing services. Facility and machinery photography will be added as it becomes available.',
      capabilities: [
        { title: 'Manufacturing infrastructure', text: 'Production operations based at our facility in Karachi, Pakistan.' },
        { title: 'Production processes', text: 'Structured production planning from specification through to dispatch.' },
        { title: 'Packaging capabilities', text: 'Pack and carton production coordinated alongside manufacturing.' },
        { title: 'Quality control processes', text: 'Quality checks applied at defined stages of production.' },
        { title: 'Operational experience', text: 'Experience in cigarette manufacturing and production operations.' },
        { title: 'B2B manufacturing partnerships', text: 'Working relationships structured around each partner’s requirements.' },
      ],
      brandsEyebrow: 'Product portfolio',
      brandsHeading: 'Our Brands',
      brandsIntro: 'A selection of the cigarette brands and products in our portfolio.',
      brandsLimit: 10,
      whyEyebrow: 'Why General Tobacco Karachi',
      whyHeading: 'A dependable B2B manufacturing partner',
      whyIntro: 'What partners can expect when working with our team.',
      whyPillars: [
        { title: 'Manufacturing experience', text: 'A team with experience in cigarette manufacturing and production operations.' },
        { title: 'Production infrastructure', text: 'Manufacturing operations based in Karachi, Pakistan.' },
        { title: 'Quality management', text: 'Quality checks built into the production process.' },
        { title: 'Business-to-business focus', text: 'We work exclusively with licensed B2B partners.' },
        { title: 'Custom manufacturing', text: 'Private label, OEM and contract manufacturing models.' },
        { title: 'Export documentation support', text: 'Coordination of documentation for international B2B shipments.' },
      ],
      exportsEyebrow: 'Global export',
      exportsHeading: 'International business, organised by region',
      exportsIntro: 'Explore regional information for B2B partners. Country pages are added as information is verified.',
      processEyebrow: 'Manufacturing process',
      processHeading: 'From first inquiry to delivery',
      processIntro: 'A clear, structured process for every B2B partnership.',
      processSteps: [
        { title: 'Business Inquiry', text: 'Contact our team with your company details and requirements.' },
        { title: 'Requirement Discussion', text: 'We discuss your brand, markets, volumes and packaging needs.' },
        { title: 'Product Specifications', text: 'Product and packaging specifications are confirmed.' },
        { title: 'Manufacturing Planning', text: 'Production is scheduled around agreed timelines.' },
        { title: 'Quality Control', text: 'Quality checks are applied throughout production.' },
        { title: 'Packaging and Documentation', text: 'Packaging is completed and shipping documents are prepared.' },
        { title: 'Delivery Coordination', text: 'Dispatch is coordinated with you and your logistics partners.' },
      ],
      experienceEyebrow: 'Company experience',
      experienceHeading: 'Experience in cigarette manufacturing',
      experienceText: 'Since 1990, General Tobacco Karachi has developed experience in cigarette manufacturing and production operations.',
      blogEyebrow: 'Insights',
      blogHeading: 'Insights for B2B partners',
      blogCount: 3,
      ctaHeading: 'Looking for a Manufacturing Partner in Pakistan?',
      ctaText: 'Connect with our team to discuss your business requirements and manufacturing specifications.',
      ctaLabel: 'Contact Our Team',
    },
  })

  const sec = (eyebrow: string, heading: string, body: string, items?: { title: string; text: string }[]) => ({ eyebrow, heading, body: md(body), ...(items ? { items } : {}) })
  await payload.updateGlobal({
    slug: 'about-page',
    context: ctx,
    data: {
      heroEyebrow: 'About Us',
      heroHeading: 'A Pakistan-based cigarette manufacturer for international B2B partners',
      heroText: 'General Tobacco Karachi provides manufacturing, private label solutions and custom packaging from Karachi, Pakistan.',
      introduction: sec('Company introduction', 'Who we are', `General Tobacco Karachi is a cigarette manufacturing company based in Karachi, Pakistan. We work with international brand owners, distributors and licensed businesses.\n\nOur business model is B2B: we manufacture for partners — we do not sell directly to consumers.`),
      history: { ...sec('Our history', 'Our history', `Since 1990, General Tobacco Karachi has developed experience in cigarette manufacturing and production operations.\n\n_Verified milestones can be added in the CMS._`), milestones: [] },
      philosophy: sec('Manufacturing philosophy', 'Our manufacturing philosophy', `We believe good manufacturing partnerships are built on clear specifications, open communication and consistent production.`),
      capabilities: sec('Our capabilities', 'What we do', `Our capabilities span manufacturing, packaging and B2B export coordination.`, [
        { title: 'Private label manufacturing', text: 'Production under our partners’ brands.' },
        { title: 'OEM manufacturing', text: 'Manufacturing to client-defined specifications.' },
        { title: 'Contract manufacturing', text: 'Outsourced production under agreed terms.' },
        { title: 'Custom packaging', text: 'Packs and cartons produced to approved artwork.' },
        { title: 'Documentation', text: 'Coordination of B2B shipping documentation.' },
        { title: 'Partner support', text: 'A dedicated contact throughout each project.' },
      ]),
      quality: sec('Quality management', 'Quality management', `Quality checks are part of each stage of production. Details of our quality procedures are shared with partners during the requirement stage.`, [
        { title: 'Specification review', text: 'Requirements confirmed before production begins.' },
        { title: 'In-process checks', text: 'Checks applied during production.' },
      ]),
      principles: sec('Our principles', 'How we work', `The principles that guide our partnerships.`, [
        { title: 'Clarity', text: 'Clear specifications and agreements.' },
        { title: 'Consistency', text: 'Consistent production to agreed requirements.' },
        { title: 'Responsibility', text: 'Working only with licensed B2B partners.' },
        { title: 'Communication', text: 'Open, timely communication.' },
      ]),
      infrastructure: sec('Manufacturing infrastructure', 'Our facility', `Our manufacturing operations are based in Karachi, Pakistan. Facility and machinery photography will be published here.`),
      international: sec('International business approach', 'Working with international partners', `We support international B2B partners with manufacturing, packaging and documentation coordination. Requirements for each destination market are confirmed with partners before production.`, [
        { title: 'Market requirements first', text: 'Destination requirements are confirmed with partners before production.' },
        { title: 'Documentation coordination', text: 'Support with documents needed for B2B shipments.' },
      ]),
      ctaHeading: 'Discuss your manufacturing requirements',
      ctaText: 'Connect with our team to discuss your business requirements and manufacturing specifications.',
    },
  })

  await payload.updateGlobal({
    slug: 'landing-pages',
    context: ctx,
    data: {
      services: { eyebrow: 'Services', heading: 'Cigarette Manufacturing Services', intro: 'Private label, OEM and contract manufacturing and custom packaging for international B2B partners.' },
      brands: { eyebrow: 'Product portfolio', heading: 'Our Brands', intro: 'Explore the cigarette brands and products in the General Tobacco Karachi portfolio.' },
      exports: {
        eyebrow: 'International',
        heading: 'Global Export',
        intro: 'Regional information for international B2B partners, organised by continent and country.',
        disclaimer: 'Regions shown are for navigation. They do not indicate established customers or markets. Tobacco import rules differ by country — confirm requirements with the relevant authorities.',
      },
      blog: { eyebrow: 'Insights', heading: 'Insights & Resources', intro: 'Explainers and resources on cigarette manufacturing, packaging and international B2B trade.', postsPerPage: 9 },
      contact: {
        eyebrow: 'Contact',
        heading: 'Contact Our Team',
        intro: 'Tell us about your business and manufacturing requirements. Our team will respond by email.',
        inquiryTypes: [
          { label: 'Private Label Manufacturing' },
          { label: 'OEM Manufacturing' },
          { label: 'Contract Manufacturing' },
          { label: 'Custom Packaging' },
          { label: 'Export / Distribution Inquiry' },
          { label: 'Other Business Inquiry' },
        ],
        successMessage: 'Thank you — your inquiry has been received. Our team will review your requirements and respond by email.',
        privacyNote: 'We use these details only to respond to your inquiry. See our Privacy Policy.',
      },
    },
  })

  payload.logger.info('Seed complete ✔')
  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
