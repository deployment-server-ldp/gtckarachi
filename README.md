# General Tobacco Karachi — Corporate Website & CMS

The B2B corporate website for General Tobacco Karachi. It is built with **Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS 4 + Framer Motion + GSAP**, with **Payload CMS 3** on **PostgreSQL** in the same app. Every visible piece of content is edited in the CMS: pages, navigation, products, services, export regions, blog, SEO, contact details and logos.

> **Content policy built into the CMS.** Unverified claims are never published by default:
> - Company statistics stay `unverified`. Only an Administrator can approve them, and the public site shows only approved ones.
> - Country pages are drafts. A country is shown as an export destination only when its `exportStatus` is `confirmed`.
> - Regulatory text appears only when its `regulatoryVerified` box is ticked.
> - Testimonials stay hidden until approved.
> - FAQ rich-result schema is off by default.
> - No redirects are pre-created.

---

## 1. Project structure

```
.
├── src/
│   ├── payload.config.ts          # CMS config: DB, collections, globals, email, jobs, admin UI
│   ├── payload-types.ts           # Generated types (npm run generate:types)
│   ├── proxy.ts                   # Edge of the request: CMS 301 redirects + trailing-slash 308
│   ├── access/roles.ts            # Super Admin / Administrator / Editor / Author rules
│   ├── collections/               # Pages, Services, Brands, Products, Continents, Countries,
│   │                              # Posts, Categories+Tags (Taxonomies), Media, FAQs,
│   │                              # Statistics, Testimonials, Inquiries (Supporting), Redirects, Users
│   ├── globals/                   # Homepage, AboutPage, LandingPages, SiteSettings,
│   │                              # Header + Footer (Navigation)
│   ├── fields/                    # Reusable slug, SEO, link and rich-text editor definitions
│   ├── blocks/                    # Page-builder blocks + rich-text blocks (Callout, FAQ, Video)
│   ├── endpoints/redirects.ts     # Redirect CSV import/export, validation, active map
│   ├── hooks/revalidate.ts        # On-publish cache revalidation
│   ├── admin/                     # Custom dashboard, logo, redirect tools, admin CSS
│   ├── app/
│   │   ├── (frontend)/            # Public website routes
│   │   │   ├── page.tsx                       → /
│   │   │   ├── about-us/                      → /about-us/
│   │   │   ├── services/                      → /services/
│   │   │   ├── [slug]/                        → /<service-slug>/ and CMS pages (/privacy-policy/ …)
│   │   │   ├── our-brands/                    → /our-brands/
│   │   │   ├── product/[slug]/                → /product/<slug>/
│   │   │   ├── global-exports/[continent]/[country]/
│   │   │   ├── blog/ (+ page/[page], category/[slug], tag/[slug], [slug])
│   │   │   ├── contact-us/                    → /contact-us/ (inquiry form)
│   │   │   └── next/preview, next/exit-preview  (draft preview)
│   │   ├── (payload)/             # /admin and /api (Payload)
│   │   ├── sitemap.ts, robots.ts
│   ├── components/                # three/ (WebGL pack stage + globe), experience/ (cursor, intro,
│   │                              # marquee, manifesto, galleries), layout/, home/ (GSAP hero,
│   │                              # smoke canvas, sections), ui/, cards/, blocks/, forms/
│   ├── lib/                       # data access, SEO metadata, JSON-LD builders, server actions
│   ├── migrations/                # Production database migrations
│   ├── scripts/seed.ts            # Idempotent starter content
│   └── data/world-dots.json       # Pre-generated dot-matrix world map
├── scripts/generate-world-dots.mjs
├── tests/smoke.mjs                # End-to-end smoke suite (Playwright, 84 checks)
├── public/                        # Static fallback favicon only (real assets go through CMS)
└── .env.example
```

---

## 2. Requirements

- Node.js **20.9+** (tested on 22)
- PostgreSQL **14+** (tested on 16)
- npm 10+

## 3. Installation

```bash
npm install
```

```bash
cp .env.example .env
```

