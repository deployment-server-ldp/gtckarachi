/**
 * Public base URL of the site, without a trailing slash.
 * NEXT_PUBLIC_SERVER_URL wins; on Vercel the production domain is used as a fallback.
 */
export const siteUrl = (): string => {
  const explicit = process.env.NEXT_PUBLIC_SERVER_URL
  if (explicit) return explicit.replace(/\/$/, '')
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL
  if (vercel) return `https://${vercel}`
  return 'http://localhost:3000'
}
