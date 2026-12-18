/**
 * End-to-end smoke tests against a running site (dev or production).
 *   BASE_URL=http://localhost:3000 ADMIN_EMAIL=… ADMIN_PASSWORD=… npm run test:e2e
 *
 * Covers: public routes, SEO output, CMS CRUD, roles & publishing rules, uploads,
 * redirect manager (validation, CSV import/export, live 301s), statistics approval,
 * access control and the business inquiry form.
 * Test data is created with a "zz-test-" prefix and removed at the end.
 */
import 'dotenv/config'

const BASE = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '')
const EMAIL = process.env.ADMIN_EMAIL || process.env.SEED_ADMIN_EMAIL
const PASSWORD = process.env.ADMIN_PASSWORD || process.env.SEED_ADMIN_PASSWORD
const results = []
const cleanup = []

const ok = (name, cond, detail = '') => {
  results.push({ name, pass: Boolean(cond), detail })
  console.log(`${cond ? '✔' : '✘'} ${name}${!cond && detail ? ` — ${detail}` : ''}`)
}
/** Uses the project's Playwright if installed, otherwise a globally installed one. */
const loadPlaywright = async () => {
  try {
    return await import('playwright')
  } catch {
    const { createRequire } = await import('module')
    const { execSync } = await import('child_process')
    const require = createRequire(import.meta.url)
    const globalRoot = execSync('npm root -g').toString().trim()
    return require(require.resolve('playwright', { paths: [globalRoot] }))
  }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const api = async (path, { token, method = 'GET', body, form, raw } = {}) => {
  const headers = {}
  if (token) headers.Authorization = `JWT ${token}`
  if (body) headers['Content-Type'] = 'application/json'
  const res = await fetch(`${BASE}${path}`, { method, headers, body: form ?? (body ? JSON.stringify(body) : undefined), redirect: 'manual' })
  if (raw) return res
  const text = await res.text()
  let json
  try { json = JSON.parse(text) } catch { json = text }
  return { status: res.status, json }
}
const page = async (path) => {
  const res = await fetch(`${BASE}${path}`, { redirect: 'manual' })
  return { status: res.status, html: await res.text(), location: res.headers.get('location') }
}
const login = async (email, password) => (await api('/api/users/login', { method: 'POST', body: { email, password } })).json?.token

async function main() {
  console.log(`\nTesting ${BASE}\n`)

  /* ── Public routes ─────────────────────────────────────── */
  const routes = [
    '/', '/about-us/', '/services/', '/private-label-cigarette-manufacturer/', '/oem-cigarette-manufacturer/',
    '/contract-cigarette-manufacturer/', '/custom-packaging/', '/our-brands/', '/product/product-01/',
    '/global-exports/', '/global-exports/asia/', '/global-exports/antarctica/', '/blog/',
    '/blog/private-label-vs-oem-cigarette-manufacturing/', '/blog/category/manufacturing-insights/', '/blog/tag/b2b/',
    '/contact-us/', '/privacy-policy/', '/terms-and-conditions/', '/sitemap.xml', '/robots.txt',
  ]
  for (const r of routes) {
    const { status } = await page(r)
    ok(`GET ${r} → 200`, status === 200, `got ${status}`)
  }
  ok('Unknown URL → 404', (await page('/this-does-not-exist/')).status === 404)
  ok('Draft country is not public', (await page('/global-exports/asia/malaysia/')).status === 404)
  const noSlash = await page('/about-us')
  ok('Missing trailing slash → 308 to /about-us/', noSlash.status === 308 && noSlash.location?.endsWith('/about-us/'), `${noSlash.status} ${noSlash.location}`)

  /* ── SEO output ────────────────────────────────────────── */
  const home = await page('/')
  ok('Home has <title>', /<title>[^<]{10,}<\/title>/.test(home.html))
  ok('Home has meta description', /<meta name="description" content="[^"]{50,}"/.test(home.html))
  ok('Home has canonical', /<link rel="canonical" href="https?:\/\/[^"]+"/.test(home.html))
  ok('Inner page canonical keeps trailing slash', /<link rel="canonical" href="[^"]+\/about-us\/"/.test((await page('/about-us/')).html))
  ok('Home has Open Graph + Twitter tags', home.html.includes('property="og:title"') && home.html.includes('name="twitter:card"'))
  ok('Home has Organization + WebSite JSON-LD', home.html.includes('"@type":"Organization"') && home.html.includes('"@type":"WebSite"'))
  ok('Home has exactly one <h1>', (home.html.match(/<h1[\s>]/g) || []).length === 1)
  ok('WhatsApp CTA uses supplied link', home.html.includes('https://wa.me/923011111184'))
  ok('Unapproved statistics are hidden', !home.html.includes('On-time order delivery rate'))
  const svc = await page('/oem-cigarette-manufacturer/')
  ok('Service page has Service + BreadcrumbList JSON-LD', svc.html.includes('"@type":"Service"') && svc.html.includes('"@type":"BreadcrumbList"'))
  ok('FAQ schema off by default (FAQs still visible)', !svc.html.includes('"FAQPage"') && svc.html.includes('What does OEM mean'))
  const post = await page('/blog/private-label-vs-oem-cigarette-manufacturing/')
  ok('Article has BlogPosting JSON-LD', post.html.includes('"@type":"BlogPosting"'))
  ok('Article renders table', post.html.includes('<table'))
  const prod = await page('/product/product-01/')
  ok('Product has Product JSON-LD', prod.html.includes('"@type":"Product"'))
  const sitemap = await page('/sitemap.xml')
  ok('Sitemap lists services, products, posts', ['/custom-packaging/', '/product/product-10/', '/blog/what-is-contract-cigarette-manufacturing/'].every((u) => sitemap.html.includes(u)))
  ok('Sitemap excludes drafts', !sitemap.html.includes('/malaysia/'))
  ok('robots.txt blocks /admin/ and links sitemap', (await page('/robots.txt')).html.includes('Disallow: /admin/'))

  /* ── Access control (anonymous) ────────────────────────── */
  ok('Inquiries not readable anonymously', [401, 403].includes((await api('/api/inquiries')).status))
  ok('Inquiries cannot be created via public API', [401, 403].includes((await api('/api/inquiries', { method: 'POST', body: { fullName: 'x' } })).status))
  const pubCountries = await api('/api/countries')
  ok('Public API hides draft countries', pubCountries.json?.docs?.length === 0, JSON.stringify(pubCountries.json?.docs?.map((d) => d.slug)))
  ok('Public API hides unapproved statistics', (await api('/api/statistics')).json?.docs?.length === 0)
  ok('Users not readable anonymously', [401, 403].includes((await api('/api/users')).status) || (await api('/api/users')).json?.docs?.length === 0)
  ok('Redirect writes require admin', [401, 403].includes((await api('/api/redirects', { method: 'POST', body: { from: '/x', to: '/y' } })).status))

  /* ── Authentication ────────────────────────────────────── */
  if (!EMAIL || !PASSWORD) {
    console.log('\nSkipping CMS tests: set ADMIN_EMAIL and ADMIN_PASSWORD.')
    return
  }
  ok('Wrong password is rejected', !(await login(EMAIL, 'wrong-password-123')))
  const token = await login(EMAIL, PASSWORD)
  ok('Admin login returns token', Boolean(token))
  if (!token) return

  /* ── Media upload ──────────────────────────────────────── */
  // 1×1 PNG
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
  const fd = new FormData()
  fd.append('file', new Blob([png], { type: 'image/png' }), 'zz-test-pixel.png')
  fd.append('_payload', JSON.stringify({ alt: 'Test pixel' }))
  const up = await api('/api/media', { token, method: 'POST', form: fd })
  ok('Image upload works', up.status === 201 && up.json?.doc?.url, `${up.status}`)
  if (up.json?.doc?.id) cleanup.push(['media', up.json.doc.id])
  const svgFd = new FormData()
  svgFd.append('file', new Blob(['<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'], { type: 'image/svg+xml' }), 'zz-test.svg')
  svgFd.append('_payload', JSON.stringify({ alt: 'svg' }))
  const svgUp = await api('/api/media', { token, method: 'POST', form: svgFd })
  ok('SVG upload is rejected', svgUp.status >= 400, `${svgUp.status}`)
  if (svgUp.json?.doc?.id) cleanup.push(['media', svgUp.json.doc.id])

  /* ── Product CRUD + live revalidation ──────────────────── */
  const created = await api('/api/products', { token, method: 'POST', body: { name: 'ZZ Test Product', slug: 'zz-test-product', image: up.json?.doc?.id, _status: 'published' } })
  ok('Create product', created.status === 201, JSON.stringify(created.json).slice(0, 200))
  const pid = created.json?.doc?.id
  if (pid) cleanup.push(['products', pid])
  ok('New product page is live', (await page('/product/zz-test-product/')).status === 200)
  await api(`/api/products/${pid}`, { token, method: 'PATCH', body: { name: 'ZZ Test Product Renamed' } })
  ok('Edited product name appears on site', (await page('/product/zz-test-product/')).html.includes('ZZ Test Product Renamed'))
  await api(`/api/products/${pid}`, { token, method: 'PATCH', body: { _status: 'draft' } })
  ok('Unpublished product → 404', (await page('/product/zz-test-product/')).status === 404)
  const del = await api(`/api/products/${pid}`, { token, method: 'DELETE' })
  ok('Delete product', del.status === 200)
  cleanup.splice(cleanup.findIndex((c) => c[1] === pid), 1)

  /* ── Countries: add without code changes ───────────────── */
  const conts = await api('/api/continents?where[slug][equals]=asia', { token })
  const asiaId = conts.json?.docs?.[0]?.id
  const country = await api('/api/countries', { token, method: 'POST', body: { name: 'ZZ Testland', slug: 'zz-testland', continent: asiaId, excerpt: 'Test', _status: 'published' } })
  ok('Create country page', country.status === 201, JSON.stringify(country.json).slice(0, 200))
  if (country.json?.doc?.id) cleanup.push(['countries', country.json.doc.id])
  ok('Country page live at /global-exports/asia/zz-testland/', (await page('/global-exports/asia/zz-testland/')).status === 200)
  const dupCountry = await api('/api/countries', { token, method: 'POST', body: { name: 'Dup', slug: 'zz-testland', continent: asiaId, excerpt: 'x' } })
  ok('Duplicate country slug on same continent rejected', dupCountry.status === 400)

  /* ── Statistics approval ───────────────────────────────── */
  const stats = await api('/api/statistics?where[label][equals]=Quality pass rate', { token })
  const statId = stats.json?.docs?.[0]?.id
  if (statId) {
    await api(`/api/statistics/${statId}`, { token, method: 'PATCH', body: { status: 'approved' } })
    ok('Approved statistic appears on homepage', (await page('/')).html.includes('Quality pass rate'))
    await api(`/api/statistics/${statId}`, { token, method: 'PATCH', body: { status: 'unverified' } })
    ok('Un-approving hides it again', !(await page('/')).html.includes('Quality pass rate'))
  }

  /* ── Roles: author cannot publish ──────────────────────── */
  const authorEmail = `zz-test-author-${Date.now()}@example.com`
  const author = await api('/api/users', { token, method: 'POST', body: { email: authorEmail, password: 'AuthorPass!234', name: 'ZZ Author', role: 'author' } })
  ok('Admin creates Author user', author.status === 201)
  if (author.json?.doc?.id) cleanup.push(['users', author.json.doc.id])
  const atoken = await login(authorEmail, 'AuthorPass!234')
  const lexical = { root: { type: 'root', version: 1, direction: null, format: '', indent: 0, children: [{ type: 'paragraph', version: 1, format: '', indent: 0, direction: null, textFormat: 0, children: [{ type: 'text', version: 1, text: 'Hello', format: 0, mode: 'normal', style: '', detail: 0 }] }] } }
  const pub = await api('/api/posts', { token: atoken, method: 'POST', body: { title: 'ZZ author publish', slug: 'zz-author-publish', excerpt: 'x', content: lexical, _status: 'published' } })
  ok('Author cannot publish', pub.status === 403, `${pub.status}`)
  if (pub.json?.doc?.id) cleanup.push(['posts', pub.json.doc.id])
  const draft = await api('/api/posts?draft=true', { token: atoken, method: 'POST', body: { title: 'ZZ author draft', slug: 'zz-author-draft', excerpt: 'x', content: lexical, _status: 'draft' } })
  ok('Author can save a draft', draft.status === 201, JSON.stringify(draft.json).slice(0, 200))
  if (draft.json?.doc?.id) cleanup.push(['posts', draft.json.doc.id])
  ok('Author draft is not public', (await page('/blog/zz-author-draft/')).status === 404)
  ok('Author cannot edit Website Settings', [401, 403].includes((await api('/api/globals/site-settings', { token: atoken, method: 'POST', body: { siteName: 'x' } })).status))
  ok('Author cannot read inquiries', [401, 403].includes((await api('/api/inquiries', { token: atoken })).status))
  ok('Author cannot promote self', (await api(`/api/users/${author.json?.doc?.id}`, { token: atoken, method: 'PATCH', body: { role: 'super-admin' } })).json?.doc?.role !== 'super-admin')

  /* ── Post publish + versions ───────────────────────────── */
  const ed = await api('/api/posts', { token, method: 'POST', body: { title: 'ZZ Test Article', slug: 'zz-test-article', excerpt: 'Testing', content: lexical, _status: 'published' } })
  ok('Admin publishes post', ed.status === 201)
  if (ed.json?.doc?.id) cleanup.push(['posts', ed.json.doc.id])
  ok('Published post is live', (await page('/blog/zz-test-article/')).status === 200)
  const versions = await api(`/api/posts/versions?where[parent][equals]=${ed.json?.doc?.id}`, { token })
  ok('Revisions are recorded', versions.json?.totalDocs >= 1)

  /* ── Redirect manager ──────────────────────────────────── */
  const r1 = await api('/api/redirects', { token, method: 'POST', body: { from: 'https://old-site.example/zz-old-page.html', to: '/about-us/', type: '301' } })
  ok('Create redirect (domain stripped)', r1.status === 201 && r1.json?.doc?.from === '/zz-old-page.html', JSON.stringify(r1.json).slice(0, 200))
  if (r1.json?.doc?.id) cleanup.push(['redirects', r1.json.doc.id])
  ok('Duplicate old URL rejected', (await api('/api/redirects', { token, method: 'POST', body: { from: '/ZZ-old-page.html/', to: '/blog/' } })).status === 400)
  ok('Self-redirect rejected', (await api('/api/redirects', { token, method: 'POST', body: { from: '/zz-self/', to: '/zz-self' } })).status === 400)
  const csv = 'from,to,type,active,notes\n/zz-csv-a/,/services/,301,true,a\n/zz-csv-b/,/blog/,302,true,b\n/zz-csv-a/,/x/,301,true,dup\n,/missing-from/,301,true,'
  const dry = await api('/api/redirects/import-csv', { token, method: 'POST', body: { csv, mode: 'skip', dryRun: true } })
  ok('CSV dry run: 2 to create, 2 errors', dry.json?.created === 2 && dry.json?.errors?.length === 2, JSON.stringify(dry.json))
  const imp = await api('/api/redirects/import-csv', { token, method: 'POST', body: { csv, mode: 'skip' } })
  ok('CSV import creates redirects', imp.json?.created === 2, JSON.stringify(imp.json))
  const exp = await api('/api/redirects/export-csv', { token, raw: true })
  const expText = await exp.text()
  ok('CSV export includes imported rows', exp.headers.get('content-type')?.includes('text/csv') && expText.includes('/zz-csv-b/'))
  const chain = await api('/api/redirects', { token, method: 'POST', body: { from: '/zz-chain/', to: '/zz-old-page.html' } })
  if (chain.json?.doc?.id) cleanup.push(['redirects', chain.json.doc.id])
  const val = await api('/api/redirects/validate', { token })
  ok('Validator reports redirect chains', val.json?.issues?.some((i) => i.problem === 'chain' && i.from === '/zz-chain/'), JSON.stringify(val.json))
  const all = await api('/api/redirects?where[from][like]=zz-csv&limit=10', { token })
  all.json?.docs?.forEach((d) => cleanup.push(['redirects', d.id]))
  ok('Redirects are not readable anonymously', [401, 403].includes((await api('/api/redirects')).status))

  console.log('  …waiting for the redirect cache to refresh')
  let live
  for (let i = 0; i < 9; i++) {
    live = await page('/zz-old-page.html')
    if (live.status === 301) break
    await sleep(5000)
  }
  ok('Old URL issues 301 to new URL', live.status === 301 && live.location?.endsWith('/about-us/'), `${live.status} ${live.location}`)
  const live2 = await page('/zz-csv-b')
  ok('Imported redirect (302) works without trailing slash in one hop', live2.status === 302 && live2.location?.endsWith('/blog/'), `${live2.status} ${live2.location}`)

  /* ── Inquiry form (browser) ────────────────────────────── */
  try {
    const { chromium } = await loadPlaywright()
    const browser = await chromium.launch()
    const p = await browser.newPage()
    await p.goto(`${BASE}/contact-us/`, { waitUntil: 'networkidle' })
    await p.click('button[type="submit"]')
    await p.waitForSelector('text=Please check the highlighted fields', { timeout: 15000 }).catch(() => {})
    ok('Form shows validation errors when empty', (await p.locator('[aria-invalid="true"]').count()) >= 4)
    await p.goto(`${BASE}/contact-us/`, { waitUntil: 'networkidle' })
    await p.fill('#fullName', 'ZZ Test Buyer')
    await p.fill('#companyName', 'ZZ Test Trading Co')
    await p.fill('#email', 'buyer@zz-test-trading.example')
    await p.fill('#country', 'Testland')
    await p.selectOption('#inquiryType', { index: 1 })
    await p.fill('#message', 'We would like to discuss private label manufacturing for our brand.')
    await p.waitForTimeout(3500) // minimum fill time (anti-spam)
    await p.click('button[type="submit"]')
    await p.waitForSelector('text=Inquiry received', { timeout: 20000 })
    ok('Valid inquiry is accepted', true)
    await browser.close()
    const inq = await api('/api/inquiries?where[companyName][equals]=ZZ Test Trading Co', { token })
    ok('Inquiry stored in CMS', inq.json?.totalDocs >= 1)
    inq.json?.docs?.forEach((d) => cleanup.push(['inquiries', d.id]))
  } catch (err) {
    ok('Inquiry form test', false, err.message)
  }
}

main()
  .catch((err) => ok('Unexpected error', false, err.stack))
  .finally(async () => {
    const token = EMAIL && PASSWORD ? await login(EMAIL, PASSWORD).catch(() => null) : null
    if (token) for (const [col, id] of cleanup.reverse()) await api(`/api/${col}/${id}`, { token, method: 'DELETE' }).catch(() => {})
    const failed = results.filter((r) => !r.pass)
    console.log(`\n${results.length - failed.length}/${results.length} checks passed${cleanup.length ? `, cleaned up ${cleanup.length} test records` : ''}`)
    process.exit(failed.length ? 1 : 0)
  })