Then edit `.env`. See section 4.

## 4. Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SERVER_URL` | yes | Public base URL with no trailing slash. Used for canonicals, the sitemap, OG and CSRF/CORS. This is the **only** variable exposed to the browser. |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `DATABASE_POOL_MAX` | no | Connection pool size (default 10) |
| `PAYLOAD_SECRET` | yes | ≥ 32 random characters (`openssl rand -hex 32`). Signs auth tokens and the form anti-spam tokens. |
| `PREVIEW_SECRET` | yes | Protects the draft-preview route (`openssl rand -hex 16`) |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | seed only | First Super Admin, created by `npm run seed` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM_ADDRESS`, `SMTP_FROM_NAME` | recommended | Inquiry notification emails and password resets. If `SMTP_HOST` is empty, inquiries are still stored in the CMS but no email is sent. |
| `PAYLOAD_DB_PUSH` | no | Dev only. `true` (default) syncs the schema automatically; set `false` to work with migrations. |
| `PAYLOAD_DISABLE_JOBS` | no | `true` stops the built-in once-a-minute job runner (scheduled publishing). Use this on serverless hosts that run jobs from a cron instead. |
| `INTERNAL_SERVER_URL` | no | Address the proxy uses to fetch the redirect map from its own API, e.g. `http://127.0.0.1:3000` behind Nginx. Defaults to the request origin. |
| `REDIRECT_CACHE_TTL_MS` | no | How long redirect rules are cached in memory (default 30000) |

The server-only secrets are never imported into client components.

## 5. Database setup

Create a database and user. Local example:

```bash
sudo -u postgres psql -c "CREATE USER gtk WITH PASSWORD 'gtk_local_dev';"
```

```bash
sudo -u postgres psql -c "CREATE DATABASE gtckarachi OWNER gtk;"
```

- **Development:** the schema is pushed automatically the first time `npm run dev` starts.
- **Production:** apply migrations. This is done automatically on boot via `prodMigrations`, and can also be run explicitly:

```bash
NODE_ENV=production npm run migrate
```

After you change a collection or field, create a new migration and commit it:

```bash
npm run migrate:create -- describe_change
```

**Local alternative with no installed PostgreSQL.** Use Docker:

```bash
docker run -d --name gtk-pg -p 5432:5432 -e POSTGRES_USER=gtk -e POSTGRES_PASSWORD=gtk_local_dev -e POSTGRES_DB=gtckarachi postgres:16
```

## 6. Starter content and CMS login

```bash
npm run seed
```

