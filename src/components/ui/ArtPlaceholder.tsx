import { cn } from '@/lib/utils'

/**
 * Art-directed stand-in for photography that has not been supplied yet.
 * Deliberately abstract (light, grid, depth) — it never imitates real facilities or products.
 */
export const ArtPlaceholder = ({
  className,
  label = 'Photography to be uploaded via CMS',
  tone = 'dark',
}: {
  className?: string
  label?: string
  tone?: 'dark' | 'light'
}) => (
  <div
    className={cn(
      'relative overflow-hidden',
      tone === 'dark' ? 'bg-graphite blueprint text-white/50' : 'bg-smoke blueprint-light text-ink/40',
      className,
    )}
    role="img"
    aria-label={label}
  >
    <div
      className="absolute -left-1/4 top-1/4 h-[70%] w-[90%] rounded-full blur-3xl animate-drift"
      style={{ background: tone === 'dark' ? 'radial-gradient(circle, rgba(196,22,28,0.35), transparent 65%)' : 'radial-gradient(circle, rgba(196,22,28,0.12), transparent 65%)' }}
    />
    <svg className="absolute inset-0 h-full w-full opacity-60" preserveAspectRatio="none" viewBox="0 0 400 300" aria-hidden>
      <defs>
        <linearGradient id="beam" x1="0" x2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0" />
          <stop offset="0.5" stopColor="currentColor" stopOpacity="0.35" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M0 230 L400 170" stroke="url(#beam)" strokeWidth="1" />
      <path d="M0 250 L400 200" stroke="url(#beam)" strokeWidth="1" />
      <path d="M0 270 L400 230" stroke="url(#beam)" strokeWidth="1" />
      <rect x="250" y="70" width="90" height="120" fill="none" stroke="currentColor" strokeOpacity="0.25" />
      <rect x="262" y="82" width="66" height="96" fill="none" stroke="currentColor" strokeOpacity="0.15" />
    </svg>
    <span className="absolute bottom-4 left-4 right-4 text-[0.62rem] font-medium uppercase tracking-[0.24em]">{label}</span>
  </div>
)
