import type { Payload } from 'payload'
import Link from 'next/link'
import React from 'react'

type Props = { payload: Payload }

const fmt = (d?: string | null) =>
  d ? new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'

/** Publishing overview shown above the admin dashboard. */
export const Dashboard = async ({ payload }: Props) => {
  const count = (collection: Parameters<Payload['count']>[0]['collection'], where?: object) =>
    payload.count({ collection, where: where as never, overrideAccess: true }).then((r) => r.totalDocs).catch(() => 0)

  const [total, published, drafts, categories, tags, products, countries, inquiries, scheduledJobs, recent] =
    await Promise.all([
      count('posts'),
      count('posts', { _status: { equals: 'published' } }),
      count('posts', { _status: { equals: 'draft' } }),
      count('categories'),
      count('tags'),
      count('products'),
      count('countries'),
      count('inquiries', { status: { equals: 'new' } }),
      payload
        .count({
          collection: 'payload-jobs',
          where: { and: [{ taskSlug: { equals: 'schedulePublish' } }, { completedAt: { exists: false } }] },
          overrideAccess: true,
        })
        .then((r) => r.totalDocs)
        .catch(() => 0),
      Promise.all(
        (['posts', 'products', 'services', 'pages', 'countries'] as const).map((collection) =>
          payload
            .find({
              collection,
              sort: '-updatedAt',
              limit: 5,
              depth: 0,
              draft: true,
              overrideAccess: true,
              select: { updatedAt: true, _status: true, ...(collection === 'products' || collection === 'countries' ? { name: true } : { title: true }) } as never,
            })
            .then((r) => r.docs.map((d) => ({ ...(d as Record<string, unknown>), collection }) as Record<string, unknown> & { collection: string; updatedAt?: string }))
            .catch(() => []),
        ),
      ).then((groups) =>
        groups
          .flat()
          .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
          .slice(0, 8),
      ),
    ])

  const cards = [
    { label: 'Total posts', value: total, href: '/admin/collections/posts' },
    { label: 'Published', value: published, href: '/admin/collections/posts?where[_status][equals]=published' },
    { label: 'Drafts', value: drafts, href: '/admin/collections/posts?where[_status][equals]=draft' },
    { label: 'Scheduled', value: scheduledJobs, href: '/admin/collections/posts' },
    { label: 'Categories', value: categories, href: '/admin/collections/categories' },
    { label: 'Tags', value: tags, href: '/admin/collections/tags' },
  ]

  return (
    <section className="gtk-dash">
      <header className="gtk-dash__head">
        <div>
          <p className="gtk-dash__eyebrow">Publishing overview</p>
          <h2>Welcome back</h2>
        </div>
        <div className="gtk-dash__actions">
          <Link className="gtk-btn gtk-btn--red" href="/admin/collections/posts/create">+ New article</Link>
          <Link className="gtk-btn" href="/admin/collections/products/create">+ New product</Link>
          <Link className="gtk-btn" href="/admin/collections/countries/create">+ New country</Link>
          <a className="gtk-btn" href="/" target="_blank" rel="noreferrer">View website ↗</a>
        </div>
      </header>

      <div className="gtk-dash__grid">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="gtk-stat">
            <span className="gtk-stat__value">{c.value}</span>
            <span className="gtk-stat__label">{c.label}</span>
          </Link>
        ))}
      </div>

      <div className="gtk-dash__cols">
        <div className="gtk-panel">
          <h3>Recent activity</h3>
          <ul className="gtk-activity">
            {recent.length === 0 && <li>No content yet.</li>}
            {recent.map((r) => {
              const doc = r as { id: string | number; title?: string; name?: string; updatedAt?: string; _status?: string; collection: string }
              return (
                <li key={`${doc.collection}-${doc.id}`}>
                  <Link href={`/admin/collections/${doc.collection}/${doc.id}`}>{doc.title || doc.name || 'Untitled'}</Link>
                  <span className="gtk-pill">{doc.collection}</span>
                  {doc._status && <span className={`gtk-pill gtk-pill--${doc._status}`}>{doc._status}</span>}
                  <time>{fmt(doc.updatedAt)}</time>
                </li>
              )
            })}
          </ul>
        </div>
        <div className="gtk-panel">
          <h3>Website at a glance</h3>
          <ul className="gtk-glance">
            <li><Link href="/admin/collections/inquiries?where[status][equals]=new"><strong>{inquiries}</strong> new business inquiries</Link></li>
            <li><Link href="/admin/collections/products"><strong>{products}</strong> products</Link></li>
            <li><Link href="/admin/collections/countries"><strong>{countries}</strong> country pages</Link></li>
            <li><Link href="/admin/collections/redirects">Redirect Manager</Link></li>
            <li><Link href="/admin/globals/site-settings">Website Settings</Link></li>
          </ul>
        </div>
      </div>
    </section>
  )
}