The seed is idempotent and safe to re-run. It creates:
- the Super Admin from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`;
- the 4 services, 5 brand placeholders and 10 placeholder products (`Product 01`–`Product 10`);
- 7 continents and 3 *draft* example countries;
- 4 **unverified** statistics;
- blog categories, tags and 3 sample posts;
- Privacy and Terms *templates*;
- every global (homepage, about, navigation, footer, settings).

`SEED_RESET=true npm run seed` wipes the data first and refuses to run in production.

Then open **http://localhost:3000/admin** and sign in with the seed credentials. **Change the password immediately** under *Account*.

If you skip the seed, the first account registered at `/admin` automatically becomes Super Admin.

**First things to do in the CMS:**
1. **Media:** upload the official logo, product artwork and facility photos. Files are stored unaltered: no recompression of originals, and SVG is blocked for security.
2. **Settings → Brand:** choose the logo, light logo and favicon.
3. **Settings → Contact:** set the real address, phone, email and WhatsApp number. Add social URLs.
4. **Products:** replace the placeholder names, descriptions and images. Drag rows to reorder them; the order drives the mega menu and the hero.
5. **Statistics:** when a figure is verified, an Administrator sets its status to *Approved*.
6. **Countries:** publish a country only after the export relationship is confirmed. Set `Export status = confirmed` only when that is true.
7. **Redirects:** once the old sitemap is available, import it as CSV (*Redirects → Import CSV*, use the dry run first).

### Roles

| Role | Can |
|---|---|
| Super Admin | Everything, including granting the Super Admin role |
| Administrator | Everything except managing Super Admins; approves statistics and testimonials |
| Editor | Create, edit and publish all content; no users, settings or redirects |
| Author | Write and edit **own** blog posts as drafts; cannot publish |

Logins lock for 15 minutes after 5 failed attempts.

### Publishing workflow
- Drafts autosave and keep up to 50 versions. You can compare and restore versions.
- *Preview* opens the unpublished draft on the real site.
- *Schedule publish* sets a future date; the job runner publishes it within a minute of that time.
- Publishing or unpublishing anything refreshes the cached pages immediately.

### Cinematic experience layer

The visual layer is built with three.js, GSAP ScrollTrigger and Lenis. Each effect can be switched off in **Website Settings → Experience**.

| Effect | Where | Notes |
|---|---|---|
| 3D product stage | Homepage hero (desktop) | Packs on a scroll-driven arc, with lighting in each product's accent colour, embers and fog. Click opens the product. |
| 3D product viewer | Product pages | Drag to rotate. |
| 3D export globe | Homepage export section | Dot-matrix earth with Karachi as HQ. The continent labels link to the continent pages; no trade routes are drawn. |
| Kinetic marquee | Under the hero | Words come from Homepage → Hero → *Kinetic marquee words*, or from the service names if that list is empty. |
| Manifesto | After the introduction | Lights up word by word on scroll. Wrap words in `*asterisks*` to highlight them in red. |
| Pinned brand gallery | Homepage brands section | Scrolls sideways on desktop; swipes on touch screens. |
| Stacking capability cards, split-word headings | Site-wide | Pure CSS and IntersectionObserver |
| Custom cursor, magnetic buttons, smooth scroll | Desktop with a mouse | Never on touch screens |
| Intro sequence | Once per browser session | Server-rendered with CSS, so it never blocks the page |

**Product images in 3D.** Each product has a *3D presentation* setting:
- **Photo** (default): the uploaded image is shown unaltered on a floating plate. Use this for photographs of packs, including PNGs with transparent backgrounds.
- **Pack**: places flat front-of-pack artwork on a 3D pack sized to the image's own proportions. The artwork is drawn unlit, so its colours are exactly as uploaded.

**Fallbacks.** With *prefers-reduced-motion*, without WebGL, or with JavaScript off, visitors get the server-rendered images, an SVG map and normal scrolling. three.js (about 140 KB gzip) is loaded only on pages and devices that use it.

## 7. Local development

```bash
npm run dev
```

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server at http://localhost:3000 |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |
| `npm run generate:types` | Regenerate `payload-types.ts` after schema changes |
| `npm run generate:importmap` | Regenerate the admin import map after adding admin components |
| `npm run seed` | Starter content |
| `npm run test:e2e` | Smoke test suite against `BASE_URL` (default http://localhost:3000) |

## 8a. Deploying on Vercel

The repo includes `vercel.json`. Its build command runs `payload migrate`, adds the starter content if the database is empty, and then runs `next build`, and it adds a daily cron for scheduled publishing.

1. **Database:** Vercel cannot reach a database on your own computer. Create a hosted PostgreSQL database, e.g. Neon (Vercel → Storage → Neon) or Supabase. Copy its **pooled** connection string; it usually includes `?sslmode=require`.
2. **Media storage:** go to Vercel → Storage → **Blob** → Create, then connect the store to this project. That adds `BLOB_READ_WRITE_TOKEN` automatically. Without it, uploads fail because Vercel's disk is read-only.
3. **Environment variables:** set these in Vercel → Project → Settings → Environment Variables, for both Production and Preview.

   | Name | Value |
   |---|---|
   | `PAYLOAD_SECRET` | `openssl rand -hex 32` |
   | `PREVIEW_SECRET` | `openssl rand -hex 16` |
   | `DATABASE_URL` | the hosted Postgres URL from step 1 |
   | `NEXT_PUBLIC_SERVER_URL` | `https://your-domain.com` (optional; defaults to the project's production domain) |
   | `CRON_SECRET` | any long random string |
   | `SMTP_*` | optional, for inquiry emails |

   The build stops with a clear message if `PAYLOAD_SECRET` or `DATABASE_URL` is missing.
