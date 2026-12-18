import { postgresAdapter } from '@payloadcms/db-postgres'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { Brands } from './collections/Brands'
import { Continents } from './collections/Continents'
import { Countries } from './collections/Countries'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Posts } from './collections/Posts'
import { Products } from './collections/Products'
import { Redirects } from './collections/Redirects'
import { Services } from './collections/Services'
import { FAQs, Inquiries, Statistics, Testimonials } from './collections/Supporting'
import { Categories, Tags } from './collections/Taxonomies'
import { Users } from './collections/Users'
import { fullEditor } from './fields/richText'
import { AboutPage } from './globals/AboutPage'
import { Homepage } from './globals/Homepage'
import { LandingPages } from './globals/LandingPages'
import { Footer, Header } from './globals/Navigation'
import { SiteSettings } from './globals/SiteSettings'
import { siteUrl } from './lib/siteUrl'
import { migrations } from './migrations'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const serverURL = siteUrl()
const isProduction = process.env.NODE_ENV === 'production'
const onVercel = Boolean(process.env.VERCEL)

// Fail early with an actionable message instead of a cryptic build error.
const missing = isProduction
  ? (['PAYLOAD_SECRET', 'DATABASE_URL'] as const).filter((key) => !process.env[key])
  : []
if (missing.length) {
  throw new Error(
    `Missing required environment variable(s): ${missing.join(', ')}. ` +
      (onVercel
        ? 'Add them in Vercel → Project → Settings → Environment Variables (Production and Preview), then redeploy.'
        : 'Add them to your .env file or hosting environment.'),
  )
}

// Origins allowed to call the API with cookies: the canonical URL plus Vercel deployment URLs.
const trustedOrigins = Array.from(
  new Set(
    [
      serverURL,
      process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`,
      process.env.VERCEL_BRANCH_URL && `https://${process.env.VERCEL_BRANCH_URL}`,
    ].filter((v): v is string => Boolean(v)),
  ),
)

// Vercel's filesystem is read-only, so uploads must go to Vercel Blob there.
const blobToken = process.env.BLOB_READ_WRITE_TOKEN
if (onVercel && !blobToken) {
  console.warn(
    '[gtk] BLOB_READ_WRITE_TOKEN is not set: media uploads will fail on Vercel. Create a Blob store and connect it to the project.',
  )
}

const email = process.env.SMTP_HOST
  ? nodemailerAdapter({
      defaultFromAddress: process.env.SMTP_FROM_ADDRESS || 'no-reply@example.com',
      defaultFromName: process.env.SMTP_FROM_NAME || 'General Tobacco Karachi',
      transportOptions: {
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      },
    })
  : undefined

export default buildConfig({
  serverURL,
  secret: process.env.PAYLOAD_SECRET || 'dev-only-insecure-secret-change-me',
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
    meta: {
      titleSuffix: ' · GTK CMS',
      description: 'General Tobacco Karachi content management',
    },
    components: {
      graphics: {
        Logo: '@/admin/Brand#AdminLogo',
        Icon: '@/admin/Brand#AdminIcon',
      },
      beforeDashboard: ['@/admin/Dashboard#Dashboard'],
    },
    dateFormat: 'd MMM yyyy, HH:mm',
    avatar: 'default', // no third-party Gravatar requests
  },
  collections: [
    Pages,
    Services,
    Brands,
    Products,
    Continents,
    Countries,
    Posts,
    Categories,
    Tags,
    Media,
    FAQs,
    Statistics,
    Testimonials,
    Inquiries,
    Redirects,
    Users,
  ],
  globals: [Homepage, AboutPage, LandingPages, SiteSettings, Header, Footer],
  editor: fullEditor,
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
      // Serverless functions each hold their own pool, so keep it small on Vercel.
      max: Number(process.env.DATABASE_POOL_MAX || (onVercel ? 3 : 10)),
    },
    // Development: schema is pushed automatically. Production: run migrations.
    push: !isProduction && process.env.PAYLOAD_DB_PUSH !== 'false',
    prodMigrations: migrations,
    migrationDir: path.resolve(dirname, 'migrations'),
  }),
  sharp,
  email,
  cors: trustedOrigins,
  csrf: trustedOrigins,
  plugins: blobToken
    ? [
        vercelBlobStorage({
          collections: { media: true },
          token: blobToken,
          // Upload straight from the browser: Vercel functions reject bodies over 4.5 MB.
          clientUploads: true,
        }),
      ]
    : [],
  upload: {
    limits: { fileSize: 15 * 1024 * 1024 }, // 15 MB
  },
  graphQL: { disablePlaygroundInProduction: true },
  jobs: {
    // Runs scheduled publish/unpublish jobs once a minute on long-running servers.
    autoRun: [{ cron: '* * * * *', queue: 'default', limit: 20 }],
    // Serverless hosts have no long-running process: Vercel Cron calls /api/payload-jobs/run instead.
    shouldAutoRun: () => !onVercel && process.env.PAYLOAD_DISABLE_JOBS !== 'true',
    access: {
      run: ({ req }) => {
        if (req.user) return true
        const cronSecret = process.env.CRON_SECRET
        return Boolean(cronSecret) && req.headers.get('authorization') === `Bearer ${cronSecret}`
      },
    },
  },
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  telemetry: false,
})
