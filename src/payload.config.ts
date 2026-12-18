import { postgresAdapter } from '@payloadcms/db-postgres'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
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
import { migrations } from './migrations'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const serverURL = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'

if (!process.env.PAYLOAD_SECRET && process.env.NODE_ENV === 'production') {
  throw new Error('PAYLOAD_SECRET must be set in production.')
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
      max: Number(process.env.DATABASE_POOL_MAX || 10),
    },
    // Development: schema is pushed automatically. Production: run migrations.
    push: process.env.NODE_ENV !== 'production' && process.env.PAYLOAD_DB_PUSH !== 'false',
    prodMigrations: migrations,
    migrationDir: path.resolve(dirname, 'migrations'),
  }),
  sharp,
  email,
  cors: [serverURL],
  csrf: [serverURL],
  upload: {
    limits: { fileSize: 15 * 1024 * 1024 }, // 15 MB
  },
  graphQL: { disablePlaygroundInProduction: true },
  jobs: {
    // Runs scheduled publish/unpublish jobs once a minute on long-running servers.
    autoRun: [{ cron: '* * * * *', queue: 'default', limit: 20 }],
    shouldAutoRun: () => process.env.PAYLOAD_DISABLE_JOBS !== 'true',
    access: { run: ({ req }) => Boolean(req.user) },
  },
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  telemetry: false,
})