4. **Redeploy:** go to Deployments → ⋯ → Redeploy. The first build creates the database tables.
5. **Starter content is automatic.** On the first deploy, the build fills an empty database with the starter structure, using the same content as `npm run seed`. Later deploys skip this step because the database already has content. Open `/admin` and register the first account; it becomes Super Admin.

**Vercel notes**
- Hobby plans allow only daily crons, so a scheduled post can go live up to a day late. On Pro, change the schedule in `vercel.json` to `*/5 * * * *`.
- Media uploads go straight from the browser to Blob, so Vercel's 4.5 MB request limit does not apply.
- Preview deployments protected by Vercel Authentication skip CMS redirects. Production is unaffected.
- Media uploaded to a local `./media` folder is not copied to Blob. Upload it again through the CMS.

## 8. Production deployment (any Node server)

The app is one Node process (Next.js + Payload). Any Node host with a persistent disk works: a VPS with PM2/systemd, Docker, Railway, Render, Fly, etc.

1. Provision PostgreSQL and create the database.
2. Set the environment:
   - `NODE_ENV=production`
   - `NEXT_PUBLIC_SERVER_URL=https://www.yourdomain.com`
   - fresh `PAYLOAD_SECRET` and `PREVIEW_SECRET`
   - `DATABASE_URL`
   - SMTP settings.
3. Install and build:

   ```bash
   npm ci
   ```

   ```bash
   npm run build
   ```

4. Start the app:

   ```bash
   npm run start
   ```

   Migrations run automatically at startup.
5. Run `npm run seed` once if you want the starter structure. Then change the admin password.
6. Put the app behind HTTPS (Nginx/Caddy or the platform's TLS). HSTS is sent in production.
7. **Media persistence:** uploads are written to `./media`. Mount it on a persistent volume and back it up. To use S3 or another object store, add `@payloadcms/storage-s3` in `payload.config.ts`.
8. **Scheduled publishing:** the built-in runner checks every minute while the process runs. On serverless hosts, set `PAYLOAD_DISABLE_JOBS=true` and call `/api/payload-jobs/run` from a cron.
9. Back up the database and `media/` regularly.
10. Submit `https://www.yourdomain.com/sitemap.xml` in Google Search Console. Add the verification code in *Settings → Tracking*.

Before launch, check that *Settings → SEO → Discourage search engines* is **off**. Turn it on for staging.

## 9. Testing checklist

Automated:

```bash
BASE_URL=http://localhost:3000 npm run test:e2e
```

The suite covers 84 checks: every route type, a 404, trailing-slash redirects, canonicals and OG tags, JSON-LD presence per page type, sitemap/robots, draft and unapproved-content visibility, CMS redirects, the inquiry form (validation, spam protection, storage), and role/access control. Test records are cleaned up afterwards.

Manual before go-live:
- [ ] Real logo, product artwork, names and descriptions uploaded; no "Product 0X" placeholders left
- [ ] Contact details, WhatsApp number and social links confirmed
- [ ] Statistics approved only where verified; country pages published only where exports are confirmed
- [ ] Privacy Policy and Terms reviewed by counsel (seeded text is a template)
- [ ] SMTP configured; submit the contact form and confirm the notification email arrives
- [ ] Preview a draft, schedule a post and confirm it publishes, restore an old version
- [ ] Sign in as an Author and confirm publishing is refused
- [ ] Old-site redirects imported from the real sitemap; *Validate* shows no chains or loops
- [ ] Lighthouse (mobile) on Home, Product, Blog post; check LCP images
- [ ] Rich Results Test on a product, a post and the homepage
- [ ] Keyboard navigation through mega menus and the mobile drawer; `prefers-reduced-motion` respected
- [ ] Check at 360px, 768px, 1024px and 1440px widths; no horizontal scroll
- [ ] Discourage-indexing is off on production and on for staging
